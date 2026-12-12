import { Suspense } from "react";
import { GardeBoutique } from "@/components/session/GardeBoutique";
import { ListeChargement } from "@/components/ui/EtatsListe";
import { CommandesRecues, FILTRES, type CleFiltre } from "./CommandesRecues";

export const metadata = { title: "Commandes" };

export default function PageCommandesBoutique(props: PageProps<"/boutique/commandes">) {
  return (
    <Suspense fallback={<ListeChargement />}>
      <Contenu searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Contenu({ searchParams }: { searchParams: PageProps<"/boutique/commandes">["searchParams"] }) {
  const sp = await searchParams;
  const brut = Array.isArray(sp.statut) ? sp.statut[0] : sp.statut;
  const filtre: CleFiltre = brut && brut in FILTRES ? (brut as CleFiltre) : "preparation";
  return (
    <GardeBoutique suite={`/boutique/commandes?statut=${filtre}`}>
      <CommandesRecues filtreInitial={filtre} />
    </GardeBoutique>
  );
}
