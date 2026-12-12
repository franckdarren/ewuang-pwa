"use client";

import { ListeChargement, ListeErreur, ListeVide } from "@/components/ui/EtatsListe";
import { lireListe, lireNombre, lireObjet, lireTexte } from "@/lib/catalogue/types";
import { formatJour } from "@/lib/dates";
import { useApi } from "@/lib/useApi";
import { useAuthStore } from "@/stores/authStore";

/**
 * Avis laissés sur les articles de la boutique — en lecture seule : la
 * modération est réservée à l'administration (`avis.write`).
 */

interface Avis {
  id: string;
  note: number;
  commentaire: string | null;
  client: string;
  article: string;
  creeLe: string;
}

interface DonneesAvis {
  moyenne: number;
  total: number;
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
    repartition: { 5: lireNombre(r["5"]), 4: lireNombre(r["4"]), 3: lireNombre(r["3"]), 2: lireNombre(r["2"]), 1: lireNombre(r["1"]) },
    avis: lireListe(o.reviews)
      .map((x) => {
        const a = lireObjet(x);
        const id = lireTexte(a.id);
        if (!id) return null;
        return {
          id,
          note: lireNombre(a.note),
          commentaire: lireTexte(a.commentaire),
          client: lireTexte(lireObjet(a.user).name) ?? "Client",
          article: lireTexte(lireObjet(a.article).nom) ?? "",
          creeLe: lireTexte(a.created_at) ?? "",
        };
      })
      .filter((a): a is Avis => a !== null),
  };
}

function Etoiles({ note }: { note: number }) {
  return (
    <span aria-label={`${note} sur 5`} className="tracking-wider text-[#e6a817]">
      {"★".repeat(Math.round(note))}
      <span className="text-bordure">{"★".repeat(5 - Math.round(note))}</span>
    </span>
  );
}

export function AvisBoutique() {
  const boutiqueId = useAuthStore((s) => s.profil?.boutique_id ?? s.profil?.id ?? null);
  const r = useApi(boutiqueId ? `/reviews/boutique/${encodeURIComponent(boutiqueId)}?limit=50` : null, lireAvis);
  if (r.etat === "chargement") return <ListeChargement />;
  if (r.etat === "erreur") return <ListeErreur message={r.message} onReessayer={r.recharger} />;
  const d = r.donnees;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-primaire">Avis clients</h1>
      {d.total === 0 ? (
        <ListeVide titre="Aucun avis pour le moment">Les clients peuvent noter un article une fois leur commande livrée.</ListeVide>
      ) : (
        <>
          <section className="flex items-center gap-5 rounded-2xl bg-white p-4 ring-1 ring-bordure">
            <div className="text-center">
              <p className="text-4xl font-bold text-primaire tabular-nums">{d.moyenne.toFixed(1)}</p>
              <Etoiles note={d.moyenne} />
              <p className="text-xs text-texte-secondaire">{d.total} avis</p>
            </div>
            <ul className="flex-1 space-y-1">
              {([5, 4, 3, 2, 1] as const).map((n) => (
                <li key={n} className="flex items-center gap-2 text-xs">
                  <span className="w-3 tabular-nums">{n}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface">
                    <span className="block h-full bg-[#e6a817]" style={{ width: `${d.total ? (d.repartition[n] / d.total) * 100 : 0}%` }} />
                  </span>
                  <span className="w-6 text-right tabular-nums text-texte-secondaire">{d.repartition[n]}</span>
                </li>
              ))}
            </ul>
          </section>
          <ul className="space-y-2">
            {d.avis.map((a) => (
              <li key={a.id} className="rounded-2xl bg-white p-4 ring-1 ring-bordure">
                <div className="flex items-center justify-between gap-2">
                  <Etoiles note={a.note} />
                  <span className="text-xs text-texte-secondaire">{formatJour(a.creeLe)}</span>
                </div>
                <p className="mt-1 text-sm font-medium">{a.article}</p>
                {a.commentaire && <p className="mt-1 whitespace-pre-line text-sm">{a.commentaire}</p>}
                <p className="mt-1 text-xs text-texte-secondaire">{a.client}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
