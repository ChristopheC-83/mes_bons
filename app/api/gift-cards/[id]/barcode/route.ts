import { connection } from "next/server";

import {
  areLocalToolsEnabled,
  LOCAL_WALLET_SLUG,
} from "@/lib/gift-cards/constants";
import { getPrisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!areLocalToolsEnabled()) {
    return new Response(null, { status: 404 });
  }

  await connection();
  const { id } = await context.params;
  const giftCard = await getPrisma().giftCard.findFirst({
    where: {
      id,
      wallet: { slug: LOCAL_WALLET_SLUG },
    },
    select: {
      barcodeImage: true,
      barcodeMimeType: true,
    },
  });

  if (!giftCard) {
    return new Response(null, { status: 404 });
  }

  return new Response(giftCard.barcodeImage, {
    headers: {
      "Cache-Control": "no-store, private",
      "Content-Type": giftCard.barcodeMimeType,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
