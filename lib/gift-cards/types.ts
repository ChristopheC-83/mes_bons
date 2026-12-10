export type ParsedGiftCard = {
  retailer: "Castorama";
  cardNumber: string;
  pin: string;
  faceValueCents: number;
  expiresAt: Date;
  barcodeImage: Uint8Array<ArrayBuffer>;
  barcodeMimeType: "image/png";
  sourceFileName: string;
};

export type ImportFile = {
  name: string;
  type: string;
  size: number;
  arrayBuffer(): Promise<ArrayBuffer>;
};

export type ImportResult =
  | {
      fileName: string;
      status: "imported" | "duplicate";
      cardSuffix: string;
    }
  | {
      fileName: string;
      status: "error";
      message: string;
    };

export type CreateGiftCardResult = "created" | "duplicate";

export interface GiftCardRepository {
  create(parsedGiftCard: ParsedGiftCard): Promise<CreateGiftCardResult>;
}
