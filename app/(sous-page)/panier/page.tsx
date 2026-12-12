import type { Metadata } from "next";
import { ContenuPanier } from "./ContenuPanier";

export const metadata: Metadata = { title: "Panier", robots: { index: false } };

/** `CartPage` d'ewg (la barre et son action « Vider » sont dans le contenu, qui connaît le panier). */
export default function PagePanier() {
  return <ContenuPanier />;
}
