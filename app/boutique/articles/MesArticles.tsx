"use client";

import Image from "next/image";
import { useState } from "react";
import { EntreeCarte } from "@/components/animations/EntreeCarte";
import { LienAvant } from "@/components/animations/Glissement";
import { Confirmation } from "@/components/ui/Confirmation";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import { ListeErreur, ListeVide } from "@/components/ui/EtatsListe";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { afficherToast } from "@/components/ui/Toast";
import { apiEnvoyer } from "@/lib/apiFetch";
import { imageArticle } from "@/lib/catalogue/images";
import { lireArticles, type Article } from "@/lib/catalogue/types";
import { estEnPromotion, formatFcfa, formatNombre } from "@/lib/format";
import { useApi } from "@/lib/useApi";
import { useAuthStore } from "@/stores/authStore";

/** Comme `_getTotalStock` d'ewg : seule une variante dit qu'un article est en rupture. */
const enRupture = (a: Article) => a.variations.length > 0 && a.variations.reduce((n, v) => n + v.stock, 0) === 0;

/**
 * `ShopPage` d'ewg (onglet « Boutique ») : trois compteurs (Articles, Promos,
 * Rupture), une ligne compacte par article (vignette 85 px, badge de remise,
 * voile « RUPTURE », nom, « Local », prix, nombre de variantes, menu
 * Modifier / Supprimer) et le bouton flottant « Nouveau ».
 */
