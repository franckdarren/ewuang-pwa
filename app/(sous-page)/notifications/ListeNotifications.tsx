"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EntreeCarte } from "@/components/animations/EntreeCarte";
import { EnTeteTache } from "@/components/coquille/EnTeteTache";
import { ActivationNotifications } from "@/components/push/ActivationNotifications";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import { ListeChargement, ListeErreur, ListeVide } from "@/components/ui/EtatsListe";
import { apiEnvoyer } from "@/lib/apiFetch";
import { cleJour, formatHeure, intituleJour } from "@/lib/dates";
import { destinationNotification, lirePageNotifications, type Notification } from "@/lib/notifications/types";
import { classesStatut, normaliser } from "@/lib/statuts";
import { useApi } from "@/lib/useApi";
import { useAuthStore } from "@/stores/authStore";

type Onglet = "toutes" | "non-lues";

/** `_getIconForType` / `_getColorForType` d'ewg. */
const TYPES: Record<string, { icone: NomIcone; classes: string }> = {
  commande: { icone: "shopping_bag_rounded", classes: "text-succes bg-succes/12" },
  message: { icone: "chat_bubble_rounded", classes: "text-secondaire-fonce bg-secondaire-fonce/12" },
  livraison: { icone: "local_shipping_rounded", classes: "text-attention bg-attention/12" },
  reclamation: { icone: "report_problem_rounded", classes: "text-erreur bg-erreur/12" },
  stock: { icone: "inventory_2_rounded", classes: "text-[#6a1b9a] bg-[#6a1b9a]/12" },
};
const TYPE_DEFAUT = { icone: "notifications_rounded" as NomIcone, classes: "text-primaire bg-primaire/12" };

/**
 * `statutDepuisTexte` d'ewg : l'issue annoncée par le texte (une commande
 * annulée et une livrée sont toutes deux de type « Commande »). Testée dans le
 * même ordre, les issues défavorables d'abord.
 */
function statutDepuisTexte(texte: string): string | null {
  const t = normaliser(texte);
  if (t.includes("annul")) return "Annulée";
  if (t.includes("rejet") || t.includes("refus") || t.includes("echou")) return "Rejetée";
  if (t.includes("report")) return "Reportée";
  if (t.includes("livree")) return "Livrée";
  if (t.includes("recupere")) return "Colis récupéré";
  if (t.includes("rembours") && (t.includes("valide") || t.includes("effectue"))) return "Remboursée";
  if (t.includes("resolu")) return "Résolue";
  if (t.includes("en cours") || t.includes("en traitement")) return "En cours";
  if (t.includes("en attente")) return "En attente";
  if (t.includes("en preparation")) return "En préparation";
  if (t.includes("prete pour livraison")) return "Prête pour livraison";
  return null;
}

function apparence(n: Notification): { icone: NomIcone; classes: string } {
  const type = TYPES[normaliser(n.type)] ?? TYPE_DEFAUT;
  const statut = statutDepuisTexte(`${n.titre} ${n.message}`);
  // La couleur suit l'issue annoncée ; le pictogramme reste celui du type.
  // Classes de statut telles quelles : une classe fabriquée à l'exécution
  // échapperait à l'analyse de Tailwind et ne serait jamais générée.
  return statut ? { icone: type.icone, classes: classesStatut(statut) } : type;
}

/**
 * `NotificationPage` d'ewg : barre dégradée « Notifications » avec le compte
 * des non-lues et « Tout lire », onglets Toutes / Non lues, cartes groupées par
 * jour (pastille d'icône teintée, titre, heure, message sur deux lignes,
 * mention « Non lue »).
 */
