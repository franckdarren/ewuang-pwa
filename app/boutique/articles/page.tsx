import { GardeBoutique } from "@/components/session/GardeBoutique";
import { MesArticles } from "./MesArticles";

export const metadata = { title: "Mes articles" };

export default function PageMesArticles() {
  return (
    <GardeBoutique suite="/boutique/articles">
      <MesArticles />
    </GardeBoutique>
  );
}
