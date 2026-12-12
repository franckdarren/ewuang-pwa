"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import { formatFcfa } from "@/lib/format";
import { lireStatutPaiement, type EtatPaiement } from "@/lib/paiement/client";
import { oublierPaiement, retirerArticlesPayes } from "@/lib/paiement/enAttente";
import { useAuthStore } from "@/stores/authStore";

/** Comme ewg : une interrogation toutes les 3 s pendant 2 min. Au-delà, le cron serveur prend le relais. */
const INTERVALLE_MS = 3000;
const DUREE_MAX_MS = 2 * 60 * 1000;

type Phase = "attente" | "valide" | "echoue" | "delai";

/**
 * `PaymentStatusPage` d'ewg : cercle de 100 px au centre (attente : indicateur
 * qui respire ; délai : sablier ; succès : coche verte ; échec : croix rouge),
 * titre 24/800, texte 14 à 60 %, carte des informations de commande, actions.
 */
export function SuiviPaiement({ paiementId }: { paiementId: string }) {
  const etatSession = useAuthStore((s) => s.etat);
  const [phase, setPhase] = useState<Phase>("attente");
  const [dernier, setDernier] = useState<EtatPaiement | null>(null);
  // Incrémenté par « Vérifier à nouveau » : relance un cycle d'interrogation.
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (etatSession !== "connecte") return;
    const debut = Date.now();
    let minuteur: ReturnType<typeof setTimeout> | undefined;
    let actif = true;

    async function interroger() {
      const etat = await lireStatutPaiement(paiementId);
      if (!actif) return;
      if (etat) setDernier(etat);
      if (etat?.statut === "Validé") {
        retirerArticlesPayes(paiementId);
        setPhase("valide");
        return;
      }
      if (etat?.statut === "Echoué" || etat?.statut === "Remboursée") {
        oublierPaiement(paiementId);
        setPhase("echoue");
        return;
      }
      if (Date.now() - debut >= DUREE_MAX_MS) {
        setPhase("delai");
        return;
      }
      minuteur = setTimeout(interroger, INTERVALLE_MS);
    }

    void interroger();
    return () => {
      actif = false;
      clearTimeout(minuteur);
    };
  }, [paiementId, etatSession, cycle]);

  if (etatSession === "deconnecte") {
    return (
      <Ecran icone="error_outline_rounded" ton="neutre" titre="Connectez-vous" texte="Connectez-vous pour suivre ce paiement.">
        <BoutonPlein href="/login">Se connecter</BoutonPlein>
      </Ecran>
    );
  }

  const infos = dernier?.montant ? <InfosCommande montant={dernier.montant} /> : null;

  if (phase === "valide") {
    return (
      <Ecran icone="check_circle_rounded" ton="succes" titre="Paiement confirmé !" texte={"Votre commande est confirmée.\nLa boutique va préparer votre colis."}>
        <BoutonPlein href="/commandes">Voir mes commandes</BoutonPlein>
        <BoutonTexte href="/">Continuer mes achats</BoutonTexte>
      </Ecran>
    );
  }

  if (phase === "echoue") {
    const texte =
      dernier?.statut === "Remboursée"
        ? "Ce paiement a été remboursé sur votre compte Mobile Money. Vos articles sont toujours dans votre panier."
        : (dernier?.erreur ?? "Le paiement a échoué. Veuillez réessayer.");
    return (
      <Ecran icone="cancel_rounded" ton="erreur" titre="Paiement échoué" texte={texte}>
        <BoutonPlein href="/panier">Réessayer</BoutonPlein>
        <BoutonTexte href="/">Retour à l&apos;accueil</BoutonTexte>
      </Ecran>
    );
  }

  if (phase === "delai") {
    return (
      <Ecran
        icone="hourglass_bottom_rounded"
        ton="attente"
        titre="Confirmation en attente"
        texte={"Nous n'avons pas encore reçu la confirmation de votre paiement.\nSi vous venez de valider sur votre téléphone, vérifiez à nouveau."}
      >
        {infos}
        <button
          type="button"
          onClick={() => {
            setPhase("attente");
            setCycle((c) => c + 1);
          }}
          className="mt-8 flex w-full items-center justify-center gap-2 rounded-[14px] bg-primaire py-3.5 text-ewg-lg font-bold text-white active:scale-[0.97]"
        >
          <Icone nom="refresh_rounded" taille={20} />
          Vérifier à nouveau
        </button>
        <BoutonTexte href="/commandes">Voir mes commandes</BoutonTexte>
      </Ecran>
    );
  }

  return (
    <Ecran
      ton="attente"
      titre="Paiement en cours…"
      texte={"Confirmez le paiement sur votre téléphone.\nVous pouvez revenir ici à tout moment."}
      indicateur
    >
      {infos}
    </Ecran>
  );
}

type Ton = "attente" | "succes" | "erreur" | "neutre";

const FONDS: Record<Ton, string> = {
  attente: "bg-secondaire/15 text-secondaire",
  succes: "bg-[#e8f5e9] text-succes",
  erreur: "bg-erreur/10 text-erreur",
  neutre: "bg-primaire/8 text-primaire",
};

function Ecran({
  icone,
  ton,
  titre,
  texte,
  indicateur = false,
  children,
}: {
  icone?: NomIcone;
  ton: Ton;
  titre: string;
  texte: string;
  indicateur?: boolean;
  children?: ReactNode;
}) {
  return (
    <main className="fondu-phase mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-8 py-6 text-center">
      <span className={`flex h-25 w-25 items-center justify-center rounded-full ${FONDS[ton]} ${indicateur ? "respiration" : ""}`} aria-hidden>
        {indicateur ? (
          <span className="h-10 w-10 animate-spin rounded-full border-[3px] border-secondaire border-t-transparent motion-reduce:animate-none" />
        ) : (
          icone && <Icone nom={icone} taille={ton === "attente" ? 56 : 60} />
        )}
      </span>
      <h2 className="mt-8 text-ewg-xxxl font-extrabold text-primaire">{titre}</h2>
      <p className="mt-3 whitespace-pre-line text-ewg-base leading-normal text-primaire/60">{texte}</p>
      {children}
    </main>
  );
}

function InfosCommande({ montant }: { montant: number }) {
  return (
    <div className="mt-6 w-full rounded-xl bg-white p-3 shadow-carte">
      <div className="flex items-center gap-3">
        <span className="rounded-lg bg-primaire/5 p-2 text-primaire">
          <Icone nom="payments_outlined" taille={20} />
        </span>
        <span className="flex-1 text-left text-ewg-md text-primaire/60">Total commande</span>
        <span className="text-ewg-base font-bold text-primaire">{formatFcfa(montant)}</span>
      </div>
    </div>
  );
}

function BoutonPlein({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mt-8 w-full rounded-[14px] bg-primaire py-3.5 text-ewg-lg font-bold text-white active:scale-[0.97]">
      {children}
    </Link>
  );
}

function BoutonTexte({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mt-3 px-4 py-2.5 text-ewg-base font-medium text-primaire/60">
      {children}
    </Link>
  );
}
