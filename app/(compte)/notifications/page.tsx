import type { Metadata } from "next";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { PageProtegee } from "@/components/session/PageProtegee";
import { ListeNotifications } from "./ListeNotifications";

export const metadata: Metadata = { title: "Notifications", robots: { index: false } };

export default function PageNotifications() {
  return (
    <>
      <EnTeteTache titre="Notifications" retour="/profil" />
      <PageProtegee suite="/notifications">
        <ListeNotifications />
      </PageProtegee>
    </>
  );
}
