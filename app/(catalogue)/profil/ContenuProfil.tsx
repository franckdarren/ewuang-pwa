"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { LienAvant } from "@/components/animations/Glissement";
import { ActivationNotifications } from "@/components/push/ActivationNotifications";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { LIENS_LEGAUX } from "@/lib/config";
import { useAuthStore } from "@/stores/authStore";
import { useFavorisStore } from "@/stores/favorisStore";
import { InfosPersonnelles } from "./InfosPersonnelles";

/**
 * Onglet Profil — `UserPage` d'ewg : bandeau dégradé primaire → turquoise
 * arrondi en bas (32), avatar 88 à initiales bordé turquoise, nom 20/700,
 * e-mail, pastille de rôle ; « Informations personnelles » ; « Paramètres »
 * en tuiles grises (pastille d'icône turquoise, chevron).
 */
export function ContenuProfil() {
  const router = useRouter();
  const etat = useAuthStore((s) => s.etat);
  const profil = useAuthStore((s) => s.profil);
  const deconnecter = useAuthStore((s) => s.deconnecter);
  const [enCours, setEnCours] = useState(false);

  if (etat === "inconnu") {
    return <div className="shimmer h-56 rounded-b-4xl bg-primaire/20" aria-busy="true" />;
  }

  if (etat === "deconnecte" || !profil) {
    return (
      <>
        <Bandeau initiales="?" nom="Bienvenue sur Ewuang" sousTitre="Connectez-vous pour commander et suivre vos achats." />
        <main className="mx-auto w-full max-w-3xl space-y-3 px-4 pt-6">
          <Link href="/login?suite=/profil" className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-primaire texte-bouton text-white">
            <Icone nom="login_rounded" taille={20} />
            Se connecter
          </Link>
          <Link href="/inscription" className="flex min-h-13 items-center justify-center rounded-xl border border-primaire/25 text-ewg-lg font-semibold text-primaire">
            Créer un compte
          </Link>
        </main>
      </>
    );
  }

  async function handleDeconnexion() {
    setEnCours(true);
    useFavorisStore.getState().vider();
    await deconnecter();
    router.replace("/");
  }

  const initiales = (profil.name ?? profil.email ?? "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((m) => m.charAt(0).toUpperCase())
    .join("");
  const boutique = profil.role === "Boutique";

  return (
    <>
      {enCours && <OverlayChargement message="Déconnexion..." />}
      <Bandeau initiales={initiales} nom={profil.name ?? "Mon compte"} sousTitre={profil.email ?? ""} role={boutique ? "Boutique" : "Client"} />

      <main className="mx-auto w-full max-w-3xl px-4">
        <InfosPersonnelles profil={profil} />

        {boutique && (
          <LienAvant href="/boutique" className="mt-5 flex items-center justify-between rounded-[14px] bg-primaire px-4 py-3.5 text-ewg-base font-semibold text-white">
            <span className="flex items-center gap-3">
              <Icone nom="storefront_outlined" taille={22} />
              Ouvrir l&apos;espace boutique
            </span>
            <Icone nom="chevron_right_rounded" taille={22} />
          </LienAvant>
        )}

        <div className="mt-5">
          <ActivationNotifications />
        </div>

        <section className="mt-7">
          <h2 className="mb-3 text-ewg-lg font-bold text-primaire">Paramètres</h2>
          <Tuile href="/messages" icone="chat_bubble_outline_rounded">Mes messages</Tuile>
          <Tuile href="/commandes" icone="receipt_long_outlined">Historique des achats</Tuile>
          <Tuile href="/notifications" icone="notifications_outlined">Notifications</Tuile>
          <Tuile href="/favoris" icone="favorite_outline_rounded">Mes favoris</Tuile>
          <Tuile href="/reclamations" icone="support_agent_rounded">Mes réclamations</Tuile>
          <Tuile href="/remboursements" icone="payments_outlined">Mes remboursements</Tuile>
          <Tuile href="/profil/mot-de-passe" icone="lock_outline_rounded">Changer le mot de passe</Tuile>
          <Tuile href={LIENS_LEGAUX.confidentialite} externe icone="privacy_tip_outlined">Confidentialité</Tuile>
          <Tuile onClick={handleDeconnexion} icone="logout_rounded" rouge>
            Déconnexion
          </Tuile>
          <Link href="/profil/supprimer" className="mt-2 block py-3 text-center text-ewg-md text-erreur/80">
            Supprimer mon compte
          </Link>
        </section>
      </main>
    </>
  );
}

function Bandeau({ initiales, nom, sousTitre, role }: { initiales: string; nom: string; sousTitre: string; role?: string }) {
  return (
    <header
      className="rounded-b-4xl bg-linear-to-br from-primaire to-secondaire/85 px-6 pb-8 text-center text-white"
      style={{ paddingTop: "calc(env(safe-area-inset-top) + 24px)" }}
    >
      <span className="mx-auto flex h-22 w-22 items-center justify-center rounded-full border-[3px] border-secondaire/50 bg-white/15 text-ewg-xxxl font-bold">
        {initiales}
      </span>
      <h1 className="titre-page mt-4">{nom}</h1>
      {sousTitre && <p className="mt-1 text-ewg-base text-white/70">{sousTitre}</p>}
      {role && <span className="mt-1.5 inline-block rounded-[20px] bg-secondaire/25 px-3 py-1 text-ewg-sm font-bold">{role}</span>}
    </header>
  );
}

type PropsTuile = { icone: NomIcone; children: ReactNode; href?: string; externe?: boolean; onClick?: () => void; rouge?: boolean };

/** `_buildSettingsTile` : fond surfaceMuted arrondi 14, pastille d'icône 10 % arrondie 10, chevron. */
function Tuile({ icone, children, href, externe, onClick, rouge = false }: PropsTuile) {
  const contenu = (
    <>
      <span className={`rounded-[10px] p-2 ${rouge ? "bg-erreur/10 text-erreur" : "bg-secondaire/10 text-secondaire"}`}>
        <Icone nom={icone} taille={20} />
      </span>
      <span className={`flex-1 text-ewg-base font-medium ${rouge ? "text-erreur" : "text-primaire"}`}>{children}</span>
      <Icone nom="chevron_right_rounded" taille={22} className="text-primaire/30" />
    </>
  );
  const classes = "mb-2 flex w-full items-center gap-3.5 rounded-[14px] border border-primaire/6 bg-surface px-4 py-3.5 text-left active:bg-primaire/5";
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {contenu}
      </button>
    );
  }
  if (externe && href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {contenu}
      </a>
    );
  }
  return (
    <LienAvant href={href ?? "/"} className={classes}>
      {contenu}
    </LienAvant>
  );
}
