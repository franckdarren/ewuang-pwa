"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { imageArticle } from "@/components/catalogue/CarteArticle";
import { ListeChargement, ListeErreur, ListeVide } from "@/components/ui/EtatsListe";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { apiEnvoyer } from "@/lib/apiFetch";
import { lireArticles } from "@/lib/catalogue/types";
import { formatFcfa, prixEffectif } from "@/lib/format";
import { useApi } from "@/lib/useApi";
import { useAuthStore } from "@/stores/authStore";

export function MesArticles() {
  const boutiqueId = useAuthStore((s) => s.profil?.boutique_id ?? s.profil?.id ?? null);
  const r = useApi(boutiqueId ? `/articles/user/${encodeURIComponent(boutiqueId)}` : null, lireArticles);
  const [aConfirmer, setAConfirmer] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);

  async function retirer(id: string) {
    setEnCours(true);
    setMessage(null);
    const res = await apiEnvoyer(`/articles/delete/${id}`, "DELETE", undefined, "L'article n'a pas pu être retiré.");
    setEnCours(false);
    setAConfirmer(null);
    if (!res.ok) return setMessage({ ok: false, texte: res.message });
    // Un article déjà commandé est archivé plutôt que supprimé : le serveur le dit.
    const texte = (res.donnees as { message?: unknown } | null)?.message;
    setMessage({ ok: true, texte: typeof texte === "string" ? texte : "Article retiré de la vente." });
    r.recharger();
  }

  return (
    <div className="space-y-3">
      {enCours && <OverlayChargement message="Retrait de l'article…" />}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-primaire">Mes articles</h1>
        <Link href="/boutique/articles/nouveau" className="rounded-xl bg-primaire px-4 py-2.5 text-sm font-semibold text-white">
          + Nouvel article
        </Link>
      </div>
      {message && (
        <p role="status" className={`rounded-xl px-4 py-3 text-sm ${message.ok ? "bg-succes/10 text-succes" : "bg-erreur/10 text-erreur"}`}>
          {message.texte}
        </p>
      )}
      {r.etat === "chargement" && <ListeChargement />}
      {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
      {r.etat === "ok" && r.donnees.length === 0 && <ListeVide titre="Aucun article en vente">Ajoutez votre premier article.</ListeVide>}
      {r.etat === "ok" && (
        <ul className="space-y-2">
          {r.donnees.map((a) => {
            const image = imageArticle(a);
            return (
              <li key={a.id} className="rounded-2xl bg-white p-3 ring-1 ring-bordure">
                <div className="flex items-center gap-3">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface">
                    {image && <Image src={image} alt="" fill sizes="56px" className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{a.nom}</p>
                    <p className="text-sm text-texte-secondaire">
                      {formatFcfa(prixEffectif(a))} · {a.stock} en stock
                    </p>
                  </div>
                  <Link href={`/boutique/articles/${a.id}`} className="rounded-lg px-3 py-2 text-sm font-semibold text-primaire ring-1 ring-bordure">
                    Modifier
                  </Link>
                </div>
                {aConfirmer === a.id ? (
                  <div className="mt-2 flex items-center gap-2 rounded-lg bg-erreur/5 p-2 text-sm">
                    <span className="flex-1">Retirer cet article de la vente ?</span>
                    <button type="button" onClick={() => setAConfirmer(null)} className="px-2 py-1.5 font-semibold text-texte-secondaire">
                      Non
                    </button>
                    <button type="button" onClick={() => retirer(a.id)} className="rounded-lg bg-erreur px-3 py-1.5 font-semibold text-white">
                      Retirer
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setAConfirmer(a.id)} className="mt-2 text-xs font-semibold text-erreur">
                    Retirer de la vente
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
