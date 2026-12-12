import { GardeBoutique } from "@/components/session/GardeBoutique";
import { GestionStocks } from "./GestionStocks";

export const metadata = { title: "Stocks" };

export default function PageStocks() {
  return (
    <GardeBoutique suite="/boutique/stocks">
      <GestionStocks />
    </GardeBoutique>
  );
}
