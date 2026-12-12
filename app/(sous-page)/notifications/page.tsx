import type { Metadata } from "next";
import { PageProtegee } from "@/components/session/PageProtegee";
import { ListeNotifications } from "./ListeNotifications";

export const metadata: Metadata = { title: "Notifications", robots: { index: false } };

/** La barre de titre vit dans la liste : elle affiche le compte des non-lues. */
export default function PageNotifications() {
  return (
    <PageProtegee suite="/notifications">
      <ListeNotifications />
    </PageProtegee>
  );
}
