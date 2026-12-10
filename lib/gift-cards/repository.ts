import { Prisma } from "@prisma/client";

import { getPrisma } from "@/lib/prisma";

import { LOCAL_WALLET_NAME, LOCAL_WALLET_SLUG } from "./constants";
import type { GiftCardRepository, ParsedGiftCard } from "./types";

export const prismaGiftCardRepository: GiftCardRepository = {
  async create(parsedGiftCard: ParsedGiftCard) {
    const prisma = getPrisma();
    const wallet = await prisma.wallet.upsert({
      where: { slug: LOCAL_WALLET_SLUG },
      create: {
        slug: LOCAL_WALLET_SLUG,
        name: LOCAL_WALLET_NAME,
      },
      update: {},
    });

    try {
      await prisma.giftCard.create({
        data: {
          walletId: wallet.id,
          retailer: parsedGiftCard.retailer,
          cardNumber: parsedGiftCard.cardNumber,
          pin: parsedGiftCard.pin,
          faceValueCents: parsedGiftCard.faceValueCents,
          balanceCents: null,
          expiresAt: parsedGiftCard.expiresAt,
          barcodeImage: parsedGiftCard.barcodeImage,
          barcodeMimeType: parsedGiftCard.barcodeMimeType,
          sourceFileName: parsedGiftCard.sourceFileName,
        },
      });

      return "created";
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return "duplicate";
      }

      throw error;
    }
  },
};
