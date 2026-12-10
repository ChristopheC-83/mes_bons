"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useRef, useState } from "react";

import type { ImportResult } from "@/lib/gift-cards/types";

export function ImportForm() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [results, setResults] = useState<ImportResult[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    setIsSubmitting(true);
    setFormError(null);
    setResults([]);

    try {
      const response = await fetch("/api/import", {
        method: "POST",
        body: formData,
      });
      const payload = (await response.json()) as {
        results?: ImportResult[];
        message?: string;
      };

      if (!response.ok || !payload.results) {
        throw new Error(payload.message ?? "L’import n’a pas pu démarrer.");
      }

      setResults(payload.results);
      inputRef.current?.form?.reset();
      router.refresh();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "L’import n’a pas pu démarrer.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_16px_50px_-36px_rgba(15,23,42,0.45)]">
      <form onSubmit={handleSubmit}>
        <label
          htmlFor="gift-card-files"
          className="block text-sm font-semibold text-slate-900"
        >
          Importer des PDF Castorama
        </label>
        <p className="mt-1 text-sm leading-6 text-slate-500">
          Jusqu’à 10 fichiers, 8 Mo maximum par PDF.
        </p>
        <input
          ref={inputRef}
          id="gift-card-files"
          name="files"
          type="file"
          accept="application/pdf,.pdf"
          multiple
          required
          className="mt-4 block w-full cursor-pointer rounded-2xl border border-slate-300 bg-slate-50 p-2 text-sm text-slate-600 file:mr-3 file:cursor-pointer file:rounded-xl file:border-0 file:bg-slate-900 file:px-4 file:py-2 file:font-semibold file:text-white"
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-slate-950 px-5 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-wait disabled:opacity-60"
        >
          {isSubmitting ? "Import en cours…" : "Importer la sélection"}
        </button>
      </form>

      {formError ? (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {formError}
        </p>
      ) : null}

      {results.length > 0 ? (
        <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4" aria-live="polite">
          {results.map((result, index) => (
            <li
              key={result.fileName + "-" + index}
              className="flex items-start justify-between gap-3 text-sm"
            >
              <span className="min-w-0 truncate text-slate-600">
                {result.fileName}
              </span>
              <span
                className={
                  result.status === "error"
                    ? "max-w-[60%] text-right font-medium text-red-700"
                    : result.status === "duplicate"
                      ? "shrink-0 font-medium text-amber-700"
                      : "shrink-0 font-medium text-emerald-700"
                }
              >
                {result.status === "error"
                  ? result.message
                  : result.status === "duplicate"
                    ? "Déjà importé •••• " + result.cardSuffix
                    : "Importé •••• " + result.cardSuffix}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
