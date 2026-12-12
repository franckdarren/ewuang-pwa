import { GardeBoutique } from "@/components/session/GardeBoutique";
import { MesGains } from "./MesGains";

export const metadata = { title: "Mes gains" };

export default function PageGains() {
  return (
    <GardeBoutique suite="/boutique/gains">
      <MesGains />
    </GardeBoutique>
  );
}
