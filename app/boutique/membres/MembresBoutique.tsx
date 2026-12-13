"use client";

import { useState, type FormEvent } from "react";
import { Confirmation } from "@/components/ui/Confirmation";
import { FeuilleBas } from "@/components/ui/FeuilleBas";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import { ListeChargement, ListeErreur, PastilleStatut } from "@/components/ui/EtatsListe";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { afficherToast } from "@/components/ui/Toast";
import { apiEnvoyer } from "@/lib/apiFetch";
import { lireListe, lireObjet, lireTexte } from "@/lib/catalogue/types";
import { formatJour } from "@/lib/dates";
import { useApi } from "@/lib/useApi";

/**
 * `MesGerantsScreen` d'ewg (`/boutiques/membres`) : bandeau (rôle, places
 * utilisées), sections Propriétaire / Gérants actifs / Invitations en
 * attente, actions renvoyer et révoquer, bouton flottant « Inviter un
 * gérant ». Seul le propriétaire invite et retire — le serveur l'impose (403).
 */

/** `kMaxGerantsParBoutique` : invitations en attente comprises. */
const MAX_GERANTS = 5;
const EMAIL = /^[\w.!#$%&'*+/=?^`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

interface Membre {
  id: string;
  nom: string;
  email: string;
  proprio: boolean;
  statut: string;
  inviteLe: string | null;
  rejointLe: string | null;
  expireLe: string | null;
}

function lireEquipe(v: unknown) {
  const o = lireObjet(v);
  return {
    membres: lireListe(o.membres)
      .map((m): Membre | null => {
        const x = lireObjet(m);
        const id = lireTexte(x.id);
        if (!id) return null;
        const u = lireObjet(x.user);
        const email = lireTexte(x.email) ?? lireTexte(u.email) ?? "";
        return {
          id,
          nom: lireTexte(u.owner_name)?.trim() || lireTexte(u.name) || email || "Membre",
          email,
          proprio: x.role_membre === "proprio",
          statut: lireTexte(x.statut) ?? "",
          inviteLe: lireTexte(x.invited_at),
          rejointLe: lireTexte(x.joined_at),
          expireLe: lireTexte(x.expires_at),
        };
      })
      .filter((m): m is Membre => m !== null),
    suisProprio: lireObjet(o.current).is_proprio === true,
  };
}

type Invitation = { email: string; lien: string; emailEnvoye: boolean; erreurEmail: string | null; expireLe: string | null };

function lireInvitation(v: unknown, email: string): Invitation {
  const o = lireObjet(v);
  return {
    email: lireTexte(lireObjet(o.membre).email) ?? email,
    lien: lireTexte(o.invite_url) ?? "",
    emailEnvoye: o.email_sent === true,
    erreurEmail: lireTexte(o.email_error),
    expireLe: lireTexte(lireObjet(o.membre).expires_at),
  };
}

export function MembresBoutique() {
  const r = useApi("/boutiques/membres", lireEquipe);
  const [maintenant] = useState(() => Date.now());
  const [enCours, setEnCours] = useState(false);
  const [feuille, setFeuille] = useState(false);
  const [aRevoquer, setARevoquer] = useState<Membre | null>(null);
  const [invitation, setInvitation] = useState<Invitation | null>(null);

  const expiree = (m: Membre) => m.statut === "pending" && m.expireLe !== null && new Date(m.expireLe).getTime() < maintenant;

  async function inviter(email: string) {
    setFeuille(false);
    setEnCours(true);
    const res = await apiEnvoyer("/boutiques/membres/invite", "POST", { email }, "L'invitation n'a pas pu être envoyée.");
    setEnCours(false);
    if (!res.ok) return afficherToast(res.message);
    setInvitation(lireInvitation(res.donnees, email));
    r.recharger();
  }

  async function renvoyer(m: Membre) {
    setEnCours(true);
    const res = await apiEnvoyer(`/boutiques/membres/${m.id}/resend`, "POST", undefined, "L'invitation n'a pas pu être renvoyée.");
    setEnCours(false);
    if (!res.ok) return afficherToast(res.message);
    setInvitation(lireInvitation(res.donnees, m.email));
    r.recharger();
  }

  async function revoquer(m: Membre) {
    setARevoquer(null);
    setEnCours(true);
    const res = await apiEnvoyer(`/boutiques/membres/${m.id}`, "DELETE", undefined, "Le membre n'a pas pu être révoqué.");
    setEnCours(false);
    afficherToast(res.ok ? "Membre révoqué" : res.message);
    if (res.ok) r.recharger();
  }

  if (r.etat === "chargement") return <ListeChargement />;
  if (r.etat === "erreur") return <ListeErreur message={r.message} onReessayer={r.recharger} />;
  const { membres, suisProprio } = r.donnees;

  const proprio = membres.filter((m) => m.proprio);
  const actifs = membres.filter((m) => !m.proprio && m.statut === "active");
  const enAttente = membres.filter((m) => !m.proprio && m.statut === "pending");
  const places = actifs.length + enAttente.length;
  const quotaAtteint = places >= MAX_GERANTS;

  const sousTitre = !suisProprio
    ? "Vous partagez l'accès à cette boutique."
    : enAttente.length > 0
      ? `${places}/${MAX_GERANTS} places utilisées, dont ${enAttente.length} invitation${enAttente.length > 1 ? "s" : ""} en attente.`
      : `${places}/${MAX_GERANTS} places utilisées.`;

  const carte = (m: Membre) => (
    <CarteMembre
      key={m.id}
      membre={m}
      expiree={expiree(m)}
      maintenant={maintenant}
      suisProprio={suisProprio}
      onRenvoyer={() => void renvoyer(m)}
      onRevoquer={() => setARevoquer(m)}
    />
  );

  return (
    <div className="fondu-phase pb-20">
      {enCours && <OverlayChargement message="Traitement en cours..." />}

      <section className="flex items-center gap-3.5 rounded-[18px] bg-linear-to-br from-primaire to-primaire/85 p-4.5 text-white">
        <span className="rounded-[14px] bg-white/18 p-3">
          <Icone nom="groups_rounded" taille={26} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-ewg-lg font-bold">{suisProprio ? "Vous êtes propriétaire" : "Vous êtes gérant·e"}</p>
          <p className="mt-1 text-ewg-md leading-[1.35] text-white/85">{sousTitre}</p>
        </div>
      </section>

      {proprio.length > 0 && (
        <>
          <TitreSection>Propriétaire</TitreSection>
          {proprio.map(carte)}
        </>
      )}

      <TitreSection>{`Gérants actifs (${actifs.length})`}</TitreSection>
      {actifs.length === 0 ? (
        <p className="flex items-center gap-3.5 rounded-[14px] border border-bordure bg-white p-4.5 text-ewg-md leading-[1.4] text-primaire/70">
          <Icone nom="group_outlined" taille={22} className="shrink-0 text-primaire/50" />
          {suisProprio ? "Aucun gérant pour le moment. Touchez « Inviter un gérant » pour ajouter quelqu'un." : "Aucun gérant actif."}
        </p>
      ) : (
        actifs.map(carte)
      )}

      {enAttente.length > 0 && (
        <>
          <TitreSection>Invitations en attente</TitreSection>
          {enAttente.map(carte)}
        </>
      )}

      {suisProprio && (
        <button
          type="button"
          onClick={() =>
            quotaAtteint
              ? afficherToast(`Capacité atteinte : ${MAX_GERANTS} gérants maximum, invitations en attente comprises. Révoquez un membre pour libérer une place.`)
              : setFeuille(true)
          }
          className={`fixed right-4 z-30 flex h-14 items-center gap-3 rounded-2xl pl-4 pr-5 text-ewg-base font-bold text-white shadow-[0_3px_8px_rgb(0_0_0/0.2)] active:scale-[0.97] ${
            quotaAtteint ? "bg-texte-secondaire" : "bg-primaire"
          }`}
          style={{ bottom: "calc(env(safe-area-inset-bottom) + 16px)" }}
        >
          <Icone nom={quotaAtteint ? "block_rounded" : "person_add_alt_1_rounded"} taille={24} />
          {quotaAtteint ? "Capacité atteinte" : "Inviter un gérant"}
        </button>
      )}

      <FeuilleBas ouverte={feuille} onFermer={() => setFeuille(false)} titre="Inviter un gérant">
        {feuille && <FormulaireInvitation onEnvoyer={(e) => void inviter(e)} />}
      </FeuilleBas>

      {aRevoquer && (
        <Confirmation
          titre={aRevoquer.statut === "pending" ? "Annuler l'invitation ?" : "Révoquer l'accès ?"}
          texte={aRevoquer.statut === "pending" ? `L'invitation envoyée à ${aRevoquer.email} ne sera plus valide.` : `${aRevoquer.nom} ne pourra plus accéder à votre boutique.`}
          action={aRevoquer.statut === "pending" ? "Annuler l'invitation" : "Révoquer"}
          onAnnuler={() => setARevoquer(null)}
          onConfirmer={() => void revoquer(aRevoquer)}
        />
      )}

      {invitation && <DialogueInvitation invitation={invitation} onFermer={() => setInvitation(null)} />}
    </div>
  );
}

function TitreSection({ children }: { children: string }) {
  return <h2 className="mb-2 mt-5 pl-1 text-ewg-md font-bold tracking-[0.4px] text-primaire/65">{children}</h2>;
}

type PropsCarte = {
  membre: Membre;
  expiree: boolean;
  maintenant: number;
  suisProprio: boolean;
  onRenvoyer: () => void;
  onRevoquer: () => void;
};

/** `_MembreCard`. */
function CarteMembre({ membre: m, expiree, maintenant, suisProprio, onRenvoyer, onRevoquer }: PropsCarte) {
  const actif = m.statut === "active";
  const enAttente = m.statut === "pending";
  const [libelle, classes]: [string, string] = expiree
    ? ["Invitation expirée", "text-erreur bg-erreur/12"]
    : actif
      ? ["Actif", "text-succes bg-succes/12"]
      : enAttente
        ? ["En attente", "text-attention bg-attention/12"]
        : ["Inactif", "text-texte-secondaire bg-surface"];

  let date = "";
  if (expiree && m.expireLe) date = `Expirée le ${formatJour(m.expireLe)}`;
  else if (actif) date = `Depuis ${formatJour(m.rejointLe ?? m.inviteLe)}`;
  else if (enAttente && m.inviteLe) {
    const bientot = m.expireLe !== null && new Date(m.expireLe).getTime() - maintenant <= 3 * 24 * 3600 * 1000;
    date = `Invité le ${formatJour(m.inviteLe)}${bientot ? " · expire bientôt" : ""}`;
  }
  const icone: NomIcone = m.proprio ? "workspace_premium_rounded" : "person_outline_rounded";

  return (
    <div className={`mb-2.5 flex items-center gap-3 rounded-[14px] border bg-white p-3.5 ${expiree ? "border-erreur/35" : "border-bordure"}`}>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${m.proprio ? "bg-primaire text-white" : "bg-secondaire/18 text-secondaire"}`}>
        <Icone nom={icone} taille={20} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-ewg-lg font-bold text-primaire">{m.nom}</p>
        <p className="mt-0.5 truncate text-ewg-sm text-primaire/60">{m.email}</p>
        <p className="mt-1.5 flex min-w-0 items-center gap-2">
          <PastilleStatut libelle={libelle} classes={classes} />
          {date && <span className="min-w-0 truncate text-ewg-xs text-primaire/50">{date}</span>}
        </p>
      </div>
      {suisProprio && enAttente && (
        <button type="button" onClick={onRenvoyer} aria-label={expiree ? "Générer un nouveau lien" : "Renvoyer l'invitation"} className="flex h-11 w-11 items-center justify-center rounded-full text-secondaire hover:bg-secondaire/10">
          <Icone nom="send_rounded" taille={22} />
        </button>
      )}
      {suisProprio && !m.proprio && (actif || enAttente) && (
        <button type="button" onClick={onRevoquer} aria-label={enAttente ? "Annuler l'invitation" : "Révoquer l'accès"} className="flex h-11 w-11 items-center justify-center rounded-full text-erreur hover:bg-erreur/5">
          <Icone nom="delete_outline_rounded" taille={22} />
        </button>
      )}
    </div>
  );
}

/** `_InviteForm`. */
function FormulaireInvitation({ onEnvoyer }: { onEnvoyer: (email: string) => void }) {
  const [email, setEmail] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const valeur = email.trim();
    if (!valeur) return setErreur("Email requis");
    if (!EMAIL.test(valeur)) return setErreur("Adresse email invalide");
    onEnvoyer(valeur.toLowerCase());
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-1">
      <p className="text-ewg-md leading-[1.4] text-texte-secondaire">
        Saisissez l&apos;email du gérant. Il recevra un lien d&apos;invitation à votre boutique, que vous pourrez aussi lui transmettre vous-même.
      </p>
      <label htmlFor="email-gerant" className="mt-5 block text-ewg-sm font-medium text-primaire/60">
        Email du gérant
      </label>
      <div className={`mt-1.5 flex items-center gap-2 rounded-[14px] border px-3 focus-within:border-secondaire ${erreur ? "border-erreur" : "border-gray-300"}`}>
        <Icone nom="alternate_email_rounded" taille={22} className="text-texte-secondaire" />
        <input
          id="email-gerant"
          type="email"
          inputMode="email"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          autoFocus
          placeholder="gerant@email.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setErreur(null);
          }}
          className="h-13 min-w-0 flex-1 bg-transparent text-base text-primaire outline-none"
        />
      </div>
      {erreur && (
        <p role="alert" className="mt-1.5 text-ewg-sm text-erreur">
          {erreur}
        </p>
      )}
      <button type="submit" className="mt-4.5 flex h-13 w-full items-center justify-center gap-2 rounded-[14px] bg-primaire texte-bouton text-white active:scale-[0.98]">
        <Icone nom="send_rounded" taille={18} />
        Envoyer l&apos;invitation
      </button>
    </form>
  );
}

/** `_InvitationDialog` : le lien, à copier ou partager si l'email n'est pas parti. */
function DialogueInvitation({ invitation: inv, onFermer }: { invitation: Invitation; onFermer: () => void }) {
  async function copier() {
    try {
      await navigator.clipboard.writeText(inv.lien);
      afficherToast("Lien copié");
    } catch {
      afficherToast("Impossible de copier le lien. Sélectionnez-le pour le copier.");
    }
  }

  async function partager() {
    const texte = `Rejoignez ma boutique sur Ewuang en tant que gérant : ${inv.lien}`;
    try {
      if (navigator.share) await navigator.share({ text: texte });
      else await copier();
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) afficherToast("Impossible de partager le lien pour le moment.");
    }
  }

  const accent = inv.emailEnvoye ? "text-succes bg-succes/12" : "text-attention bg-attention/12";
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="titre-invitation" className="fondu-phase fixed inset-0 z-60 flex items-center justify-center bg-black/54 px-6">
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-[20px] bg-white p-5.5">
        <h2 id="titre-invitation" className="flex items-center gap-3 text-ewg-xl font-bold text-primaire">
          <span className={`rounded-xl p-2.5 ${accent}`}>
            <Icone nom={inv.emailEnvoye ? "mark_email_read_rounded" : "link_rounded"} taille={22} />
          </span>
          {inv.emailEnvoye ? "Invitation envoyée" : "Lien d'invitation prêt"}
        </h2>
        <p className="mt-4 text-ewg-md leading-[1.4] text-texte-secondaire">
          {inv.emailEnvoye
            ? `Un email a été envoyé à ${inv.email}. Vous pouvez aussi lui transmettre le lien directement :`
            : `L'email automatique n'est pas parti. Transmettez ce lien à ${inv.email} (WhatsApp, SMS…) pour qu'il rejoigne votre boutique :`}
        </p>
        {inv.lien && (
          <>
            <p className="mt-3 break-all rounded-xl bg-surface p-3 font-mono text-ewg-sm text-primaire select-all">{inv.lien}</p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => void copier()} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-primaire/20 text-ewg-base font-semibold text-primaire">
                <Icone nom="copy_rounded" taille={18} />
                Copier
              </button>
              <button type="button" onClick={() => void partager()} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-primaire/20 text-ewg-base font-semibold text-primaire">
                <Icone nom="share_rounded" taille={18} />
                Partager
              </button>
            </div>
          </>
        )}
        <p className="mt-3 flex items-start gap-2 text-ewg-sm text-texte-secondaire">
          <Icone nom="schedule_rounded" taille={16} className="mt-0.5 shrink-0" />
          {inv.expireLe
            ? `Ce lien expire le ${formatJour(inv.expireLe)}. Passé ce délai, utilisez « Renvoyer l'invitation » pour en générer un nouveau.`
            : "Ce lien a une durée de validité limitée."}
        </p>
        {!inv.emailEnvoye && inv.erreurEmail && <p className="mt-2 text-ewg-xs text-texte-tertiaire">Détail : {inv.erreurEmail}</p>}
        <button type="button" onClick={onFermer} className="mt-5 h-12 w-full rounded-xl bg-primaire text-ewg-base font-semibold text-white">
          Terminé
        </button>
      </div>
    </div>
  );
}
