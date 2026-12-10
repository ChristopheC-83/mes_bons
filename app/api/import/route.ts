import { connection } from "next/server";

import { areLocalToolsEnabled } from "@/lib/gift-cards/constants";
import { importGiftCardBatch } from "@/lib/gift-cards/import";
import { prismaGiftCardRepository } from "@/lib/gift-cards/repository";

export async function POST(request: Request) {
  if (!areLocalToolsEnabled()) {
    return Response.json({ message: "Route indisponible." }, { status: 404 });
  }

  await connection();

  try {
    const formData = await request.formData();
    const files = formData
      .getAll("files")
      .filter((value): value is File => value instanceof File);

    if (files.length === 0) {
      return Response.json(
        { message: "Sélectionnez au moins un fichier PDF." },
        { status: 400 },
      );
    }

    const results = await importGiftCardBatch(files, prismaGiftCardRepository);

    return Response.json(
      { results },
      { headers: { "Cache-Control": "no-store, private" } },
    );
  } catch (error) {
    return Response.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Le lot n’a pas pu être traité.",
      },
      { status: 400 },
    );
  }
}