export function ListeNotifications() {
  const router = useRouter();
  const role = useAuthStore((s) => s.profil?.role);
  const [page, setPage] = useState(1);
  const [onglet, setOnglet] = useState<Onglet>("toutes");
  const r = useApi(`/notifications/list?page=${page}&limit=30`, lirePageNotifications);
  // Lues localement : pas besoin de recharger la liste pour éteindre une pastille.
  const [luesIci, setLuesIci] = useState<ReadonlySet<string>>(new Set());
  const [toutLu, setToutLu] = useState(false);
  const [maintenant] = useState(() => Date.now());

  function estLue(n: Notification) {
    return toutLu || n.lue || luesIci.has(n.id);
  }

  function marquerLue(n: Notification) {
    if (estLue(n)) return;
    setLuesIci((s) => new Set(s).add(n.id));
    // Sans attendre : la navigation ne doit pas dépendre du réseau.
    void apiEnvoyer(`/notifications/mark-read/${n.id}`, "PATCH");
  }

  function ouvrir(n: Notification) {
    marquerLue(n);
    router.push(destinationNotification(n, role === "Boutique" ? "Boutique" : "Client"));
  }

  async function toutMarquerLu() {
    setToutLu(true);
    const res = await apiEnvoyer("/notifications/mark-all-read", "PATCH");
    if (!res.ok) setToutLu(false);
  }

  const toutes = r.etat === "ok" ? r.donnees.notifications : [];
  const nonLues = toutes.filter((n) => !estLue(n)).length;
  const affichees = onglet === "toutes" ? toutes : toutes.filter((n) => !estLue(n));
  const retour = role === "Boutique" ? "/boutique" : "/profil";

  return (
    <>
      <EnTeteTache
        titre="Notifications"
        retour={retour}
        sousTitre={r.etat !== "ok" ? undefined : nonLues > 0 ? `${nonLues} non lue${nonLues > 1 ? "s" : ""}` : "Tout est à jour"}
        actions={
          nonLues > 0 && (
            <button
              type="button"
              onClick={toutMarquerLu}
              className="mr-3 flex items-center gap-1.25 rounded-[10px] border border-white/40 bg-white/20 px-3 py-1.75 text-ewg-sm font-bold text-white"
            >
              <Icone nom="done_all_rounded" taille={15} />
              Tout lire
            </button>
          )
        }
      />

      <div role="tablist" aria-label="Filtrer les notifications" className="sticky z-30 flex bg-white" style={{ top: "calc(env(safe-area-inset-top) + 3.5rem)" }}>
        {(["toutes", "non-lues"] as const).map((o) => {
          const actif = onglet === o;
          return (
            <button
              key={o}
              type="button"
              role="tab"
              aria-selected={actif}
              onClick={() => setOnglet(o)}
              className={`flex h-12 flex-1 items-center justify-center ${actif ? "text-ewg-base font-bold text-primaire" : "text-ewg-base font-medium text-texte-secondaire"}`}
            >
              <span className={`border-b-[2.5px] py-2.5 ${actif ? "border-primaire" : "border-transparent"}`}>{o === "toutes" ? "Toutes" : "Non lues"}</span>
            </button>
          );
        })}
      </div>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-6 pt-3">
        <ActivationNotifications />
        {r.etat === "chargement" && <ListeChargement lignes={5} />}
        {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
        {r.etat === "ok" && affichees.length === 0 && (
          <ListeVide titre="Aucune notification">Vous recevrez ici vos alertes et mises à jour.</ListeVide>
        )}
        {r.etat === "ok" && affichees.length > 0 && (
          <ul className="fondu-phase">
            {affichees.map((n, i) => {
              const nouveauJour = i === 0 || cleJour(affichees[i - 1].creeLe) !== cleJour(n.creeLe);
              return (
                <li key={n.id}>
                  {nouveauJour && (
                    <p className="pb-1.5 pt-2 text-ewg-sm font-bold tracking-[0.4px] text-primaire/45">{intituleJour(n.creeLe, maintenant)}</p>
                  )}
                  <EntreeCarte rang={i} className="mb-2.5">
                    <CarteNotification notification={n} lue={estLue(n)} onOuvrir={() => ouvrir(n)} onMarquerLue={() => marquerLue(n)} />
                  </EntreeCarte>
                </li>
              );
            })}
          </ul>
        )}
        {r.etat === "ok" && r.donnees.totalPages > 1 && (
          <nav aria-label="Pagination" className="flex items-center justify-between pt-4">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="min-h-11 rounded-[14px] border border-primaire/15 bg-white px-4 text-ewg-base font-semibold text-primaire disabled:opacity-40"
            >
              Plus récentes
            </button>
            <span className="text-ewg-md text-texte-secondaire">
              {page} / {r.donnees.totalPages}
            </span>
            <button
              type="button"
              disabled={page >= r.donnees.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="min-h-11 rounded-[14px] border border-primaire/15 bg-white px-4 text-ewg-base font-semibold text-primaire disabled:opacity-40"
            >
              Plus anciennes
            </button>
          </nav>
        )}
      </main>
    </>
  );
}

type PropsCarte = { notification: Notification; lue: boolean; onOuvrir: () => void; onMarquerLue: () => void };

/** `_buildNotificationCard`. Le glissement « Marquer lu » d'ewg devient un bouton : un geste caché ne se devine pas sur le web. */
function CarteNotification({ notification: n, lue, onOuvrir, onMarquerLue }: PropsCarte) {
  const { icone, classes } = apparence(n);
  return (
    <div
      className={`relative rounded-2xl shadow-[0_2px_8px_rgb(24_51_86/0.05)] ${
        lue ? "border border-primaire/7 bg-white" : "border-[1.5px] border-secondaire/25 bg-[#fafbfc]"
      }`}
    >
      <button type="button" onClick={onOuvrir} className="flex w-full items-start gap-3 rounded-2xl p-3.5 text-left active:bg-primaire/3">
        <span className={`shrink-0 rounded-xl p-2.5 ${classes}`}>
          <Icone nom={icone} taille={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-start gap-1.5">
            <span className={`line-clamp-2 min-w-0 flex-1 text-ewg-lg text-primaire ${lue ? "font-semibold" : "font-bold"}`}>{n.titre}</span>
            <span className="shrink-0 pt-0.5 text-ewg-xs text-primaire/40">{formatHeure(n.creeLe)}</span>
          </span>
          <span className="mt-1 line-clamp-2 text-ewg-md leading-[1.4] text-primaire/65">{n.message}</span>
          {!lue && <span className="h-7.5 block" aria-hidden />}
        </span>
      </button>
      {!lue && (
        <button
          type="button"
          onClick={onMarquerLue}
          className="absolute bottom-2 left-[4.25rem] flex min-h-8 items-center gap-1.5 rounded-lg px-1 text-ewg-xs text-secondaire-fonce"
        >
          <span className="h-1.75 w-1.75 rounded-full bg-secondaire-fonce" aria-hidden />
          Non lue — marquer comme lue
        </button>
      )}
    </div>
  );
}
