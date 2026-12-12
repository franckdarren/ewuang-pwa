import { GardeBoutique } from "@/components/session/GardeBoutique";
import { MembresBoutique } from "./MembresBoutique";

export const metadata = { title: "Membres" };

export default function PageMembres() {
  return (
    <GardeBoutique suite="/boutique/membres">
      <MembresBoutique />
    </GardeBoutique>
  );
}