export function MesArticles() {
  const boutiqueId = useAuthStore((s) => s.profil?.boutique_id ?? s.profil?.id ?? null);
  const r = useApi(boutiqueId ? `/articles/user/${encodeURIComponent(boutiqueId)}` : null, lireArticles);
  const [aSupprimer, setASupprimer] = useState<Article | null>(null);
  const [enCours, setEnCours] = useState(false);

  async function supprimer(a: Article) {
    setASupprimer(null);
    setEnCours(true);
    const res = await apiEnvoyer(`/articles/delete/${a.id}`, "DELETE", undefined, "L'article n'a pas pu être supprimé.");
    setEnCours(false);
    if (!res.ok) return afficherToast(res.message);
    // Un article déjà commandé est archivé plutôt que supprimé : le serveur le dit.
    const texte = (res.donnees as { message?: unknown } | null)?.message;
    afficherToast(typeof texte === "string" ? texte : "Article supprimé avec succès");
    r.recharger();
  }

  const articles = r.etat === "ok" ? r.donnees : [];
  const promos = articles.filter((a) => estEnPromotion(a)).length;
  const ruptures = articles.filter(enRupture).length;

  return (
    <>
      {enCours && <OverlayChargement message="Suppression de l'article..." />}

      {r.etat === "chargement" && <Squelette />}
      {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
      {r.etat === "ok" && articles.length === 0 && (
        <ListeVide titre="Votre boutique est vide" icone="inventory_2_outlined">
          Appuyez sur « Nouveau » pour ajouter votre premier article.
        </ListeVide>
      )}
      {r.etat === "ok" && articles.length > 0 && (
        <div className="fondu-phase">
          <div className="flex gap-2.5">
            <Compteur icone="inventory_2_rounded" valeur={articles.length} libelle="Articles" classes="text-primaire bg-primaire/10" />
            <Compteur icone="local_offer_rounded" valeur={promos} libelle="Promos" classes="text-secondaire-fonce bg-secondaire-fonce/10" />
            <Compteur icone="warning_amber_rounded" valeur={ruptures} libelle="Rupture" classes={ruptures > 0 ? "text-erreur bg-erreur/10" : "text-succes bg-succes/10"} />
          </div>
          <ul className="mt-3 space-y-2.5">
            {articles.map((a, i) => (
              <li key={a.id}>
                <EntreeCarte rang={i}>
                  <LigneArticle article={a} onSupprimer={() => setASupprimer(a)} />
                </EntreeCarte>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Réserve pour le bouton flottant au-dessus de la pilule d'onglets. */}
      <div aria-hidden className="h-18" />
      <LienAvant
        href="/boutique/articles/nouveau"
        className="fixed right-4 z-30 flex h-14 items-center gap-2 rounded-2xl bg-primaire pl-4 pr-5 text-ewg-base font-semibold text-white shadow-[0_6px_12px_rgb(24_51_86/0.3)] active:scale-[0.97]"
        style={{ bottom: "calc(env(safe-area-inset-bottom) + 7.5rem)" }}
      >
        <Icone nom="add_rounded" taille={22} />
        Nouveau
      </LienAvant>

      {aSupprimer && (
        <Confirmation
          titre="Supprimer l'article"
          texte={`Êtes-vous sûr de vouloir supprimer "${aSupprimer.nom}" ?`}
          action="Supprimer"
          onAnnuler={() => setASupprimer(null)}
          onConfirmer={() => void supprimer(aSupprimer)}
        />
      )}
    </>
  );
}

/** `_buildStatChip`. */
function Compteur({ icone, valeur, libelle, classes }: { icone: NomIcone; valeur: number; libelle: string; classes: string }) {
  const [couleur] = classes.split(" ");
  return (
    <div className="flex flex-1 flex-col items-center rounded-2xl bg-white py-3.5 shadow-[0_3px_10px_rgb(24_51_86/0.08)]">
      <span className={`rounded-full p-2 ${classes}`}>
        <Icone nom={icone} taille={18} />
      </span>
      <span className={`mt-1.5 text-ewg-xxl font-extrabold ${couleur}`}>{valeur}</span>
      <span className="truncate text-ewg-xs text-texte-secondaire/70">{libelle}</span>
    </div>
  );
}

/** `_buildCompactRow`. */
function LigneArticle({ article: a, onSupprimer }: { article: Article; onSupprimer: () => void }) {
  const [menu, setMenu] = useState(false);
  const image = imageArticle(a);
  const promo = estEnPromotion(a) && a.prix_promotion < a.prix;
  const rupture = enRupture(a);
  const nbVariantes = a.variations.length;

  return (
    <div className="flex min-h-22.5 overflow-visible rounded-2xl bg-white shadow-[0_3px_10px_rgb(24_51_86/0.05)]">
      <div className="relative w-21 shrink-0 overflow-hidden rounded-l-2xl bg-secondaire/6">
        {image ? (
          <Image src={image} alt="" fill sizes="85px" className="object-cover" />
        ) : (
          <span className="flex h-full items-center justify-center text-texte-secondaire">
            <Icone nom="image_outlined" taille={28} />
          </span>
        )}
        {promo && (
          <span className="absolute left-1.5 top-1.5 rounded-md bg-erreur px-1.5 py-0.5 text-ewg-xs font-bold text-white">-{a.pourcentage_reduction}%</span>
        )}
        {rupture && (
          <span className="absolute inset-0 flex items-center justify-center bg-primaire/60 text-ewg-xs font-bold tracking-[1px] text-white">RUPTURE</span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center py-2.5 pl-3 pr-1.5">
        <p className="flex items-center">
          <span className="min-w-0 flex-1 truncate text-ewg-lg font-bold text-primaire">{a.nom}</span>
          {a.made_in_gabon && (
            <span className="ml-1.5 flex shrink-0 items-center gap-0.5 rounded-lg bg-succes/10 px-1.25 py-0.5 text-ewg-xs font-semibold text-succes">
              <Icone nom="flag_rounded" taille={10} />
              Local
            </span>
          )}
        </p>
        <p className="mt-1 flex items-baseline gap-1.5">
          {promo ? (
            <>
              <span className="min-w-0 prix-barre truncate text-texte-secondaire/50">{formatNombre(a.prix)}</span>
              <span className="min-w-0 prix-carte truncate text-erreur">{formatFcfa(a.prix_promotion)}</span>
            </>
          ) : (
            <span className="min-w-0 prix-carte truncate text-primaire">{formatFcfa(a.prix)}</span>
          )}
          {nbVariantes > 0 && (
            <span className="ml-auto shrink-0 text-ewg-xs text-texte-secondaire">
              {nbVariantes} {nbVariantes > 1 ? "variantes" : "variante"}
            </span>
          )}
        </p>
      </div>

      <div className="relative flex items-center pr-1">
        <button
          type="button"
          onClick={() => setMenu(!menu)}
          aria-label={`Actions sur ${a.nom}`}
          aria-expanded={menu}
          className="flex h-11 w-11 items-center justify-center rounded-full text-texte-secondaire hover:bg-primaire/5"
        >
          <Icone nom="more_vert_rounded" taille={22} />
        </button>
        {menu && (
          <>
            {/* Voile transparent : un toucher à côté referme le menu. */}
            <button type="button" aria-label="Fermer le menu" className="fixed inset-0 z-40 cursor-default" onClick={() => setMenu(false)} />
            <div role="menu" className="fondu-phase absolute right-1 top-full z-50 mt-1 w-40 overflow-hidden rounded-xl bg-white py-1 shadow-[0_6px_20px_rgb(0_0_0/0.15)]">
              <LienAvant role="menuitem" href={`/boutique/articles/${a.id}`} className="flex min-h-12 items-center gap-2 px-4 text-ewg-base text-primaire hover:bg-surface">
                <Icone nom="edit_outlined" taille={18} className="text-secondaire-fonce" />
                Modifier
              </LienAvant>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenu(false);
                  onSupprimer();
                }}
                className="flex min-h-12 w-full items-center gap-2 px-4 text-left text-ewg-base text-erreur hover:bg-surface"
              >
                <Icone nom="delete_outline" taille={18} />
                Supprimer
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** `_buildLoadingSkeleton` : compteurs et lignes en reflet. */
function Squelette() {
  return (
    <div aria-busy="true" aria-label="Chargement">
      <div className="flex gap-2.5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="shimmer h-24 flex-1 rounded-2xl bg-white" />
        ))}
      </div>
      <div className="mt-3 space-y-2.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="shimmer h-22.5 rounded-2xl bg-white" />
        ))}
      </div>
    </div>
  );
}
