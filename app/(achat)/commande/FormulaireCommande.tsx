"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { Champ } from "@/components/ui/Champ";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { initierPaiement, numeroLocal, operateurDuNumero } from "@/lib/paiement/client";
import { memoriserPaiement } from "@/lib/paiement/enAttente";
import { BAREME_DEFAUT, chargerZones, fraisLivraison, fraisTransaction, type Bareme, type Zone } from "@/lib/paiement/tarification";
import { synchroniserPanier } from "@/lib/panier/synchro";
import { useEstHydrate } from "@/lib/useEstHydrate";
import { useAuthStore } from "@/stores/authStore";
import { cleLigne, usePanierStore } from "@/stores/panierStore";
import { Recapitulatif } from "./Recapitulatif";

const NOM_OPERATEUR = { airtel_money: "Airtel Money", moov_money: "Moov Money" } as const;

export function FormulaireCommande() {
  const router = useRouter();
  const hydrate = useEstHydrate();
  const etat = useAuthStore((s) => s.etat);
  const profil = useAuthStore((s) => s.profil);
  const lignes = usePanierStore((s) => s.lignes).filter((l) => l.selectionnee);

  const [zones, setZones] = useState<Zone[] | null>(null);
  const [bareme, setBareme] = useState<Bareme>(BAREME_DEFAUT);
  const [livraison, setLivraison] = useState(true);
  const [zoneId, setZoneId] = useState("");
  const [adresse, setAdresse] = useState("");
  const [telLivraison, setTelLivraison] = useState("");
  const [telPaiement, setTelPaiement] = useState("");
  const [commentaire, setCommentaire] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [changements, setChangements] = useState<string[]>([]);
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    if (etat === "deconnecte") router.replace("/login?suite=/commande");
  }, [etat, router]);

  useEffect(() => {
    chargerZones().then((r) => {
      setZones(r?.zones ?? []);
      if (r) setBareme(r.bareme);
    });
  }, []);

  // Numéro du profil proposé par défaut pour le paiement (une seule fois).
  const [telPrerempli, setTelPrerempli] = useState(false);
  if (!telPrerempli && profil?.phone) {
    setTelPrerempli(true);
    setTelPaiement(profil.phone);
  }

  if (!hydrate || etat !== "connecte") return <OverlayChargement message="Chargement…" />;

  if (lignes.length === 0) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="font-semibold text-primaire">Aucun article sélectionné</p>
        <Link href="/panier" className="rounded-xl bg-primaire px-5 py-3 font-semibold text-white">
          Retour au panier
        </Link>
      </main>
    );
  }

  const zone = zones?.find((z) => z.id === zoneId) ?? null;
  const nbBoutiques = new Set(lignes.map((l) => l.boutiqueId)).size;
  const sousTotal = lignes.reduce((t, l) => t + l.prix * l.quantite, 0);
  const frais = livraison ? fraisLivraison(zone, nbBoutiques, bareme) : null;
  const fraisMM = fraisTransaction(sousTotal + (frais ?? 0), bareme);
  const operateur = operateurDuNumero(telPaiement);
  const numeroValide = numeroLocal(telPaiement) !== null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErreur(null);
    if (livraison && !zone) return setErreur("Choisissez votre ville de livraison.");
    if (livraison && !adresse.trim()) return setErreur("Indiquez l'adresse de livraison.");
    if (!operateur) {
      return setErreur("Numéro Mobile Money non reconnu : il doit commencer par 074, 076, 077 (Airtel) ou 062, 065, 066 (Moov).");
    }

    setEnCours(true);
    try {
      // Dernière vérification des prix et du stock : si quelque chose a changé,
      // le client doit le voir avant d'être débité.
      const synchro = await synchroniserPanier(usePanierStore.getState().lignes);
      if (synchro && synchro.changements.length > 0) {
        usePanierStore.getState().remplacer(synchro.lignes);
        setChangements(synchro.changements);
        return;
      }

      const aPayer = usePanierStore.getState().lignes.filter((l) => l.selectionnee);
      const resultat = await initierPaiement({
        operateur,
        telephone: numeroLocal(telPaiement) ?? telPaiement,
        isLivrable: livraison,
        adresseLivraison: adresse,
        telephoneLivraison: telLivraison,
        zoneLivraisonId: zone?.id,
        commentaire,
        lignes: aPayer,
      });
      if (!resultat.ok) return setErreur(resultat.message);

      memoriserPaiement({ paiementId: resultat.paiementId, cles: aPayer.map(cleLigne) });
      router.replace(`/paiement/${resultat.paiementId}`);
    } finally {
      setEnCours(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-4 py-4">
      {enCours && <OverlayChargement message="Envoi de la demande de paiement…" />}

      {changements.length > 0 && (
        <div role="alert" className="rounded-2xl bg-tertiaire/30 p-4 text-sm">
          <p className="mb-1 font-semibold">Votre panier a changé — vérifiez le montant puis validez à nouveau.</p>
          <ul className="list-disc space-y-1 pl-5">
            {changements.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      )}

      <fieldset className="space-y-2">
        <legend className="mb-2 font-semibold text-primaire">Mode de réception</legend>
        <div className="grid grid-cols-2 gap-3">
          {[
            { valeur: true, titre: "Livraison", detail: "À votre adresse" },
            { valeur: false, titre: "Retrait", detail: "En boutique, gratuit" },
          ].map((m) => (
            <label
              key={m.titre}
              className={`cursor-pointer rounded-2xl p-3 ring-2 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primaire ${
                livraison === m.valeur ? "bg-white ring-primaire" : "bg-white/60 ring-bordure"
              }`}
            >
              <input
                type="radio"
                name="mode"
                className="sr-only"
                checked={livraison === m.valeur}
                onChange={() => setLivraison(m.valeur)}
              />
              <span className="block font-semibold text-texte">{m.titre}</span>
              <span className="text-xs text-texte-secondaire">{m.detail}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {livraison ? (
        <section className="space-y-4 rounded-2xl bg-white p-4 ring-1 ring-bordure">
          <div>
            <label htmlFor="zone" className="mb-1.5 block text-sm font-medium">
              Ville de livraison
            </label>
            <select
              id="zone"
              value={zoneId}
              onChange={(e) => setZoneId(e.target.value)}
              disabled={zones === null}
              className="h-12 w-full rounded-xl border border-bordure bg-white px-3 text-base focus:outline-none focus:ring-2 focus:ring-primaire/40"
            >
              <option value="">{zones === null ? "Chargement…" : "Choisissez une ville"}</option>
              {zones?.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.ville} — {z.tarif.toLocaleString("fr-FR")} FCFA
                </option>
              ))}
            </select>
            {zones?.length === 0 && (
              <p className="mt-1.5 text-sm text-erreur">Les zones de livraison sont indisponibles. Réessayez plus tard.</p>
            )}
          </div>
          <Champ
            libelle="Adresse de livraison"
            autoComplete="street-address"
            placeholder="Quartier, repère, rue…"
            maxLength={255}
            value={adresse}
            onChange={(e) => setAdresse(e.target.value)}
          />
          <Champ
            libelle="Téléphone pour le livreur (facultatif)"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={telLivraison}
            onChange={(e) => setTelLivraison(e.target.value)}
          />
        </section>
      ) : (
        <p className="rounded-2xl bg-primaire/5 p-4 text-sm ring-1 ring-primaire/25">
          <strong className="block">
            {nbBoutiques > 1
              ? `Vous irez chercher vos articles vous-même dans les ${nbBoutiques} boutiques concernées.`
              : "Vous irez chercher vos articles vous-même à la boutique."}
          </strong>
          Vous recevrez un code de retrait dès que votre commande sera prête, puis vous disposerez de{" "}
          {bareme.delaiRetraitHeures} h pour la récupérer. Passé ce délai, les dommages survenus sur le colis ne sont
          plus à la charge de la boutique.
        </p>
      )}

      <section className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-bordure">
        <h2 className="font-semibold text-primaire">Paiement Mobile Money</h2>
        <Champ
          libelle="Numéro Airtel Money ou Moov Money"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="077 12 34 56"
          value={telPaiement}
          onChange={(e) => setTelPaiement(e.target.value)}
          erreur={telPaiement && numeroValide && !operateur ? "Préfixe non reconnu (Airtel : 074, 076, 077 — Moov : 062, 065, 066)." : null}
          aide={operateur ? `Opérateur détecté : ${NOM_OPERATEUR[operateur]}` : "La demande de paiement arrivera sur ce téléphone."}
        />
      </section>

      <Champ
        libelle="Commentaire pour la boutique (facultatif)"
        maxLength={500}
        value={commentaire}
        onChange={(e) => setCommentaire(e.target.value)}
      />

      <Recapitulatif
        sousTotal={sousTotal}
        livraison={frais}
        nbBoutiques={nbBoutiques}
        fraisMobileMoney={fraisMM}
        plafondLivraison={bareme.plafondLivraison}
      />

      {erreur && (
        <p role="alert" className="rounded-xl bg-erreur/10 px-4 py-3 text-sm text-erreur">
          {erreur}
        </p>
      )}

      <div style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <Bouton type="submit" disabled={enCours || !operateur || (livraison && (!zone || !adresse.trim()))}>
          Payer avec {operateur ? NOM_OPERATEUR[operateur] : "Mobile Money"}
        </Bouton>
      </div>
    </form>
  );
}
