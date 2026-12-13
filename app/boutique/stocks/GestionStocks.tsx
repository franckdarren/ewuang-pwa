"use client";

import { useState, type FormEvent } from "react";
import { EntreeCarte } from "@/components/animations/EntreeCarte";
import { Icone } from "@/components/ui/Icone";
import { ListeChargement, ListeErreur, ListeVide } from "@/components/ui/EtatsListe";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { afficherToast } from "@/components/ui/Toast";
import { apiEnvoyer } from "@/lib/apiFetch";
import { lireArticles, type Article } from "@/lib/catalogue/types";
import { useApi } from "@/lib/useApi";
import { useAuthStore } from "@/stores/authStore";

/** `seuilStockFaible` d'ewg. */
const SEUIL_FAIBLE = 5;
/** Plafond accepté par les routes de mise à jour. */
const QUANTITE_MAX = 100000;

type Filtre = "all" | "low" | "out";

/**
 * Une ligne de stock : un article sans variante, ou une variante. Un article
 * à variantes a un stock **calculé** par le serveur : on ne modifie que ses
 * variantes.
 */
type Ligne = { cle: string; article: string; variante: string; sansVariante: boolean; stock: number; chemin: string; corps: (n: number) => Record<string, number> };

function lignes(articles: Article[]): Ligne[] {
  return articles.flatMap((a): Ligne[] =>
    a.variations.length === 0
      ? [{ cle: a.id, article: a.nom, variante: "", sansVariante: true, stock: a.stock, chemin: `/articles/update/${a.id}`, corps: (n) => ({ stock: n }) }]
      : a.variations.map((v) => ({
          cle: v.id,
          article: a.nom,
          variante: [v.couleur, v.taille].filter(Boolean).join(" - "),
          sansVariante: false,
          stock: v.stock,
          chemin: `/stocks/update/${v.id}`,
          corps: (n) => ({ quantite: n }),
        })),
  );
}

const faible = (l: Ligne) => l.stock > 0 && l.stock <= SEUIL_FAIBLE;
const rupture = (l: Ligne) => l.stock === 0;
const references = (n: number) => `${n} référence${n > 1 ? "s" : ""}`;

/**
 * `StockPage` d'ewg : puces Tous / Faible / Rupture avec compteur, résumé,
 * une carte par ligne de stock (bord et pastille à la couleur du niveau :
 * RUPTURE, FAIBLE, EN STOCK) et un crayon qui ouvre « Modifier le stock ».
 */
