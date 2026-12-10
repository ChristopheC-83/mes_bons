import { createCanvas } from "@napi-rs/canvas";
import {
  getDocument,
  type PDFPageProxy,
} from "pdfjs-dist/legacy/build/pdf.mjs";

import type { ParsedGiftCard } from "./types";

export const MAX_PDF_SIZE_BYTES = 8 * 1024 * 1024;

const RENDER_SCALE = 3;
const MIN_BARCODE_BARS = 18;

export class PdfImportError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "PdfImportError";
  }
}

type BarcodeBounds = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export async function parseCastoramaPdf(
  bytes: Uint8Array,
  sourceFileName: string,
): Promise<ParsedGiftCard> {
  validatePdfInput(bytes);

  const loadingTask = getDocument({
    data: bytes.slice(),
    isEvalSupported: false,
    useSystemFonts: true,
  });

  try {
    const document = await loadingTask.promise;

    if (document.numPages !== 1) {
      throw new PdfImportError("Le PDF Castorama doit contenir une seule page.");
    }

    const page = await document.getPage(1);
    const textContent = await page.getTextContent();
    const text = textContent.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();

    const fields = extractCastoramaFields(text);
    const barcodeImage = await renderBarcode(page);

    return {
      retailer: "Castorama",
      ...fields,
      barcodeImage,
      barcodeMimeType: "image/png",
      sourceFileName: cleanFileName(sourceFileName),
    };
  } catch (error) {
    if (error instanceof PdfImportError) {
      throw error;
    }

    throw new PdfImportError(
      "Le fichier n’est pas un PDF Castorama lisible ou son format n’est pas pris en charge.",
      { cause: error },
    );
  } finally {
    await loadingTask.destroy();
  }
}

export function extractCastoramaFields(text: string) {
  if (!/castorama/i.test(text)) {
    throw new PdfImportError("Le document n’est pas reconnu comme un bon Castorama.");
  }

  const cardNumber = findCardNumber(text);
  const pin = findRequiredMatch(
    text,
    /code\s*pin\s*:?\s*([0-9]{3,12})/i,
    "Le code PIN est introuvable ou invalide.",
  );
  const amount = findRequiredMatch(
    text,
    /(?:valeur\s*faciale|montant|valeur\s+du\s+bon)[^0-9]{0,50}([0-9]{1,5}(?:[.,][0-9]{2})?)\s*(?:€|eur)/i,
    "La valeur faciale est introuvable ou invalide.",
  );
  const expiration = findRequiredMatch(
    text,
    /(?:expir(?:e|ation)|valid(?:e|ité|ite)|échéance|echeance)[^0-9]{0,50}([0-3]?\d[/.\-][01]?\d[/.\-](?:20)?\d{2})/i,
    "La date d’expiration est introuvable ou invalide.",
  );

  return {
    cardNumber,
    pin,
    faceValueCents: parseAmountInCents(amount),
    expiresAt: parseFrenchDate(expiration),
  };
}

function validatePdfInput(bytes: Uint8Array) {
  if (bytes.length === 0) {
    throw new PdfImportError("Le fichier est vide.");
  }

  if (bytes.length > MAX_PDF_SIZE_BYTES) {
    throw new PdfImportError("Le PDF dépasse la taille maximale de 8 Mo.");
  }

  const signature = new TextDecoder("ascii").decode(bytes.slice(0, 5));

  if (signature !== "%PDF-") {
    throw new PdfImportError("Le fichier n’est pas un PDF valide.");
  }
}

function findCardNumber(text: string) {
  const labelledMatch = text.match(
    /(?:num(?:é|e)ro\s+(?:du\s+)?bon|n[°o]\s*(?:du\s+)?bon)[^0-9]{0,40}((?:\d[\s-]*){19})/i,
  );
  const candidates = labelledMatch
    ? [labelledMatch[1]]
    : text.match(/(?<!\d)(?:\d[\s-]*){19}(?!\d)/g) ?? [];
  const normalized = [...new Set(candidates.map((value) => value.replace(/\D/g, "")))];

  if (normalized.length !== 1 || normalized[0].length !== 19) {
    throw new PdfImportError("Le numéro de bon à 19 chiffres est introuvable ou ambigu.");
  }

  return normalized[0];
}

function findRequiredMatch(text: string, pattern: RegExp, message: string) {
  const match = text.match(pattern)?.[1];

  if (!match) {
    throw new PdfImportError(message);
  }

  return match;
}

function parseAmountInCents(value: string) {
  const amount = Number(value.replace(",", "."));
  const cents = Math.round(amount * 100);

  if (!Number.isFinite(amount) || cents <= 0) {
    throw new PdfImportError("La valeur faciale est invalide.");
  }

  return cents;
}

