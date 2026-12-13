"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LienAvant } from "@/components/animations/Glissement";
import { Confirmation } from "@/components/ui/Confirmation";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { LIENS_LEGAUX } from "@/lib/config";
import { useAuthStore } from "@/stores/authStore";

type Entree = { href: string; titre: string; icone: NomIcone; actif: (p: string) => boolean; externe?: boolean };

/** Les entrées de `CustomDrawer` d'ewg, dans le même ordre, sur les routes de la PWA. */
const NAVIGATION: Entree[] = [
  { href: "/boutique", titre: "Accueil", icone: "home_rounded", actif: (p) => p === "/boutique" },
  { href: "/boutique/articles", titre: "Ma boutique", icone: "store_rounded", actif: (p) => p === "/boutique/articles" },
  { href: "/boutique/commandes", titre: "Mes commandes", icone: "receipt_long_rounded", actif: (p) => p.startsWith("/boutique/commandes") },
  { href: "/boutique/articles/nouveau", titre: "Créer un article", icone: "add_box_rounded", actif: (p) => p === "/boutique/articles/nouveau" },
  { href: "/boutique/stocks", titre: "Gestion stocks", icone: "inventory_2_rounded", actif: (p) => p.startsWith("/boutique/stocks") },
  { href: "/boutique/statistiques", titre: "Statistiques", icone: "bar_chart_rounded", actif: (p) => p.startsWith("/boutique/statistiques") },
  { href: "/boutique/gains", titre: "Mes gains", icone: "savings_outlined", actif: (p) => p.startsWith("/boutique/gains") },
  { href: "/messages", titre: "Messages", icone: "chat_bubble_outline_rounded", actif: (p) => p.startsWith("/messages") },
  { href: "/boutique/reclamations", titre: "Réclamations", icone: "report_problem_outlined", actif: (p) => p.startsWith("/boutique/reclamations") },
  { href: "/boutique/remboursements", titre: "Remboursements", icone: "account_balance_wallet_outlined", actif: (p) => p.startsWith("/boutique/remboursements") },
  { href: "/boutique/avis", titre: "Avis & commentaires", icone: "star_outline_rounded", actif: (p) => p.startsWith("/boutique/avis") },
  { href: "/boutique/membres", titre: "Mes gérants", icone: "groups_outlined", actif: (p) => p.startsWith("/boutique/membres") },
];

const COMPTE: Entree[] = [
  { href: "/profil/modifier", titre: "Profil", icone: "person_outline_rounded", actif: (p) => p === "/profil/modifier" },
  { href: "/profil/mot-de-passe", titre: "Changer mot de passe", icone: "lock_outline_rounded", actif: (p) => p === "/profil/mot-de-passe" },
  { href: LIENS_LEGAUX.confidentialite, titre: "Confidentialité", icone: "privacy_tip_outlined", actif: () => false, externe: true },
];

function initiales(nom: string): string {
  const mots = nom.trim().split(/\s+/).filter(Boolean);
  if (mots.length === 0) return "B";
  return mots
    .slice(0, 2)
    .map((m) => m.charAt(0).toUpperCase())
    .join("");
}

/**
 * `CustomDrawer` d'ewg : tiroir blanc arrondi 24 à droite qui glisse depuis la
 * gauche ; en-tête dégradé bleu (logo ou initiales sur disque jaune, nom,
 * e-mail, pastille de certification) ; sections NAVIGATION et COMPTE (entrée
 * active : fond primaire 14 %, liseré turquoise, chevron) ; « Se déconnecter »
 * rouge en pied.
 */
