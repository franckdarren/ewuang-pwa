import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { categories } from "@/lib/catalogue/serveur";

export const metadata: Metadata = { title: "Catégories" };

export default function PageCategories() {
  return (
    <>
      <h1 className="mb-4 text-xl font-bold text-primaire">Catégories</h1>
      <Suspense fallback={<ListeSquelette />}>
        <Liste />
      </Suspense>
    </>
  );
}

function ListeSquelette() {
  return (
    <ul className="grid grid-cols-2 gap-3" aria-busy="true">
      {Array.from({ length: 6 }, (_, i) => (
        <li key={i} className="h-20 animate-pulse rounded-2xl bg-surface motion-reduce:animate-none" />
      ))}
    </ul>
  );
}

async function Liste() {
  await connection();
  const liste = await categories();
  if (liste.length === 0) {
    return (
      <p className="rounded-2xl bg-surface px-4 py-10 text-center text-sm text-texte-secondaire">
        Les catégories sont momentanément indisponibles.
      </p>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-3">
      {liste.map((c, i) => (
        <li key={c.id}>
          <Link
            href={`/categories/${c.id}`}
            className={`flex h-20 items-end rounded-2xl p-3 text-sm font-semibold leading-tight ring-1 ring-bordure transition-transform active:scale-[0.98] ${
              // Alternance des deux couleurs d'Ewuang plutôt qu'une grille uniforme.
              i % 3 === 0 ? "bg-primaire text-white" : "bg-surface text-primaire"
            }`}
          >
            {c.nom}
          </Link>
        </li>
      ))}
    </ul>
  );
}
