"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActivationNotifications } from "@/components/push/ActivationNotifications";
import { ListeChargement, ListeErreur, ListeVide } from "@/components/ui/EtatsListe";
import { apiEnvoyer } from "@/lib/apiFetch";
import { formatJourHeure } from "@/lib/dates";
import { destinationNotification, lirePageNotifications, type Notification } from "@/lib/notifications/types";
import { useApi } from "@/lib/useApi";
import { useAuthStore } from "@/stores/authStore";

export function ListeNotifications() {
  const router = useRouter();
  const role = useAuthStore((s) => s.profil?.role);
  const [page, setPage] = useState(1);
  const r = useApi(`/notifications/list?page=${page}&limit=30`, lirePageNotifications);
  // Lues localement : pas besoin de recharger la liste pour éteindre une pastille.
  const [luesIci, setLuesIci] = useState<ReadonlySet<string>>(new Set());
  const [toutLu, setToutLu] = useState(false);

  function estLue(n: Notification) {
    return toutLu || n.lue || luesIci.has(n.id);
  }

  function ouvrir(n: Notification) {
    if (!estLue(n)) {
      setLuesIci((s) => new Set(s).add(n.id));
      // Sans attendre : la navigation ne doit pas dépendre du réseau.
      void apiEnvoyer(`/notifications/mark-read/${n.id}`, "PATCH");
    }
    router.push(destinationNotification(n, role === "Boutique" ? "Boutique" : "Client"));
  }

  async function toutMarquerLu() {
    setToutLu(true);
    const res = await apiEnvoyer("/notifications/mark-all-read", "PATCH");
    if (!res.ok) setToutLu(false);
  }

  const nonLues = r.etat === "ok" ? r.donnees.notifications.filter((n) => !estLue(n)).length : 0;

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-3 px-4 py-4">
      <ActivationNotifications />
      {nonLues > 0 && (
        <div className="flex justify-end">
          <button type="button" onClick={toutMarquerLu} className="text-sm font-semibold text-primaire hover:underline">
            Tout marquer comme lu
          </button>
        </div>
      )}
      {r.etat === "chargement" && <ListeChargement lignes={5} />}
      {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
      {r.etat === "ok" && r.donnees.notifications.length === 0 && <ListeVide titre="Aucune notification" />}
      {r.etat === "ok" && r.donnees.notifications.length > 0 && (
        <ul className="divide-y divide-bordure overflow-hidden rounded-2xl bg-white ring-1 ring-bordure">
          {r.donnees.notifications.map((n) => {
            const lue = estLue(n);
            return (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => ouvrir(n)}
                  className={`flex w-full gap-3 px-4 py-3.5 text-left hover:bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primaire ${
                    lue ? "" : "bg-secondaire/10"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${lue ? "bg-transparent" : "bg-primaire"}`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm ${lue ? "font-medium" : "font-semibold"}`}>
                      {n.titre}
                      {!lue && <span className="sr-only"> (non lue)</span>}
                    </span>
                    <span className="mt-0.5 block text-sm text-texte-secondaire">{n.message}</span>
                    <span className="mt-1 block text-xs text-texte-secondaire">{formatJourHeure(n.creeLe)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {r.etat === "ok" && r.donnees.totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-xl px-4 py-2.5 font-semibold text-primaire ring-1 ring-bordure disabled:opacity-40"
          >
            ← Récentes
          </button>
          <span className="text-sm text-texte-secondaire">
            {page} / {r.donnees.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= r.donnees.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-xl px-4 py-2.5 font-semibold text-primaire ring-1 ring-bordure disabled:opacity-40"
          >
            Plus anciennes →
          </button>
        </nav>
      )}
    </main>
  );
}
