import type { Metadata } from "next";
import { ContenuProfil } from "./ContenuProfil";

export const metadata: Metadata = { title: "Profil", robots: { index: false } };

export default function PageProfil() {
  return <ContenuProfil />;
}
