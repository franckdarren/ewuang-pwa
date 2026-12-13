"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { EntreeCarte } from "@/components/animations/EntreeCarte";
import { Icone } from "@/components/ui/Icone";
import { ListeChargement, ListeErreur, ListeVide } from "@/components/ui/EtatsListe";
import { lireListe, lireNombre, lireObjet, lireTexte } from "@/lib/catalogue/types";
import { formatJour } from "@/lib/dates";
import { useApi } from "@/lib/useApi";
import { useAuthStore } from "@/stores/authStore";

/**
 * `BoutiqueReviewsPage` d'ewg : carte de synthèse (moyenne, étoiles,
 * répartition, articles notés), tri et filtre par note, une carte par avis
 * (initiale, nom, date, étoiles, commentaire, article, « À modérer »).
 * En lecture seule : la modération est réservée à l'administration.
 */

interface Avis {
  id: string;
  note: number;
  commentaire: string | null;
  client: string;
  article: string | null;
  image: string | null;
  modere: boolean;
  creeLe: string;
}

interface DonneesAvis {
  moyenne: number;
  total: number;
  articlesNotes: number;
  repartition: Record<1 | 2 | 3 | 4 | 5, number>;
  avis: Avis[];
}

function lireAvis(v: unknown): DonneesAvis {
  const o = lireObjet(v);
  const s = lireObjet(o.statistics);
  const r = lireObjet(s.ratingDistribution);
  return {
    moyenne: lireNombre(s.averageRating),
    total: lireNombre(s.totalReviews),
    articlesNotes: lireNombre(s.totalArticlesNotes),
    repartition: { 5: lireNombre(r["5"]), 4: lireNombre(r["4"]), 3: lireNombre(r["3"]), 2: lireNombre(r["2"]), 1: lireNombre(r["1"]) },
    avis: lireListe(o.reviews)
      .map((x): Avis | null => {
        const a = lireObjet(x);
        const id = lireTexte(a.id);
        if (!id) return null;
        const article = lireObjet(a.article);
        return {
          id,
          note: lireNombre(a.note),
          commentaire: lireTexte(a.commentaire),
          client: lireTexte(lireObjet(a.user).name) ?? "Utilisateur",
          article: lireTexte(article.nom),
          image: lireTexte(article.image_principale),
          modere: a.is_moderated === true,
          creeLe: lireTexte(a.created_at) ?? "",
        };
      })
      .filter((a): a is Avis => a !== null),
  };
}

const TRIS = { recent: "Récents", oldest: "Anciens", highest: "Meilleurs", lowest: "Pires" } as const;
type Tri = keyof typeof TRIS;

function Etoiles({ note, taille }: { note: number; taille: number }) {
  const pleines = Math.round(note);
  return (
    <span className="flex text-etoile" role="img" aria-label={`${pleines} sur 5`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Icone key={i} nom={i < pleines ? "star_rounded" : "star_outline_rounded"} taille={taille} />
      ))}
    </span>
  );
}

