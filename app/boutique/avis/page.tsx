import { GardeBoutique } from "@/components/session/GardeBoutique";
import { AvisBoutique } from "./AvisBoutique";

export const metadata = { title: "Avis clients" };

export default function PageAvis() {
  return (
    <GardeBoutique suite="/boutique/avis">
      <AvisBoutique />
    </GardeBoutique>
  );
}
