import type { Metadata } from "next";
import { Suspense } from "react";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { PageProtegee } from "@/components/session/PageProtegee";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { FormulaireReclamation } from "./FormulaireReclamation";

export const metadata: Metadata = { title: "Nouvelle réclamation", robots: { index: false } };

export default function PageNouvelleReclamation(props: PageProps<"/reclamations/nouvelle">) {
  return (
    <Suspense fallback={<OverlayChargement message="Chargement…" />}>
      <Contenu searchParams={props.searchParams} />
    </Suspense>
  );
}

/**
 * Depuis un colis (`?commande=…&numero=…`, plus `prete` pour un retrait) la
 * commande est déjà choisie ; depuis « Mes réclamations », le client la
 * choisit dans la liste, comme dans ewg.
 */
async function Contenu({ searchParams }: { searchParams: PageProps<"/reclamations/nouvelle">["searchParams"] }) {
  const sp = await searchParams;
  const premier = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const commande = premier(sp.commande);
  const numero = premier(sp.numero).slice(0, 40);
  const prete = premier(sp.prete).slice(0, 40);
  const suite = commande
    ? `/reclamations/nouvelle?commande=${encodeURIComponent(commande)}&numero=${encodeURIComponent(numero)}${prete ? `&prete=${encodeURIComponent(prete)}` : ""}`
    : "/reclamations/nouvelle";
  return (
    <>
      <EnTeteTache
        titre="Nouvelle réclamation"
        retour={commande ? "/commandes" : "/reclamations"}
        libelleRetour={commande ? "Retour à mes commandes" : "Retour à mes réclamations"}
      />
      <PageProtegee suite={suite}>
        <FormulaireReclamation commandeId={commande} numero={numero} preteAt={prete || null} />
      </PageProtegee>
    </>
  );
}
