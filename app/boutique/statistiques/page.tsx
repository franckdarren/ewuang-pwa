import { GardeBoutique } from "@/components/session/GardeBoutique";
import { Statistiques } from "./Statistiques";

export const metadata = { title: "Statistiques" };

export default function PageStatistiques() {
  return (
    <GardeBoutique suite="/boutique/statistiques">
      <Statistiques />
    </GardeBoutique>
  );
}
