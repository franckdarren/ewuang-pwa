import { GardeBoutique } from "@/components/session/GardeBoutique";
import { RemboursementsVendeur } from "./RemboursementsVendeur";

export const metadata = { title: "Remboursements" };

export default function PageRemboursementsBoutique() {
  return (
    <GardeBoutique suite="/boutique/remboursements">
      <RemboursementsVendeur />
    </GardeBoutique>
  );
}
