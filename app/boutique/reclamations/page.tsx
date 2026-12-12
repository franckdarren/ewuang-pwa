import { GardeBoutique } from "@/components/session/GardeBoutique";
import { ReclamationsBoutique } from "./ReclamationsBoutique";

export const metadata = { title: "Réclamations" };

export default function PageReclamationsBoutique() {
  return (
    <GardeBoutique suite="/boutique/reclamations">
      <ReclamationsBoutique />
    </GardeBoutique>
  );
}
