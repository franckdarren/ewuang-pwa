"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { EntreeCarte } from "@/components/animations/EntreeCarte";
import { Icone } from "@/components/ui/Icone";
import { ListeChargement, ListeErreur, ListeVide, PastilleStatut } from "@/components/ui/EtatsListe";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { afficherToast } from "@/components/ui/Toast";
import { apiEnvoyer } from "@/lib/apiFetch";
import { lireReclamationsBoutique, reclamationClose, type ReclamationBoutique } from "@/lib/boutique/types";
import { lireFil } from "@/lib/chat/types";
import { lireObjet } from "@/lib/catalogue/types";
import { formatJour } from "@/lib/dates";
import { classesStatut, iconeStatut } from "@/lib/statuts";
import { useApi } from "@/lib/useApi";

const MIN_VERSION = 5;
const MAX_VERSION = 2000;

/**
 * `ReclamationListPage` (boutique) d'ewg : une carte par litige (statut,
 * commande, description, client, date, « Votre version »), « Donner / Modifier
 * ma version » tant que le dossier est ouvert, et « Discuter avec
 * l'administration ». L'équipe Ewuang arbitre sur les deux témoignages.
 */
export function ReclamationsBoutique() {
  const router = useRouter();
  const r = useApi("/reclamations/boutique/list", lireReclamationsBoutique);
  const [enCours, setEnCours] = useState<string | null>(null);
  const [aRepondre, setARepondre] = useState<ReclamationBoutique | null>(null);

  async function transmettre(rec: ReclamationBoutique, texte: string) {
    setARepondre(null);
    setEnCours("Envoi de votre version...");
    const res = await apiEnvoyer(`/reclamations/${rec.id}/reponse-vendeur`, "PATCH", { reponse_vendeur: texte }, "Votre version n'a pas pu être envoyée.");
    setEnCours(null);
    afficherToast(res.ok ? "Votre version a été transmise à l'administration" : res.message);
    if (res.ok) r.recharger();
  }

  async function discuter(rec: ReclamationBoutique) {
    setEnCours("Ouverture de la discussion...");
    const res = await apiEnvoyer("/chat/contact-admin", "POST", { reclamation_id: rec.id }, "Impossible de joindre l'administration pour le moment.");
    const fil = res.ok ? lireFil(lireObjet(res.donnees).thread) : null;
    if (fil) return router.push(`/messages/${fil.id}`);
    setEnCours(null);
    afficherToast(res.ok ? "Impossible d'ouvrir la discussion." : res.message);
  }

  return (
    <>
      {enCours && <OverlayChargement message={enCours} />}
      {r.etat === "chargement" && <ListeChargement />}
      {r.etat === "erreur" && <ListeErreur message={r.message} onReessayer={r.recharger} />}
      {r.etat === "ok" && r.donnees.length === 0 && (
        <ListeVide titre="Aucune réclamation" icone="check_circle_outline">
          Les litiges ouverts par vos clients apparaîtront ici.
        </ListeVide>
      )}
      {r.etat === "ok" && r.donnees.length > 0 && (
        <ul className="fondu-phase space-y-2.5">
          {r.donnees.map((rec, i) => (
            <li key={rec.id}>
              <EntreeCarte rang={i}>
                <Carte rec={rec} onRepondre={() => setARepondre(rec)} onDiscuter={() => void discuter(rec)} />
              </EntreeCarte>
            </li>
          ))}
        </ul>
      )}
      {aRepondre && <DialogueVersion rec={aRepondre} onAnnuler={() => setARepondre(null)} onTransmettre={(t) => void transmettre(aRepondre, t)} />}
    </>
  );
}