export function TiroirBoutique({ ouvert, onFermer }: { ouvert: boolean; onFermer: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const chemin = usePathname();
  const router = useRouter();
  const profil = useAuthStore((s) => s.profil);
  const deconnecter = useAuthStore((s) => s.deconnecter);
  const [confirmer, setConfirmer] = useState(false);
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (ouvert && !d.open) d.showModal();
    if (!ouvert && d.open) d.close();
  }, [ouvert]);

  async function seDeconnecter() {
    setConfirmer(false);
    setEnCours(true);
    await deconnecter();
    router.replace("/login");
  }

  const nom = profil?.name ?? "Ma Boutique";

  return (
    <>
      {enCours && <OverlayChargement message="Déconnexion..." />}
      <dialog
        ref={ref}
        aria-label="Menu de la boutique"
        onCancel={(e) => {
          e.preventDefault();
          onFermer();
        }}
        onClick={(e) => {
          if (e.target === ref.current) onFermer();
        }}
        className="tiroir m-0 h-dvh max-h-none w-76 max-w-[85vw] overflow-hidden rounded-r-3xl bg-white p-0 backdrop:bg-black/54"
      >
        <div className="flex h-full flex-col">
          <header
            className="rounded-br-4xl bg-linear-to-br from-primaire to-[#1e4a7a] px-5 pb-6"
            style={{ paddingTop: "calc(env(safe-area-inset-top) + 16px)" }}
          >
            <div className="flex items-center gap-3.5">
              <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-linear-to-r from-tertiaire to-tertiaire/80 text-ewg-xxl font-bold text-primaire shadow-[0_4px_12px_rgb(246_232_36/0.4)]">
                {profil?.logo ? <Image src={profil.logo} alt="" fill sizes="56px" unoptimized className="object-cover" /> : initiales(nom)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-ewg-xl font-bold text-white">{nom}</p>
                {profil?.email && <p className="mt-0.5 truncate text-ewg-sm text-white/70">{profil.email}</p>}
              </div>
            </div>
            <span
              className={`mt-4 inline-flex items-center gap-1.5 rounded-[20px] border border-white/40 px-3 py-1.5 text-ewg-xs font-semibold text-white ${
                profil?.certifiee ? "bg-succes/25" : "bg-white/12"
              }`}
            >
              <Icone nom={profil?.certifiee ? "verified_rounded" : "verified_outlined"} taille={14} />
              {profil?.certifiee ? "Boutique certifiée" : "Non certifiée"}
            </span>
          </header>

          <nav aria-label="Menu de la boutique" className="flex-1 overflow-y-auto pb-4 pt-2">
            <TitreSection>NAVIGATION</TitreSection>
            {NAVIGATION.map((e) => (
              <Lien key={e.href} entree={e} actif={e.actif(chemin)} onFermer={onFermer} />
            ))}
            <hr className="mx-6 my-3 border-bordure" />
            <TitreSection>COMPTE</TitreSection>
            {COMPTE.map((e) => (
              <Lien key={e.href} entree={e} actif={e.actif(chemin)} onFermer={onFermer} />
            ))}
          </nav>

          <div className="px-4 pt-0" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 16px)" }}>
            <button
              type="button"
              onClick={() => {
                // Le tiroir se referme d'abord : la confirmation s'affiche au-dessus de l'écran.
                onFermer();
                setConfirmer(true);
              }}
              className="flex w-full items-center justify-center gap-2.5 rounded-[14px] border border-erreur/20 bg-linear-to-r from-erreur/8 to-erreur/4 py-3.5 text-ewg-base font-semibold text-erreur"
            >
              <span className="rounded-lg bg-erreur/12 p-1.5">
                <Icone nom="logout_rounded" taille={18} />
              </span>
              Se déconnecter
            </button>
          </div>
        </div>

      </dialog>
      {confirmer && (
        <Confirmation
          titre="Se déconnecter"
          texte="Êtes-vous sûr de vouloir vous déconnecter ?"
          action="Se déconnecter"
          onAnnuler={() => setConfirmer(false)}
          onConfirmer={() => void seDeconnecter()}
        />
      )}
    </>
  );
}

function TitreSection({ children }: { children: string }) {
  return <p className="px-6 pb-1 pt-3 text-ewg-xs font-bold tracking-[1.2px] text-texte-secondaire/60">{children}</p>;
}

/** `_buildNavItem`. */
function Lien({ entree: e, actif, onFermer }: { entree: Entree; actif: boolean; onFermer: () => void }) {
  const classes = `mx-3 my-0.5 flex items-center rounded-xl border px-4 py-3 transition-colors duration-200 ${
    actif ? "border-primaire/30 bg-primaire/14" : "border-transparent hover:bg-primaire/4"
  }`;
  const contenu = (
    <>
      <span className={`mr-3 w-0.75 rounded-sm bg-secondaire transition-all duration-200 ${actif ? "h-6" : "h-0 -mr-0.75"}`} aria-hidden />
      <span className={`rounded-[10px] p-2 ${actif ? "bg-secondaire/20 text-secondaire-fonce" : "bg-primaire/5 text-texte-secondaire"}`}>
        <Icone nom={e.icone} taille={20} />
      </span>
      <span className={`ml-3.5 flex-1 text-ewg-base ${actif ? "font-semibold text-primaire" : "font-medium text-primaire/70"}`}>{e.titre}</span>
      {actif && <Icone nom="chevron_right_rounded" taille={18} className="text-secondaire-fonce" />}
    </>
  );
  if (e.externe) {
    return (
      <a href={e.href} target="_blank" rel="noopener noreferrer" onClick={onFermer} className={classes}>
        {contenu}
      </a>
    );
  }
  return (
    <LienAvant href={e.href} onClick={onFermer} aria-current={actif ? "page" : undefined} className={classes}>
      {contenu}
    </LienAvant>
  );
}
