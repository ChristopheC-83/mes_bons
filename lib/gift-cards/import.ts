import {
  MAX_PDF_SIZE_BYTES,
  PdfImportError,
  parseCastoramaPdf,
} from "./castorama-pdf";
import type {
  GiftCardRepository,
  ImportFile,
  ImportResult,
} from "./types";

export const MAX_FILES_PER_BATCH = 10;

export async function importGiftCardBatch(
  files: ImportFile[],
  repository: GiftCardRepository,
): Promise<ImportResult[]> {
  if (files.length === 0) {
    return [];
  }

  if (files.length > MAX_FILES_PER_BATCH) {
    throw new PdfImportError(
      `Un lot ne peut pas contenir plus de ${MAX_FILES_PER_BATCH} fichiers.`,
    );
  }

  return Promise.all(files.map((file) => importGiftCardFile(file, repository)));
}

async function importGiftCardFile(
  file: ImportFile,
  repository: GiftCardRepository,
): Promise<ImportResult> {
  const fileName = cleanResultFileName(file.name);

  try {
    if (file.size > MAX_PDF_SIZE_BYTES) {
      throw new PdfImportError("Le PDF dépasse la taille maximale de 8 Mo.");
    }

    if (file.type && file.type !== "application/pdf") {
      throw new PdfImportError("Le fichier doit être au format PDF.");
    }

    const parsedGiftCard = await parseCastoramaPdf(
      new Uint8Array(await file.arrayBuffer()),
      fileName,
    );
    const result = await repository.create(parsedGiftCard);

    return {
      fileName,
      status: result === "created" ? "imported" : "duplicate",
      cardSuffix: parsedGiftCard.cardNumber.slice(-4),
    };
  } catch (error) {
    return {
      fileName,
      status: "error",
      message:
        error instanceof PdfImportError
          ? error.message
          : "L’import a échoué. Vérifiez la connexion à la base puis réessayez.",
    };
  }
}

function cleanResultFileName(value: string) {
  const name = value.split(/[\\/]/).at(-1) ?? "fichier.pdf";
  return (name.replace(/[\u0000-\u001f\u007f]/g, "").trim() || "fichier.pdf").slice(
    0,
    255,
  );
}
