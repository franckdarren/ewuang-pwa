"use client";

import { useState, type FormEvent } from "react";
import { Champ } from "@/components/ui/Champ";
import { ListeChargement, ListeErreur, PastilleStatut } from "@/components/ui/EtatsListe";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { apiEnvoyer } from "@/lib/apiFetch";
import { lireListe, lireObjet, lireTexte } from "@/lib/catalogue/types";
import { formatJour } from "@/lib/dates";
import { useApi } from "@/lib/useApi";

/**
 * Gérants de la boutique (`/boutiques/membres`). Seul le propriétaire invite
 * et retire — le serveur l'impose (403) ; l'écran n'affiche les gestes qu'à lui.
 */

interface Membre {
  id: string;
  nom: string;
  email: string;
  proprio: boolean;
  statut: string;
  invitationLe: string | null;
}

interface Equipe {
  membres: Membre[];
  suisProprio: boolean;
}

const STATUTS: Record<string, string> = { active: "Actif", pending: "Invitation envoyée", revoked: "Retiré", expired: "Expirée" };

function lireEquipe(v: unknown): Equipe {
  const o = lireObjet(v);
  return {
    membres: lireListe(o.membres)
      .map((m) => {
        const x = lireObjet(m);
        const id = lireTexte(x.id);
        if (!id) return null;
        const u = lireObjet(x.user);
        return {
          id,
          nom: lireTexte(u.owner_name) ?? lireTexte(u.name) ?? lireTexte(x.email) ?? "Membre",
          email: lireTexte(x.email) ?? lireTexte(u.email) ?? "",
          proprio: x.role_membre === "proprio",
          statut: lireTexte(x.statut) ?? "",
          invitationLe: lireTexte(x.invited_at),
        };
      })
      .filter((m): m is Membre => m !== null),
    suisProprio: lireObjet(o.current).is_proprio === true,
  };
}

export function MembresBoutique() {
  const r = useApi("/boutiques/membres", lireEquipe);
  const [email, setEmail] = useState("");
  const [enCours, setEnCours] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);
  const [aRetirer, setARetirer] = useState<string | null>(null);

  async function agir(libelle: string, appel: () => ReturnType<typeof apiEnvoyer>, succes: string) {
    setEnCours(libelle);
    setMessage(null);
    const res = await appel();
    setEnCours(null);
    setARetirer(null);
    setMessage(res.ok ? { ok: true, texte: succes } : { ok: false, texte: res.message });
    if (res.ok) r.recharger();
  }

  async function inviter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await agir("Envoi de l'invitation…", () => apiEnvoyer("/boutiques/membres/invite", "POST", { email: email.trim() }), `Invitation envoyée à ${email.trim()}.`);
    setEmail("");
  }

  if (r.etat === "chargement") return <ListeChargement />;
  if (r.etat === "erreur") return <ListeErreur message={r.message} onReessayer={r.recharger} />;
  const { membres, suisProprio } = r.donnees;

  return (
    <div className="space-y-4">
      {enCours && <OverlayChargement message={enCours} />}
      <h1 className="text-xl font-bold text-primaire">Membres de la boutique</h1>
      <p className="text-sm text-texte-secondaire">
        Les gérants accèdent à l&apos;espace boutique pour préparer les commandes, gérer les stocks et répondre aux
        clients. Seul le propriétaire invite ou retire un gérant.
      </p>
      {message && (
        <p role="status" className={`rounded-xl px-4 py-3 text-sm ${message.ok ? "bg-succes/10 text-succes" : "bg-erreur/10 text-erreur"}`}>
          {message.texte}
        </p>
      )}

      <ul className="divide-y divide-bordure overflow-hidden rounded-2xl bg-white ring-1 ring-bordure">
        {membres.map((m) => (
          <li key={m.id} className="space-y-2 px-4 py-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold">{m.nom}</p>
                <p className="truncate text-xs text-texte-secondaire">
                  {m.proprio ? "Propriétaire" : "Gérant"} · {m.email}
                  {m.statut === "pending" && m.invitationLe ? ` · invité le ${formatJour(m.invitationLe)}` : ""}
                </p>
              </div>
              {!m.proprio && <PastilleStatut libelle={STATUTS[m.statut] ?? m.statut} classes="bg-surface text-texte-secondaire" />}
            </div>
            {suisProprio && !m.proprio && (m.statut === "active" || m.statut === "pending") && (
              <div className="flex flex-wrap gap-3 text-sm">
                {m.statut === "pending" && (
                  <button
                    type="button"
                    onClick={() => agir("Renvoi…", () => apiEnvoyer(`/boutiques/membres/${m.id}/resend`, "POST"), "Invitation renvoyée.")}
                    className="font-semibold text-primaire"
                  >
                    Renvoyer l&apos;invitation
                  </button>
                )}
                {aRetirer === m.id ? (
                  <span className="flex items-center gap-2">
                    Retirer ce gérant ?
                    <button type="button" onClick={() => setARetirer(null)} className="font-semibold text-texte-secondaire">
                      Non
                    </button>
                    <button
                      type="button"
                      onClick={() => agir("Retrait…", () => apiEnvoyer(`/boutiques/membres/${m.id}`, "DELETE"), "Gérant retiré.")}
                      className="rounded-lg bg-erreur px-3 py-1 font-semibold text-white"
                    >
                      Oui
                    </button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setARetirer(m.id)} className="font-semibold text-erreur">
                    Retirer
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>

      {suisProprio && (
        <form onSubmit={inviter} className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-bordure">
          <h2 className="font-semibold text-primaire">Inviter un gérant</h2>
          <Champ libelle="Adresse e-mail" type="email" inputMode="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button type="submit" disabled={!/^\S+@\S+\.\S+$/.test(email.trim())} className="h-11 w-full rounded-xl bg-primaire font-semibold text-white disabled:bg-primaire/40">
            Envoyer l&apos;invitation
          </button>
        </form>
      )}
    </div>
  );
}
