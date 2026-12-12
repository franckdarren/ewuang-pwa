import Link from "next/link";
import { GardeBoutique } from "@/components/session/GardeBoutique";
import { FormulaireArticle } from "../FormulaireArticle";

export const metadata = { title: "Nouvel article" };

export default function PageNouvelArticle() {
  return (
    <GardeBoutique suite="/boutique/articles/nouveau">
      <Link href="/boutique/articles" className="mb-2 inline-block text-sm font-medium text-primaire hover:underline">
        ← Mes articles
      </Link>
      <h1 className="mb-4 text-xl font-bold text-primaire">Nouvel article</h1>
      <FormulaireArticle />
    </GardeBoutique>
  );
}
