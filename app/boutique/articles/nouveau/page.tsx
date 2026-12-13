import { GardeBoutique } from "@/components/session/GardeBoutique";
import { FormulaireArticle } from "../FormulaireArticle";

export const metadata = { title: "Nouvel article" };

export default function PageNouvelArticle() {
  return (
    <GardeBoutique suite="/boutique/articles/nouveau">
      <FormulaireArticle />
    </GardeBoutique>
  );
}