/** `_buildReclamationCard`. */
function Carte({ rec, onRepondre, onDiscuter }: { rec: ReclamationBoutique; onRepondre: () => void; onDiscuter: () => void }) {
  const classes = classesStatut(rec.statut);
  return (
    <article className="rounded-[14px] bg-white p-4 shadow-[0_3px_10px_rgb(24_51_86/0.06)]">
      <header className="flex items-center gap-1.5">
        <span className={`rounded-[10px] p-2 ${classes}`}>
          <Icone nom="report_problem_rounded" taille={20} />
        </span>
        <span className="ml-1.5 min-w-0 flex-1 truncate text-ewg-lg font-bold text-primaire">Réclamation</span>
        <PastilleStatut libelle={rec.statut} classes={classes} icone={iconeStatut(rec.statut)} />
      </header>
      {rec.numeroCommande && <p className="mt-2 truncate text-ewg-sm text-texte-secondaire">Commande : {rec.numeroCommande}</p>}
      <p className="mt-2.5 line-clamp-2 text-ewg-md text-texte-secondaire">{rec.description}</p>
      <p className="mt-2 flex items-center justify-between gap-2 text-ewg-xs text-texte-secondaire">
        {rec.client && <span className="min-w-0 truncate">Par : {rec.client}</span>}
        <span className="shrink-0 text-texte-secondaire/80">{formatJour(rec.creeLe)}</span>
      </p>
      {rec.reponseVendeur && (
        <div className="mt-2.5 rounded-[10px] bg-secondaire/10 p-3">
          <p className="text-ewg-xs font-bold text-primaire">Votre version</p>
          <p className="mt-1 whitespace-pre-line text-ewg-md text-texte-secondaire">{rec.reponseVendeur}</p>
        </div>
      )}
      {rec.reponse && (
        <div className="mt-2.5 rounded-[10px] bg-primaire/5 p-3">
          <p className="text-ewg-xs font-bold text-primaire">Décision d&apos;Ewuang</p>
          <p className="mt-1 whitespace-pre-line text-ewg-md text-texte-secondaire">{rec.reponse}</p>
        </div>
      )}
      {!reclamationClose(rec.statut) && (
        <button type="button" onClick={onRepondre} className="mt-2.5 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-primaire/40 text-ewg-md font-bold text-primaire">
          <Icone nom="rate_review_outlined" taille={18} />
          {rec.reponseVendeur ? "Modifier ma version" : "Donner ma version"}
        </button>
      )}
      <button type="button" onClick={onDiscuter} className="mt-1 flex h-10 w-full items-center justify-center gap-2 rounded-xl text-ewg-md font-semibold text-secondaire-fonce hover:bg-secondaire/8">
        <Icone nom="forum_outlined" taille={18} />
        Discuter avec l&apos;administration
      </button>
    </article>
  );
}

/** `_ouvrirReponseVendeur` : « Votre version des faits », 5 à 2 000 caractères. */
function DialogueVersion({ rec, onAnnuler, onTransmettre }: { rec: ReclamationBoutique; onAnnuler: () => void; onTransmettre: (texte: string) => void }) {
  const [texte, setTexte] = useState(rec.reponseVendeur ?? "");
  const [erreur, setErreur] = useState<string | null>(null);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = texte.trim();
    if (!v) return setErreur("Votre version est requise");
    if (v.length < MIN_VERSION) return setErreur(`Au moins ${MIN_VERSION} caractères`);
    onTransmettre(v);
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="titre-version" className="fondu-phase fixed inset-0 z-60 flex items-center justify-center bg-black/54 px-6">
      <form onSubmit={handleSubmit} noValidate className="w-full max-w-md rounded-2xl bg-white p-6">
        <h2 id="titre-version" className="text-ewg-lg font-bold text-primaire">
          Votre version des faits
        </h2>
        <p className="mt-3 text-ewg-md text-texte-secondaire">Elle sera lue par l&apos;administration, qui tranchera ensuite sur les deux témoignages.</p>
        <label htmlFor="version" className="sr-only">
          Votre version des faits
        </label>
        <textarea
          id="version"
          autoFocus
          rows={5}
          maxLength={MAX_VERSION}
          value={texte}
          onChange={(e) => {
            setTexte(e.target.value);
            setErreur(null);
          }}
          placeholder="Expliquez ce qui s'est passé de votre côté…"
          className={`mt-3 w-full resize-none rounded-xl border bg-[#f9fafb] p-3 text-base text-primaire focus:border-secondaire focus:outline-none ${erreur ? "border-erreur" : "border-gray-300"}`}
        />
        <p className="flex justify-between text-ewg-xs">
          <span role="alert" className="text-erreur">
            {erreur}
          </span>
          <span className="text-texte-secondaire">
            {texte.length}/{MAX_VERSION}
          </span>
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onAnnuler} className="rounded-full px-4 py-2.5 text-ewg-base font-semibold text-primaire hover:bg-primaire/5">
            Annuler
          </button>
          <button type="submit" className="rounded-full bg-primaire px-5 py-2.5 text-ewg-base font-semibold text-white">
            Transmettre
          </button>
        </div>
      </form>
    </div>
  );
}
