"use client";

import Image from "next/image";
import { useState } from "react";
import { LienAvant } from "@/components/animations/Glissement";
import { ActivationNotifications } from "@/components/push/ActivationNotifications";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import { lireNombre, lireObjet } from "@/lib/catalogue/types";
import { useApi, type EtatApi } from "@/lib/useApi";
import { useAuthStore } from "@/stores/authStore";

/** `LoadAnalyticsDashboard(periode: 'month')` : le mois en cours. */
const lireMois = (v: unknown) => {
  const s = lireObjet(lireObjet(v).stats);
  return { encaisse: lireNombre(lireObjet(s.finances).chiffre_affaires), commandes: lireNombre(lireObjet(s.resume).total_commandes) };
};
const lireRuptures = (v: unknown) => lireNombre(lireObjet(lireObjet(v).summary).outOfStock);

/** `montantCourt` d'ewg : 1,2 M · 45 k · 800. */
function montantCourt(n: number): string {
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return `${m.toFixed(m < 10 ? 1 : 0).replace(".", ",")} M`;
  }
  if (n >= 1000) return `${Math.round(n / 1000)} k`;
  return String(Math.round(n));
}

/** Heure à Libreville : le téléphone peut être réglé sur un autre fuseau. */
function salutation(): string {
  const heure = Number(new Intl.DateTimeFormat("fr-FR", { timeZone: "Africa/Libreville", hour: "numeric", hourCycle: "h23" }).format(new Date()));
  return heure >= 5 && heure < 18 ? "Bonjour" : "Bonsoir";
}

type Raccourci = { icone: NomIcone; titre: string; sousTitre: string; href: string };

/**
 * Les `_raccourcis` d'ewg. « Livraisons » n'y figure pas : la PWA n'a pas
 * encore d'écran de suivi des livraisons côté boutique.
 */
const RACCOURCIS: Raccourci[] = [
  { icone: "add_circle_outline_rounded", titre: "Créer un article", sousTitre: "Ajouter un produit", href: "/boutique/articles/nouveau" },
  { icone: "receipt_long_rounded", titre: "Commandes", sousTitre: "Voir les commandes", href: "/boutique/commandes" },
  { icone: "store_rounded", titre: "Ma boutique", sousTitre: "Gérer mes articles", href: "/boutique/articles" },
  { icone: "inventory_2_rounded", titre: "Stocks", sousTitre: "Gérer les stocks", href: "/boutique/stocks" },
  { icone: "bar_chart_rounded", titre: "Statistiques", sousTitre: "Voir les stats", href: "/boutique/statistiques" },
  { icone: "savings_outlined", titre: "Mes gains", sousTitre: "Versements reçus", href: "/boutique/gains" },
  { icone: "chat_bubble_outline_rounded", titre: "Messages", sousTitre: "Conversations", href: "/messages" },
  { icone: "star_rounded", titre: "Avis", sousTitre: "Notes & commentaires", href: "/boutique/avis" },
  { icone: "report_problem_outlined", titre: "Réclamations", sousTitre: "Litiges clients", href: "/boutique/reclamations" },
];

/**
 * `HomePage` (boutique) d'ewg : carte d'accueil dégradée (logo, salutation au
 * prénom du propriétaire, nom de la boutique), indicateurs du mois
 * (Encaissé, Commandes, Ruptures) et grille d'actions rapides.
 */
