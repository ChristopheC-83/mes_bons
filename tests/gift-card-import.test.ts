import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { describe, expect, it } from "vitest";

import {
  extractCastoramaFields,
  parseCastoramaPdf,
} from "../lib/gift-cards/castorama-pdf";
import { importGiftCardBatch } from "../lib/gift-cards/import";
import type {
  GiftCardRepository,
  ImportFile,
  ParsedGiftCard,
} from "../lib/gift-cards/types";

describe("extraction Castorama", () => {
  it("conserve les zéros du numéro et du PIN", () => {
    const result = extractCastoramaFields(
      "CASTORAMA Valeur faciale : 50,00 EUR Date d'expiration : 31/12/2030 " +
        "Numéro du bon : 0123456789012345678 Code PIN : 0042",
    );

    expect(result).toEqual({
      cardNumber: "0123456789012345678",
      pin: "0042",
      faceValueCents: 5000,
      expiresAt: new Date("2030-12-31T12:00:00.000Z"),
    });
  });

  it("rejette un document qui n’est pas reconnu", () => {
    expect(() =>
      extractCastoramaFields(
        "AUTRE ENSEIGNE Valeur faciale : 50,00 EUR Date expiration 31/12/2030 " +
          "0123456789012345678 Code PIN : 0042",
      ),
    ).toThrow("n’est pas reconnu");
  });
});

describe("import d’un lot", () => {
  it("importe trois PDF fictifs et isole un fichier invalide", async () => {
    const repository = new MemoryRepository();
    const files = await Promise.all([
      makeCastoramaFile("bon-a.pdf", "0000000000000000001", 25),
      makeCastoramaFile("bon-b.pdf", "0000000000000000002", 50),
      makeCastoramaFile("bon-c.pdf", "0000000000000000003", 75),
    ]);
    files.splice(1, 0, makeFile("invalide.pdf", new TextEncoder().encode("non PDF")));

    const results = await importGiftCardBatch(files, repository);

    expect(results.map((result) => result.status)).toEqual([
      "imported",
      "error",
      "imported",
      "imported",
    ]);
    expect(repository.cards).toHaveLength(3);
    expect(repository.cards.every((card) => card.balanceCents === null)).toBe(true);
  });

  it("ne modifie pas le solde lors d’un réimport renommé", async () => {
    const repository = new MemoryRepository();
    const original = await makeCastoramaPdf("0000000000000000010", 100);

    await importGiftCardBatch([makeFile("original.pdf", original)], repository);
    repository.cards[0].balanceCents = 1234;

    const [result] = await importGiftCardBatch(
      [makeFile("renomme.pdf", original)],
      repository,
    );

    expect(result.status).toBe("duplicate");
    expect(repository.cards).toHaveLength(1);
    expect(repository.cards[0].balanceCents).toBe(1234);
    expect(repository.cards[0].sourceFileName).toBe("original.pdf");
  });

  it("accepte une seule création lors de deux imports simultanés", async () => {
    const repository = new MemoryRepository();
    const bytes = await makeCastoramaPdf("0000000000000000099", 80);

    const batches = await Promise.all([
      importGiftCardBatch([makeFile("un.pdf", bytes)], repository),
      importGiftCardBatch([makeFile("deux.pdf", bytes)], repository),
    ]);

    const statuses = batches.flat().map((result) => result.status).sort();
    expect(statuses).toEqual(["duplicate", "imported"]);
    expect(repository.cards).toHaveLength(1);
  });

  it("rend un recadrage PNG à partir des barres vectorielles fictives", async () => {
    const bytes = await makeCastoramaPdf("0000000000000000042", 40);
    const parsed = await parseCastoramaPdf(bytes, "vectoriel-fictif.pdf");

    expect(parsed.barcodeImage.slice(0, 8)).toEqual(
      Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]),
    );
    expect(parsed.cardNumber).toBe("0000000000000000042");
  });
});

type StoredGiftCard = ParsedGiftCard & { balanceCents: number | null };

class MemoryRepository implements GiftCardRepository {
  cards: StoredGiftCard[] = [];

  async create(parsedGiftCard: ParsedGiftCard) {
    const duplicate = this.cards.some(
      (card) =>
        card.retailer === parsedGiftCard.retailer &&
        card.cardNumber === parsedGiftCard.cardNumber,
    );

    if (duplicate) {
      return "duplicate" as const;
    }

    this.cards.push({ ...parsedGiftCard, balanceCents: null });
    return "created" as const;
  }
}

async function makeCastoramaFile(
  name: string,
  cardNumber: string,
  amount: number,
) {
  return makeFile(name, await makeCastoramaPdf(cardNumber, amount));
}

function makeFile(name: string, bytes: Uint8Array): ImportFile {
  const copied = Uint8Array.from(bytes);

  return {
    name,
    type: "application/pdf",
    size: copied.byteLength,
    async arrayBuffer() {
      return copied.buffer;
    },
  };
}

async function makeCastoramaPdf(cardNumber: string, amount: number) {
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);
  const page = document.addPage([595, 842]);
  const textOptions = { font, size: 15, color: rgb(0, 0, 0) };

  page.drawText("CASTORAMA", { x: 64, y: 760, ...textOptions, size: 24 });
  page.drawText("Valeur faciale : " + amount.toFixed(2) + " EUR", {
    x: 64,
    y: 700,
    ...textOptions,
  });
  page.drawText("Date d'expiration : 31/12/2030", {
    x: 64,
    y: 660,
    ...textOptions,
  });
  page.drawText("Numero du bon : " + cardNumber, {
    x: 64,
    y: 620,
    ...textOptions,
  });
  page.drawText("Code PIN : 0042", { x: 64, y: 580, ...textOptions });

  let x = 105;
  for (let index = 0; index < 46; index += 1) {
    const barWidth = index % 4 === 0 ? 3 : index % 3 === 0 ? 2 : 1;
    page.drawRectangle({
      x,
      y: 300,
      width: barWidth,
      height: 72,
      color: rgb(0, 0, 0),
    });
    x += barWidth + (index % 2 === 0 ? 3 : 2);
  }

  return Uint8Array.from(await document.save());
}
