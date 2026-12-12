"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import type { Operateur } from "@/lib/paiement/client";
import type { LignePanier } from "@/stores/panierStore";
import { formatFcfa } from "@/lib/format";

/** Blocs visuels du formulaire de commande d'ewg (`commande_form.dart`). */

/** `_sectionTitle` : 13/700 primaire, espacement 0,5. */
export function TitreBloc({ children }: { children: ReactNode }) {
  return <h2 className="mb-2.5 text-ewg-md font-bold tracking-[0.5px] text-primaire">{children}</h2>;
}

/** `_articlesRecap` : carte blanche repliable « N articles à payer ». */
export function RecapArticles({ lignes }: { lignes: LignePanier[] }) {
  const [ouvert, setOuvert] = useState(false);
  const n = lignes.reduce((t, l) => t + l.quantite, 0);
  return (
    <section className="overflow-hidden rounded-xl border border-primaire/10 bg-white">
      <button type="button" onClick={() => setOuvert((o) => !o)} aria-expanded={ouvert} className="flex w-full items-center gap-2.5 px-3.5 py-3 text-left">
        <Icone nom="shopping_bag_outlined" taille={18} className="text-secondaire" />
        <span className="flex-1 text-ewg-base font-semibold text-primaire">
          {n} article{n > 1 ? "s" : ""} à payer
        </span>
        <span className="text-ewg-md font-semibold text-secondaire">{ouvert ? "Masquer" : "Voir"}</span>
        <Icone nom={ouvert ? "expand_less_rounded" : "expand_more_rounded"} taille={20} className="text-secondaire" />
      </button>
      {ouvert && (
        <ul className="fondu-phase px-3.5 pb-2.5">
          <li aria-hidden className="mb-1 h-px bg-primaire/8" />
          {lignes.map((l) => (
            <li key={`${l.articleId}-${l.variationId}`} className="flex items-center gap-2.5 pt-2.5">
              <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-primaire/5">
                {l.image && <Image src={l.image} alt="" fill sizes="40px" className="object-cover" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-ewg-md font-semibold text-primaire">{l.nom}</span>
                {l.libelleVariation && <span className="block truncate text-ewg-xs text-texte-secondaire">{l.libelleVariation}</span>}
              </span>
              <span className="rounded-md bg-primaire/6 px-1.75 py-0.5 text-ewg-xs font-bold text-primaire">×{l.quantite}</span>
              <span className="text-ewg-md font-bold tabular-nums text-primaire">{formatFcfa(l.prix * l.quantite)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** `_carteModeRemise` : carte 14, primaire 8 % + bord 1,6 quand choisie. */
export function CarteModeRemise({
  icone,
  titre,
  detail,
  actif,
  onChoisir,
}: {
  icone: NomIcone;
  titre: string;
  detail: string;
  actif: boolean;
  onChoisir: () => void;
}) {
  return (
    <label
      className={`block cursor-pointer rounded-[14px] px-3 py-3.5 transition-colors duration-200 has-focus-visible:outline-2 has-focus-visible:outline-secondaire ${
        actif ? "border-[1.6px] border-primaire bg-primaire/8" : "border border-gray-500/35 bg-white"
      }`}
    >
      <input type="radio" name="mode-remise" checked={actif} onChange={onChoisir} className="sr-only" />
      <Icone nom={icone} taille={24} className={actif ? "text-primaire" : "text-gray-600"} />
      <span className={`mt-2 block text-[13.5px] font-bold ${actif ? "text-primaire" : "text-gray-800"}`}>{titre}</span>
      <span className="mt-0.5 block text-[11.5px] text-gray-600">{detail}</span>
    </label>
  );
}

export const OPERATEURS: Record<Operateur, { libelle: string; logo: string; couleur: string }> = {
  airtel_money: { libelle: "Airtel Money", logo: "/operateurs/airtel.png", couleur: "#e53935" },
  moov_money: { libelle: "Moov Money", logo: "/operateurs/moov.png", couleur: "#1565c0" },
};

/** `_operateurCard` : logo 48×36, couleur de l'opérateur en bord 2 px et fond 7 % quand choisi, coche. */
export function CarteOperateur({ operateur, actif, onChoisir }: { operateur: Operateur; actif: boolean; onChoisir: () => void }) {
  const o = OPERATEURS[operateur];
  return (
    <label
      className="flex cursor-pointer items-center gap-3 rounded-xl px-4 py-3 transition-colors duration-200 has-focus-visible:outline-2 has-focus-visible:outline-secondaire"
      style={{
        border: actif ? `2px solid ${o.couleur}` : "1px solid rgb(24 51 86 / 0.15)",
        backgroundColor: actif ? `${o.couleur}12` : "#ffffff",
      }}
    >
      <input type="radio" name="operateur" checked={actif} onChange={onChoisir} className="sr-only" />
      <Image src={o.logo} alt="" width={48} height={36} className="h-9 w-12 object-contain" />
      <span className="flex-1 text-ewg-base font-semibold" style={{ color: actif ? o.couleur : "var(--primaire)" }}>
        {o.libelle}
      </span>
      {actif && (
        <span className="fondu-phase" style={{ color: o.couleur }}>
          <Icone nom="check_circle_rounded" taille={20} />
        </span>
      )}
    </label>
  );
}

/** `_bandeauErreur` : rouge 8 %, bord 35 %, icône + texte 13. */
export function BandeauErreur({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="fondu-phase flex items-start gap-2 rounded-xl border border-erreur/35 bg-erreur/8 p-3 text-ewg-md text-erreur">
      <Icone nom="error_outline_rounded" taille={20} className="shrink-0" />
      <span>{children}</span>
    </p>
  );
}
