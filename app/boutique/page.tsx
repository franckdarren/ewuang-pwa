import { GardeBoutique } from "@/components/session/GardeBoutique";
import { TableauDeBord } from "./TableauDeBord";

export default function PageBoutique() {
  return (
    <GardeBoutique suite="/boutique">
      <TableauDeBord />
    </GardeBoutique>
  );
}