export function TableauDeBord() {
  const profil = useAuthStore((s) => s.profil);
  const [bonjour] = useState(salutation);
  const mois = useApi("/analytics/vendeur/ventes?periode=month", lireMois);
  const ruptures = useApi("/stocks/low-stock?threshold=5&type=all", lireRuptures);

  const prenom = profil?.proprietaire?.trim().split(/\s+/)[0];
  const n = ruptures.etat === "ok" ? ruptures.donnees : 0;

  return (
    <div className="fondu-phase">
      <section className="rounded-[20px] bg-linear-to-br from-primaire to-primaire/80 p-5 shadow-[0_6px_15px_rgb(24_51_86/0.3)]">
        <div className="flex items-center gap-4">
          <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/20 text-white">
            {profil?.logo ? <Image src={profil.logo} alt="" fill sizes="56px" unoptimized className="object-cover" /> : <Icone nom="storefront_rounded" taille={32} />}
          </span>
          <div className="min-w-0">
            <p className="text-ewg-md text-white/80">{prenom ? `${bonjour} ${prenom},` : `${bonjour},`}</p>
            <h2 className="titre-page mt-1 line-clamp-2 text-white">{profil?.name ?? "Ma boutique"}</h2>
          </div>
        </div>
      </section>

      <h2 className="titre-section mt-6 text-primaire">Ce mois-ci</h2>
      <div className="mt-3 grid grid-cols-3 gap-2.5">
        <Indicateur etat={mois} valeur={(d) => montantCourt(d.encaisse)} icone="payments_rounded" libelle="Encaissé" pastille="bg-primaire" href="/boutique/statistiques" />
        <Indicateur etat={mois} valeur={(d) => String(d.commandes)} icone="receipt_long_rounded" libelle="Commandes" pastille="bg-secondaire-fonce" href="/boutique/commandes" />
        <Indicateur etat={ruptures} valeur={(d) => String(d)} icone="inventory_2_rounded" libelle="Ruptures" pastille={n > 0 ? "bg-erreur" : "bg-succes"} href="/boutique/stocks" />
      </div>

      <h2 className="titre-section mt-6 text-primaire">Actions rapides</h2>
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {RACCOURCIS.map((r) => (
          <li key={r.href}>
            <LienAvant
              href={r.href}
              className="flex h-33 flex-col rounded-2xl border border-secondaire/45 bg-white p-4 transition-colors active:bg-primaire/3"
            >
              <span className="self-start rounded-xl bg-secondaire-fonce p-2.5 text-white">
                <Icone nom={r.icone} taille={24} />
              </span>
              <span className="mt-3 truncate text-ewg-lg font-semibold text-primaire">{r.titre}</span>
              <span className="mt-1 truncate text-ewg-sm text-texte-secondaire">{r.sousTitre}</span>
            </LienAvant>
          </li>
        ))}
      </ul>

      <div className="mt-6">
        <ActivationNotifications />
      </div>
    </div>
  );
}

type PropsIndicateur<T> = {
  etat: EtatApi<T>;
  valeur: (d: T) => string;
  icone: NomIcone;
  libelle: string;
  pastille: string;
  href: string;
};

/** `_buildTuile` : pastille ronde colorée, valeur 20/800 (repère grisé en chargement, tiret en erreur), libellé. */
function Indicateur<T>({ etat, valeur, icone, libelle, pastille, href }: PropsIndicateur<T>) {
  const texte = etat.etat === "ok" ? valeur(etat.donnees) : null;
  return (
    <LienAvant
      href={href}
      aria-label={texte === null ? `${libelle}, donnée indisponible` : `${libelle}, ${texte}, ce mois-ci`}
      className="flex flex-col items-center rounded-2xl border border-secondaire/45 bg-white px-3 py-3.5 active:bg-primaire/3"
    >
      <span className={`rounded-full p-1.75 text-white ${pastille}`}>
        <Icone nom={icone} taille={17} />
      </span>
      <span className="mt-2 flex h-6 items-center">
        {etat.etat === "erreur" ? (
          <Icone nom="remove_rounded" taille={18} className="text-texte-secondaire" />
        ) : texte === null ? (
          <span className="shimmer h-3.25 w-11.5 rounded bg-primaire/8" />
        ) : (
          <span className="min-w-0 truncate text-ewg-xxl font-extrabold text-primaire">{texte}</span>
        )}
      </span>
      <span className="mt-0.5 truncate text-ewg-xs text-texte-secondaire">{libelle}</span>
    </LienAvant>
  );
}