export function AvisBoutique() {
  const boutiqueId = useAuthStore((s) => s.profil?.boutique_id ?? s.profil?.id ?? null);
  const [tri, setTri] = useState<Tri>("recent");
  const [note, setNote] = useState<number | null>(null);
  const filtres = `sort=${tri}${note ? `&note=${note}` : ""}`;
  const r = useApi(boutiqueId ? `/reviews/boutique/${encodeURIComponent(boutiqueId)}?limit=50&${filtres}` : null, lireAvis);

  if (r.etat === "chargement") return <ListeChargement />;
  if (r.etat === "erreur") return <ListeErreur message={r.message} onReessayer={r.recharger} />;
  const d = r.donnees;

  return (
    <div className="fondu-phase">
      <section className="rounded-[20px] bg-white p-5 shadow-[0_6px_16px_rgb(24_51_86/0.08)]">
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-center">
            <p className="text-ewg-display font-bold text-primaire">{d.moyenne.toFixed(1)}</p>
            <Etoiles note={d.moyenne} taille={18} />
            <p className="mt-1 text-ewg-sm font-medium text-texte-secondaire">{d.total} avis</p>
          </div>
          <ul className="min-w-0 flex-1">
            {([5, 4, 3, 2, 1] as const).map((n) => (
              <li key={n} className="flex items-center py-0.75">
                <span className="w-4.5 text-ewg-sm font-semibold text-primaire">{n}</span>
                <Icone nom="star_rounded" taille={12} className="text-etoile" />
                <span className="mx-2 h-1.5 flex-1 overflow-hidden rounded-lg bg-primaire/6">
                  <span className="block h-full rounded-lg bg-etoile" style={{ width: `${d.total ? (d.repartition[n] / d.total) * 100 : 0}%` }} />
                </span>
                <span className="w-7 text-right text-ewg-xs font-semibold text-texte-secondaire/80">{d.repartition[n]}</span>
              </li>
            ))}
          </ul>
        </div>
        {d.articlesNotes > 0 && (
          <p className="mt-4 flex items-center justify-center gap-1.5 border-t border-bordure pt-3 text-ewg-sm font-medium text-texte-secondaire/80">
            <Icone nom="inventory_2_outlined" taille={16} className="text-texte-secondaire/70" />
            {d.articlesNotes} article{d.articlesNotes > 1 ? "s" : ""} noté{d.articlesNotes > 1 ? "s" : ""}
          </p>
        )}
      </section>

      <nav aria-label="Trier et filtrer" className="-mx-4 mt-2 flex items-center gap-2 overflow-x-auto px-4 pb-2 pt-3 scrollbar-none">
        {(Object.keys(TRIS) as Tri[]).map((t) => (
          <Puce key={t} actif={tri === t} onClick={() => setTri(t)}>
            {TRIS[t]}
          </Puce>
        ))}
        <span className="h-6 w-px shrink-0 bg-primaire/10" aria-hidden />
        <Puce actif={note === null} onClick={() => setNote(null)} libelle="Toutes les notes">
          Tous
        </Puce>
        {[5, 4, 3, 2, 1].map((n) => (
          <Puce key={n} actif={note === n} onClick={() => setNote(n)} libelle={`${n} étoiles`}>
            {`${n}★`}
          </Puce>
        ))}
      </nav>

      {d.avis.length === 0 ? (
        <ListeVide titre="Aucun avis pour le moment" icone="rate_review_outlined">
          Les avis laissés par vos clients apparaîtront ici dès leur publication.
        </ListeVide>
      ) : (
        <ul className="mt-2 space-y-3">
          {d.avis.map((a, i) => (
            <li key={a.id}>
              <EntreeCarte rang={i}>
                <CarteAvis avis={a} />
              </EntreeCarte>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Puce({ actif, onClick, libelle, children }: { actif: boolean; onClick: () => void; libelle?: string; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={actif}
      aria-label={libelle}
      onClick={onClick}
      className={`flex min-h-11 shrink-0 items-center rounded-[20px] border px-3.5 py-2 text-ewg-sm font-semibold transition-colors duration-200 ${
        actif ? "border-primaire bg-primaire text-white" : "border-primaire/15 bg-white text-primaire"
      }`}
    >
      {children}
    </button>
  );
}

/** `_buildReviewCard`. */
function CarteAvis({ avis: a }: { avis: Avis }) {
  return (
    <article className="rounded-2xl bg-white p-4 shadow-[0_3px_10px_rgb(24_51_86/0.05)]">
      <header className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondaire/15 text-ewg-lg font-bold text-primaire" aria-hidden>
          {a.client.charAt(0).toUpperCase() || "?"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-ewg-lg font-bold text-primaire">{a.client}</p>
          <p className="mt-0.5 truncate text-ewg-xs text-texte-secondaire/70">{formatJour(a.creeLe)}</p>
        </div>
        <Etoiles note={a.note} taille={16} />
      </header>
      {a.commentaire?.trim() && <p className="mt-3 whitespace-pre-line text-ewg-md leading-normal text-texte-secondaire">{a.commentaire}</p>}
      {a.article && (
        <div className="mt-3 flex items-center gap-2.5 rounded-[10px] bg-primaire/4 p-2">
          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-secondaire/6 text-texte-secondaire">
            {a.image ? <Image src={a.image} alt="" fill sizes="36px" className="object-cover" /> : <Icone nom="image_outlined" taille={16} />}
          </span>
          <span className="min-w-0 flex-1 truncate text-ewg-sm font-semibold text-primaire">{a.article}</span>
          {!a.modere && <span className="shrink-0 rounded-md bg-attention/12 px-1.5 py-0.75 text-ewg-xs font-bold text-attention">À modérer</span>}
        </div>
      )}
    </article>
  );
}