function parseFrenchDate(value: string) {
  const [day, month, rawYear] = value.split(/[/.\-]/).map(Number);
  const year = rawYear < 100 ? 2000 + rawYear : rawYear;
  const date = new Date(Date.UTC(year, month - 1, day, 12));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new PdfImportError("La date d’expiration est invalide.");
  }

  return date;
}

async function renderBarcode(page: PDFPageProxy) {
  const viewport = page.getViewport({ scale: RENDER_SCALE });
  const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
  const context = canvas.getContext("2d");

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvas: canvas as unknown as HTMLCanvasElement,
    canvasContext: context as unknown as CanvasRenderingContext2D,
    viewport,
    background: "#ffffff",
  }).promise;

  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  const bounds = findBarcodeBounds(imageData.data, canvas.width, canvas.height);

  if (!bounds) {
    throw new PdfImportError(
      "Le code-barres vectoriel n’a pas pu être localisé dans le PDF.",
    );
  }

  const margin = Math.max(24, Math.round(bounds.height * 0.18));
  const x = Math.max(0, bounds.x - margin);
  const y = Math.max(0, bounds.y - margin);
  const width = Math.min(canvas.width - x, bounds.width + margin * 2);
  const height = Math.min(canvas.height - y, bounds.height + margin * 2);
  const cropped = createCanvas(width, height);
  const croppedContext = cropped.getContext("2d");

  croppedContext.fillStyle = "#ffffff";
  croppedContext.fillRect(0, 0, width, height);
  croppedContext.drawImage(canvas, x, y, width, height, 0, 0, width, height);

  return Uint8Array.from(await cropped.encode("png"));
}

function findBarcodeBounds(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): BarcodeBounds | null {
  const rowCounts = new Uint32Array(height);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (isDarkPixel(pixels, (y * width + x) * 4)) {
        rowCounts[y] += 1;
      }
    }
  }

  const minimumDarkPixels = Math.max(24, Math.round(width * 0.035));
  const rowBands = contiguousRanges(rowCounts, minimumDarkPixels, 2);
  let best: (BarcodeBounds & { score: number }) | null = null;

  for (const [startY, endY] of rowBands) {
    const bandHeight = endY - startY + 1;

    if (bandHeight < 28) {
      continue;
    }

    const columnCounts = new Uint32Array(width);

    for (let x = 0; x < width; x += 1) {
      for (let y = startY; y <= endY; y += 1) {
        if (isDarkPixel(pixels, (y * width + x) * 4)) {
          columnCounts[x] += 1;
        }
      }
    }

    const barColumns = contiguousRanges(columnCounts, Math.round(bandHeight * 0.58), 0);

    if (barColumns.length < MIN_BARCODE_BARS) {
      continue;
    }

    const firstX = barColumns[0][0];
    const lastX = barColumns.at(-1)?.[1] ?? firstX;
    const bandWidth = lastX - firstX + 1;

    if (bandWidth < width * 0.16) {
      continue;
    }

    const score = barColumns.length * bandHeight * bandWidth;

    if (!best || score > best.score) {
      best = {
        x: firstX,
        y: startY,
        width: bandWidth,
        height: bandHeight,
        score,
      };
    }
  }

  if (!best) {
    return null;
  }

  return { x: best.x, y: best.y, width: best.width, height: best.height };
}

function contiguousRanges(
  values: Uint32Array,
  threshold: number,
  allowedGap: number,
) {
  const ranges: Array<[number, number]> = [];
  let start = -1;
  let lastMatch = -1;

  for (let index = 0; index < values.length; index += 1) {
    if (values[index] >= threshold) {
      if (start === -1) {
        start = index;
      }
      lastMatch = index;
      continue;
    }

    if (start !== -1 && index - lastMatch > allowedGap) {
      ranges.push([start, lastMatch]);
      start = -1;
      lastMatch = -1;
    }
  }

  if (start !== -1) {
    ranges.push([start, lastMatch]);
  }

  return ranges;
}

function isDarkPixel(pixels: Uint8ClampedArray, offset: number) {
  return (
    pixels[offset + 3] > 180 &&
    pixels[offset] < 120 &&
    pixels[offset + 1] < 120 &&
    pixels[offset + 2] < 120
  );
}

function cleanFileName(value: string) {
  const name = value.split(/[\\/]/).at(-1) ?? "import.pdf";
  const cleaned = name.replace(/[\u0000-\u001f\u007f]/g, "").trim();

  return (cleaned || "import.pdf").slice(0, 255);
}
