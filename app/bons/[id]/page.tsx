import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import {
  areLocalToolsEnabled,
  LOCAL_WALLET_SLUG,
} from "@/lib/gift-cards/constants";
import { getPrisma } from "@/lib/prisma";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!areLocalToolsEnabled()) {
    notFound();
  }

  await connection();
  const { id } = await params;
  const giftCard = await getPrisma().giftCard.findFirst({
    where: {
      id,
      wallet: { slug: LOCAL_WALLET_SLUG },
    },
    select: {
      id: true,
      retailer: true,
      cardNumber: true,
      pin: true,
      balanceCents: true,
    },
  });

  if (!giftCard) {
    notFound();
  }

  return (
    <main className="flex min-h-dvh flex-col bg-white px-5 pb-10 pt-6 sm:px-8">
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
        <header className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-full border border-slate-200 px-4 text-sm font-semibold text-slate-700"
          >
            ← Retour
          </Link>
          <p className="text-sm font-semibold text-slate-500">
            Bon •••• {giftCard.cardNumber.slice(-4)}
          </p>
        </header>

        <section className="flex flex-1 flex-col items-center justify-center py-10 text-center">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-sky-700">
            Vue caisse
          </p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight text-slate-950">
            {giftCard.retailer}
          </h1>
          <p className="mt-2 text-slate-500">
            {giftCard.balanceCents === null
              ? "Solde à vérifier"
              : "Solde " + formatCurrency(giftCard.balanceCents)}
          </p>

          <div className="mt-10 w-full rounded-3xl border border-slate-200 bg-white px-3 py-10 shadow-[0_20px_60px_-36px_rgba(15,23,42,0.5)] sm:px-8">
            <Image
              src={"/api/gift-cards/" + giftCard.id + "/barcode"}
              alt={
                "Code-barres du bon Castorama se terminant par " +
                giftCard.cardNumber.slice(-4)
              }
              width={1400}
              height={500}
              unoptimized
              priority
              className="mx-auto h-auto max-h-[34vh] w-full object-contain"
            />
          </div>

          <p className="mt-6 font-mono text-sm tracking-[0.08em] text-slate-700 sm:text-base">
            {groupCardNumber(giftCard.cardNumber)}
          </p>
          {giftCard.pin ? (
            <p className="mt-3 rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-800">
              Code PIN&nbsp;: <span className="font-mono">{giftCard.pin}</span>
            </p>
          ) : null}
        </section>
      </div>
    </main>
  );
}

function groupCardNumber(value: string) {
  return value.replace(/(.{4})/g, "$1 ").trim();
}

function formatCurrency(cents: number) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}
