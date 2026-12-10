import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { ImportForm } from "@/components/import-form";
import {
  areLocalToolsEnabled,
  LOCAL_WALLET_SLUG,
} from "@/lib/gift-cards/constants";
import { getPrisma } from "@/lib/prisma";

export default function Home() {
  if (!areLocalToolsEnabled()) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl items-center px-6 py-12">
        <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-sky-700">
            Mes Bons
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
            Outils locaux désactivés
          </h1>
          <p className="mt-3 leading-7 text-slate-600">
            Ce premier jalon est volontairement disponible uniquement avec le
            serveur de développement local.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-xl px-5 pb-12 pt-8 sm:px-8">
      <header className="mb-8">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-sky-700">
          Notre portefeuille
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-[-0.04em] text-slate-950">
          Mes Bons
        </h1>
        <p className="mt-3 max-w-md leading-7 text-slate-600">
          Importez vos bons Giftéo Castorama et retrouvez leur code-barres en
          caisse.
        </p>
      </header>

      <ImportForm />

      <section className="mt-10" aria-labelledby="gift-card-heading">
        <div className="mb-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
            Portefeuille actif
          </p>
          <h2
            id="gift-card-heading"
            className="mt-1 text-2xl font-semibold tracking-tight text-slate-950"
          >
            Vos bons
          </h2>
        </div>

        <Suspense fallback={<GiftCardListSkeleton />}>
          <GiftCardList />
        </Suspense>
      </section>
    </main>
  );
}

async function GiftCardList() {
  await connection();
  const result = await loadGiftCards();

  if (result.status === "error") {
    return (
      <div className="rounded-3xl border border-amber-200 bg-amber-50 px-6 py-5 text-sm leading-6 text-amber-950">
        La base n’est pas encore accessible. Configurez{" "}
        <code className="rounded bg-amber-100 px-1.5 py-0.5">DATABASE_URL</code>{" "}
        puis appliquez la migration initiale.
      </div>
    );
  }

  const { giftCards } = result;

  if (giftCards.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 px-6 py-10 text-center">
        <p className="font-medium text-slate-800">Aucun bon importé</p>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Sélectionnez un ou plusieurs PDF Castorama pour commencer.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {giftCards.map((giftCard) => (
        <Link
          key={giftCard.id}
          href={"/bons/" + giftCard.id}
          className="group block rounded-3xl bg-[#0055a4] p-5 text-white shadow-[0_16px_40px_-24px_rgba(0,47,94,0.8)] transition hover:-translate-y-0.5 hover:bg-[#004b91] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-700"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xl font-semibold tracking-tight">
                {giftCard.retailer}
              </p>
              <p className="mt-1 text-sm text-sky-100">
                Bon •••• {giftCard.cardNumber.slice(-4)}
              </p>
            </div>
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
              Ouvrir
            </span>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 border-t border-white/20 pt-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-sky-100">
                Solde
              </p>
              <p className="mt-1 font-semibold">
                {giftCard.balanceCents === null
                  ? "Solde à vérifier"
                  : formatCurrency(giftCard.balanceCents)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wide text-sky-100">
                Valeur faciale
              </p>
              <p className="mt-1 font-semibold">
                {formatCurrency(giftCard.faceValueCents)}
              </p>
            </div>
          </div>

          {giftCard.expiresAt ? (
            <p className="mt-4 text-xs text-sky-100">
              Valable jusqu’au {formatDate(giftCard.expiresAt)}
            </p>
          ) : null}
        </Link>
      ))}
    </div>
  );
}

async function loadGiftCards() {
  try {
    const giftCards = await getPrisma().giftCard.findMany({
      where: {
        wallet: { slug: LOCAL_WALLET_SLUG },
        OR: [{ balanceCents: null }, { balanceCents: { gt: 0 } }],
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        retailer: true,
        cardNumber: true,
        faceValueCents: true,
        balanceCents: true,
        expiresAt: true,
      },
    });
    return { status: "success" as const, giftCards };
  } catch {
    return { status: "error" as const };
  }
}

function GiftCardListSkeleton() {
  return (
    <div className="h-52 animate-pulse rounded-3xl bg-slate-200" aria-hidden="true" />
  );
}

function formatCurrency(cents: number) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("fr-FR").format(date);
}
