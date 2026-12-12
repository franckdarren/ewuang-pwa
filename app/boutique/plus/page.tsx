import { GardeBoutique } from "@/components/session/GardeBoutique";
import { MenuBoutique } from "./MenuBoutique";

export const metadata = { title: "Plus" };

export default function PagePlus() {
  return (
    <GardeBoutique suite="/boutique/plus">
      <MenuBoutique />
    </GardeBoutique>
  );
}
