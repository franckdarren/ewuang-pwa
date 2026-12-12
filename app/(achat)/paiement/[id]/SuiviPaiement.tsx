"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatFcfa } from "@/lib/format";
import { lireStatutPaiement, type EtatPaiement } from "@/lib/paiement/client";
import { oublierPaiement, retirerArticlesPayes } from "@/lib/paiement/enAttente";
import { useAuthStore } from "@/stores/authStore";

/** Comme ewg : une interrogation toutes les 3 s pendant 2 min. Au-delà, le cron serveur prend le relais. */
const INTERVALLE_MS = 3000;
const DUREE_MAX_MS = 2 * 60 * 1000;

type Phase = "attente" | "valide" | "echoue" | "delai";

export function SuiviPaiement({ paiementId }: { paiementId: string }) {
  const etatSession = useAuthStore((s) => s.etat);
  const [phase, setPhase] = useState<Phase>("attente");
  const [dernier, setDernier] = useState<EtatPaiement | null>(null);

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
  }, [paiementId, etatSession]);

  if (etatSession === "deconnecte") {
    return (
      <Ecran titre="Connectez-vous pour suivre ce paiement" ton="neutre">
        <Lien href="/login">Se connecter</Lien>
      </Ecran>
    );
  }

  if (phase === "valide") {
    return (
      <Ecran titre="Paiement confirmé" ton="succes">
        <p className="text-sm text-texte-secondaire">
          {dernier?.montant ? `${formatFcfa(dernier.montant)} ont bien été payés. ` : ""}
          La boutique prépare votre commande ; vous serez notifié à chaque étape.
        </p>
        <Lien href="/">Continuer mes achats</Lien>
      </Ecran>
    );
  }

  if (phase === "echoue") {
    return (
      <Ecran titre="Le paiement n'a pas abouti" ton="erreur">
        <p className="text-sm text-texte-secondaire">
          {dernier?.statut === "Remboursée"
            ? "Ce paiement a été remboursé sur votre compte Mobile Money."
            : `${dernier?.erreur ?? "La demande a été refusée ou a expiré."} Aucun montant n'a été prélevé.`}{" "}
          Vos articles sont toujours dans votre panier.
        </p>
        <Lien href="/panier">Réessayer</Lien>
      </Ecran>
    );
  }

  if (phase === "delai") {
    return (
      <Ecran titre="Paiement toujours en attente" ton="neutre">
        <p className="text-sm text-texte-secondaire">
          Nous n&apos;avons pas encore reçu la confirmation de votre opérateur. Si vous avez validé sur votre
          téléphone, votre commande sera confirmée automatiquement dans quelques minutes et vous recevrez une
          notification. Ne relancez pas le paiement.
        </p>
        <Lien href="/">Retour à l&apos;accueil</Lien>
      </Ecran>
    );
  }

  return (
    <Ecran titre="Confirmez sur votre téléphone" ton="attente">
      <p className="text-sm text-texte-secondaire">
        Une demande de paiement{dernier?.montant ? ` de ${formatFcfa(dernier.montant)}` : ""} vient d&apos;être envoyée
        sur votre téléphone. Saisissez votre code secret Mobile Money pour la valider.
      </p>
      <p className="text-xs text-texte-secondaire" role="status" aria-live="polite">
        En attente de la confirmation de l&apos;opérateur…
      </p>
    </Ecran>
  );
}

type Ton = "attente" | "succes" | "erreur" | "neutre";

function Ecran({ titre, ton, children }: { titre: string; ton: Ton; children: React.ReactNode }) {
  const pastille: Record<Ton, string> = {
    attente: "bg-secondaire/25 text-primaire",
    succes: "bg-succes/15 text-succes",
    erreur: "bg-erreur/10 text-erreur",
    neutre: "bg-surface text-primaire",
  };
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-6 py-10 text-center">
      <div className={`flex h-20 w-20 items-center justify-center rounded-full ${pastille[ton]}`} aria-hidden>
        {ton === "attente" ? (
          <span className="h-10 w-10 animate-spin rounded-full border-4 border-current border-t-transparent motion-reduce:animate-none" />
        ) : ton === "succes" ? (
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M5 12l5 5 9-10" />
          </svg>
        ) : ton === "erreur" ? (
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        ) : (
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
        )}
      </div>
      <h2 className="text-xl font-bold text-primaire">{titre}</h2>
      {children}
    </main>
  );
}

function Lien({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="mt-2 w-full rounded-xl bg-primaire px-5 py-3 font-semibold text-white hover:bg-primaire/90">
      {children}
    </Link>
  );
}