export function GestionStocks() {
  const boutiqueId = useAuthStore((s) => s.profil?.boutique_id ?? s.profil?.id ?? null);
  const r = useApi(boutiqueId ? `/articles/user/${encodeURIComponent(boutiqueId)}` : null, lireArticles);
  const [filtre, setFiltre] = useState<Filtre>("all");
  const [aModifier, setAModifier] = useState<Ligne | null>(null);
  const [enCours, setEnCours] = useState(false);

  const toutes = r.etat === "ok" ? lignes(r.donnees) : [];
  const nbFaibles = toutes.filter(faible).length;
  const nbRuptures = toutes.filter(rupture).length;
  const visibles = filtre === "low" ? toutes.filter(faible) : filtre === "out" ? toutes.filter(rupture) : toutes;

  async function enregistrer(l: Ligne, quantite: number) {
    setAModifier(null);
    setEnCours(true);
    const res = await apiEnvoyer(l.chemin, "PATCH", l.corps(quantite), "Le stock n'a pas pu être enregistré.");
    setEnCours(false);
    afficherToast(res.ok ? "Stock mis à jour" : res.message);
    if (res.ok) r.recharger();
  }

  const resume =
    filtre === "out"
      ? `${references(nbRuptures)} à 0 unité`
      : filtre === "low"
        ? `${references(nbFaibles)} entre 1 et ${SEUIL_FAIBLE} unités`
        : `${references(toutes.length)} en stock · ${nbRuptures} en rupture · ${nbFaibles} sous ${SEUIL_FAIBLE} unités`;

  return (
    <>
      {enCours && <OverlayChargement message="Mise à jour du stock..." />}

      <nav aria-label="Filtrer le stock" className="-mt-1 flex gap-2 pb-3">
        {(
          [
            ["all", "Tous", toutes.length],
            ["low", "Faible", nbFaibles],
            ["out", "Rupture", nbRuptures],
          ] as const
        ).map(([cle, libelle, n]) => {
          const actif = filtre === cle;
          return (
            <button
              key={cle}
              type="button"
              aria-pressed={actif}
              aria-label={r.etat === "ok" ? `${libelle}, ${references(n)}` : libelle}
              onClick={() => setFiltre(cle)}
              className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-[20px] border px-3 py-2 text-ewg-sm font-semibold transition-colors duration-200 ${
                actif ? "border-primaire bg-primaire text-white" : "border-primaire/15 bg-white text-primaire"
              }`}
            >
              {libelle}
              {r.etat === "ok" && <span className={`rounded-full px-1.5 text-ewg-xs font-bold ${actif ? "bg-white/25" : "bg-primaire/8"}`}>{n}</span>}
            </button>
          );
        })}
      </nav>

      {r.etat === "chargement" && <ListeChargement />}
      {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
      {r.etat === "ok" && toutes.length === 0 && (
        <ListeVide titre="Aucun article dans votre boutique" icone="inventory_2_outlined" action={{ libelle: "Créer un article", href: "/boutique/articles/nouveau" }}>
          Créez un article pour suivre son stock ici.
        </ListeVide>
      )}
      {r.etat === "ok" && toutes.length > 0 && (
        <div className="fondu-phase">
          <div className="mb-2.5 flex items-start gap-1.5">
            <Icone nom="info_outline_rounded" taille={14} className="mt-0.5 shrink-0 text-primaire/45" />
            <div>
              <p className="text-ewg-sm text-primaire/60">{resume}</p>
              {filtre === "all" && <p className="text-ewg-xs text-primaire/40">Une ligne par article, ou par variation (couleur/taille) quand l&apos;article en a.</p>}
            </div>
          </div>
          {visibles.length === 0 ? (
            <div className="flex flex-col items-center px-8 py-8 text-center">
              <span className="flex h-22 w-22 items-center justify-center rounded-full bg-secondaire/8 text-secondaire/70">
                <Icone nom="check_circle_outline" taille={40} />
              </span>
              <p className="mt-5 text-ewg-lg font-bold text-primaire">{filtre === "out" ? "Aucune rupture" : "Aucun stock faible"}</p>
              <p className="mt-2 text-ewg-base text-texte-secondaire">
                {filtre === "out"
                  ? `Vos ${references(toutes.length)} ont toutes au moins 1 unité en stock.`
                  : `Vos ${references(toutes.length)} ont toutes plus de ${SEUIL_FAIBLE} unités.`}
              </p>
              <button type="button" onClick={() => setFiltre("all")} className="mt-7 rounded-[14px] bg-primaire px-6 py-3.5 text-ewg-base font-semibold text-white">
                Voir tout le stock
              </button>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {visibles.map((l, i) => (
                <li key={l.cle}>
                  <EntreeCarte rang={i}>
                    <CarteStock ligne={l} onModifier={() => setAModifier(l)} />
                  </EntreeCarte>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {aModifier && <DialogueStock ligne={aModifier} onAnnuler={() => setAModifier(null)} onEnregistrer={(n) => void enregistrer(aModifier, n)} />}
    </>
  );
}

/** Couleur du niveau (`_stockColor`) : rouge en rupture, ambre sous le seuil, vert sinon. */
function niveau(stock: number): { libelle: string; texte: string; fond: string; bord: string } {
  if (stock === 0) return { libelle: "RUPTURE", texte: "text-erreur", fond: "bg-erreur/10", bord: "border-erreur/30" };
  if (stock <= SEUIL_FAIBLE) return { libelle: "FAIBLE", texte: "text-attention", fond: "bg-attention/10", bord: "border-attention/30" };
  return { libelle: "EN STOCK", texte: "text-succes", fond: "bg-succes/10", bord: "border-succes/30" };
}

/** `_buildStockItem`. */
function CarteStock({ ligne: l, onModifier }: { ligne: Ligne; onModifier: () => void }) {
  const n = niveau(l.stock);
  return (
    <div className={`flex items-center rounded-[14px] border bg-white py-3.5 pl-3.5 pr-1.5 shadow-[0_2px_8px_rgb(24_51_86/0.04)] ${n.bord}`}>
      <div className="min-w-0 flex-1">
        <p className="truncate text-ewg-lg font-semibold text-primaire">{l.article}</p>
        {l.variante ? (
          <p className="mt-0.5 truncate text-ewg-sm text-primaire/50">{l.variante}</p>
        ) : (
          l.sansVariante && <span className="mt-1 inline-block rounded bg-primaire/6 px-1.5 py-0.5 text-ewg-xs font-semibold text-primaire/60">Sans variation</span>
        )}
      </div>
      <div className={`ml-2 shrink-0 rounded-lg px-2.5 py-1.5 text-center ${n.fond}`}>
        <p className={`text-ewg-lg font-bold ${n.texte}`}>{l.stock > 1 ? `${l.stock} unités` : `${l.stock} unité`}</p>
        <p className={`text-ewg-xs font-semibold ${n.texte}`}>{n.libelle}</p>
      </div>
      <button type="button" onClick={onModifier} aria-label={`Modifier le stock de ${l.article}${l.variante ? `, ${l.variante}` : ""}`} className="ml-0.5 flex h-11 w-11 items-center justify-center rounded-full text-secondaire hover:bg-secondaire/10">
        <Icone nom="edit_outlined" taille={20} />
      </button>
    </div>
  );
}

/** `_StockUpdateDialog` : nom, variante, « Nouvelle quantité » en unités, Annuler / Enregistrer. */
function DialogueStock({ ligne: l, onAnnuler, onEnregistrer }: { ligne: Ligne; onAnnuler: () => void; onEnregistrer: (n: number) => void }) {
  const [saisie, setSaisie] = useState(String(l.stock));
  const [erreur, setErreur] = useState<string | null>(null);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const s = saisie.trim();
    if (!s) return setErreur("Indiquez une quantité");
    const n = Number(s);
    if (!Number.isInteger(n) || n < 0 || n > QUANTITE_MAX) return setErreur("Quantité invalide");
    onEnregistrer(n);
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="titre-stock" className="fondu-phase fixed inset-0 z-60 flex items-center justify-center bg-black/54 px-8">
      <form onSubmit={handleSubmit} noValidate className="w-full max-w-sm rounded-[20px] bg-white p-6">
        <h2 id="titre-stock" className="flex items-center gap-3 text-ewg-xl font-semibold text-primaire">
          <span className="rounded-[10px] bg-secondaire/15 p-2 text-secondaire">
            <Icone nom="inventory_2_outlined" taille={20} />
          </span>
          Modifier le stock
        </h2>
        <p className="mt-4 text-ewg-lg font-semibold text-primaire">{l.article}</p>
        {l.variante && <p className="mt-1 text-ewg-md text-primaire/50">{l.variante}</p>}
        <label htmlFor="quantite-stock" className="mt-5 block text-ewg-sm font-medium text-primaire/60">
          Nouvelle quantité
        </label>
        <div className={`mt-1.5 flex items-center gap-2 rounded-[14px] border bg-primaire/3 px-3 focus-within:border-secondaire ${erreur ? "border-erreur" : "border-primaire/12"}`}>
          <Icone nom="inventory_outlined" taille={22} className="text-secondaire" />
          <input
            id="quantite-stock"
            autoFocus
            inputMode="numeric"
            value={saisie}
            onChange={(e) => {
              setSaisie(e.target.value.replace(/\D/g, ""));
              setErreur(null);
            }}
            className="h-13 min-w-0 flex-1 bg-transparent text-ewg-xl font-semibold text-primaire outline-none"
          />
          <span className="text-ewg-base text-primaire/50">unités</span>
        </div>
        {erreur && (
          <p role="alert" className="mt-1.5 text-ewg-sm text-erreur">
            {erreur}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onAnnuler} className="rounded-full px-4 py-2.5 text-ewg-base font-semibold text-primaire/60 hover:bg-primaire/5">
            Annuler
          </button>
          <button type="submit" className="rounded-xl bg-primaire px-5 py-2.5 text-ewg-base font-semibold text-white">
            Enregistrer
          </button>
        </div>
      </form>
    </div>
  );
}
