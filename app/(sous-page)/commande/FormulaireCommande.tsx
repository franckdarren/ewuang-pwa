"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ListeVide } from "@/components/ui/EtatsListe";
import { Champ } from "@/components/ui/Champ";
import { Icone } from "@/components/ui/Icone";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { initierPaiement, numeroLocal, operateurDuNumero, type Operateur } from "@/lib/paiement/client";
import { memoriserPaiement } from "@/lib/paiement/enAttente";
import { BAREME_DEFAUT, chargerZones, fraisLivraison, fraisTransaction, type Bareme, type Zone } from "@/lib/paiement/tarification";
import { synchroniserPanier } from "@/lib/panier/synchro";
import { useEstHydrate } from "@/lib/useEstHydrate";
import { useAuthStore } from "@/stores/authStore";
import { cleLigne, usePanierStore } from "@/stores/panierStore";
import { Recapitulatif } from "./Recapitulatif";
import { BandeauErreur, CarteModeRemise, CarteOperateur, OPERATEURS, RecapArticles, TitreBloc } from "./SectionsCommande";

/**
 * Formulaire de commande d'ewg (`commande_form.dart`), même ordre : articles,
 * mode de remise, livraison (adresse, commentaire, ville, contact) ou notice
 * de retrait, récapitulatif, mode de paiement (Airtel / Moov), numéro, payer.
 */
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
  const [operateurChoisi, setOperateurChoisi] = useState<Operateur | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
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

  // Numéro du profil proposé par défaut (paiement et contact), une seule fois.
  const [telPrerempli, setTelPrerempli] = useState(false);
  if (!telPrerempli && profil?.phone) {
    setTelPrerempli(true);
    setTelPaiement(profil.phone);
    setTelLivraison(profil.phone);
  }

  if (!hydrate || etat !== "connecte") return <OverlayChargement message="Chargement…" />;

  if (lignes.length === 0) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <ListeVide titre="Aucun article sélectionné" icone="shopping_cart_outlined" action={{ libelle: "Retour au panier", href: "/panier" }} />
      </main>
    );
  }

  const zone = zones?.find((z) => z.id === zoneId) ?? null;
  const nbBoutiques = new Set(lignes.map((l) => l.boutiqueId)).size;
  const sousTotal = lignes.reduce((t, l) => t + l.prix * l.quantite, 0);
  const frais = livraison ? fraisLivraison(zone, nbBoutiques, bareme) : null;
  const fraisMM = fraisTransaction(sousTotal + (frais ?? 0), bareme);
  // Carte choisie à la main, sinon déduite du préfixe du numéro.
  const operateur = operateurChoisi ?? operateurDuNumero(telPaiement) ?? "airtel_money";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErreur(null);
    if (livraison && !zone) return setErreur("Veuillez sélectionner une ville de livraison");
    if (livraison && !adresse.trim()) return setErreur("Adresse requise");
    if (livraison && !telLivraison.trim()) return setErreur("Numéro de contact requis pour la livraison");
    if (!telPaiement.trim()) return setErreur("Numéro de téléphone requis");
    if (!numeroLocal(telPaiement)) return setErreur("Numéro invalide : 9 chiffres attendus (ex : 077 12 34 56)");

    setEnCours(true);
    try {
      // Dernière vérification des prix et du stock : si quelque chose a changé,
      // le client doit le voir avant d'être débité.
      const synchro = await synchroniserPanier(usePanierStore.getState().lignes);
      if (synchro && synchro.changements.length > 0) {
        usePanierStore.getState().remplacer(synchro.lignes);
        setErreur(`Votre panier a changé — vérifiez le montant puis validez à nouveau. ${synchro.changements.join(" ")}`);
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
      router.replace(`/paiement/${resultat.paiementId}`, { transitionTypes: ["nav-avant"] });
    } finally {
      setEnCours(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 pt-4"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 24px)" }}
    >
      {enCours && <OverlayChargement message="Envoi de la demande de paiement..." />}

      <RecapArticles lignes={lignes} />

      <section>
        <TitreBloc>Mode de remise</TitreBloc>
        <div className="grid grid-cols-2 gap-3">
          <CarteModeRemise
            icone="local_shipping_rounded"
            titre="Me faire livrer"
            detail="Un livreur vous apporte la commande"
            actif={livraison}
            onChoisir={() => setLivraison(true)}
          />
          <CarteModeRemise
            icone="storefront_outlined"
            titre="Retirer en boutique"
            detail="Aucun frais de livraison"
            actif={!livraison}
            onChoisir={() => setLivraison(false)}
          />
        </div>
      </section>

      {livraison ? (
        <section className="space-y-3.5">
          <TitreBloc>Livraison</TitreBloc>
          <Champ
            apparence="commande"
            libelle="Adresse de livraison"
            placeholder="Ex: Quartier Louis, Rue 1"
            icone="location_on_outlined"
            autoComplete="street-address"
            maxLength={255}
            value={adresse}
            onChange={(e) => setAdresse(e.target.value)}
          />
          <Champ
            apparence="commande"
            libelle="Commentaire (optionnel)"
            placeholder="Instructions particulières…"
            icone="edit_note_rounded"
            maxLength={500}
            value={commentaire}
            onChange={(e) => setCommentaire(e.target.value)}
          />
          <SelecteurVille zones={zones} valeur={zoneId} onChange={setZoneId} />
          <Champ
            apparence="commande"
            libelle="Numéro de contact pour la livraison"
            placeholder="Ex: 077 XX XX XX"
            icone="phone_outlined"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={telLivraison}
            onChange={(e) => setTelLivraison(e.target.value)}
          />
        </section>
      ) : (
        <NoticeRetrait nbBoutiques={nbBoutiques} heures={bareme.delaiRetraitHeures} />
      )}

      {(!livraison || zone) && (
        <Recapitulatif
          sousTotal={sousTotal}
          livraison={frais}
          ville={zone?.ville ?? null}
          nbBoutiques={nbBoutiques}
          fraisMobileMoney={fraisMM}
          pourcentageFrais={Math.round(bareme.tauxFraisTransaction * 100)}
          plafondLivraison={bareme.plafondLivraison}
          delaiRetraitHeures={bareme.delaiRetraitHeures}
        />
      )}

      <section className="space-y-3">
        <TitreBloc>Mode de paiement</TitreBloc>
        {(Object.keys(OPERATEURS) as Operateur[]).map((op) => (
          <CarteOperateur key={op} operateur={op} actif={operateur === op} onChoisir={() => setOperateurChoisi(op)} />
        ))}
        <Champ
          apparence="commande"
          libelle="Numéro de téléphone"
          placeholder={operateur === "moov_money" ? "Ex: 066 XX XX XX" : "Ex: 077 XX XX XX"}
          icone="phone_android_rounded"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={telPaiement}
          onChange={(e) => {
            setTelPaiement(e.target.value);
            // Le préfixe désigne l'opérateur : la carte suit, sauf choix contraire explicite.
            const detecte = operateurDuNumero(e.target.value);
            if (detecte) setOperateurChoisi(detecte);
          }}
        />
      </section>

      {erreur && <BandeauErreur>{erreur}</BandeauErreur>}

      <button
        type="submit"
        disabled={enCours}
        className="flex h-12.5 w-full items-center justify-center gap-2 rounded-[14px] bg-primaire text-ewg-lg font-bold text-white transition-transform active:scale-[0.97] disabled:bg-primaire/40"
      >
        <Icone nom="payments_outlined" taille={22} />
        Payer avec {OPERATEURS[operateur].libelle}
      </button>
    </form>
  );
}

/** `_zoneDropdown` : sélecteur blanc arrondi 12 « Ville de livraison », états chargement / vide. */
function SelecteurVille({ zones, valeur, onChange }: { zones: Zone[] | null; valeur: string; onChange: (v: string) => void }) {
  if (zones === null) {
    return (
      <p className="flex items-center gap-2 rounded-xl border border-primaire/15 bg-white px-4 py-3.5 text-ewg-md text-primaire">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-secondaire border-t-transparent motion-reduce:animate-none" />
        Chargement des villes…
      </p>
    );
  }
  if (zones.length === 0) {
    return <BandeauErreur>Aucune zone de livraison configurée.</BandeauErreur>;
  }
  return (
    <div className="relative">
      <label htmlFor="ville" className="sr-only">
        Ville de livraison
      </label>
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-secondaire">
        <Icone nom="location_on_outlined" taille={20} />
      </span>
      <select
        id="ville"
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        className="h-14 w-full appearance-none rounded-xl border border-primaire/15 bg-white pl-12 pr-10 text-base font-medium text-primaire outline-none focus:border-2 focus:border-secondaire"
      >
        <option value="">Choisissez votre ville</option>
        {zones.map((z) => (
          <option key={z.id} value={z.id}>
            {z.ville} — {z.tarif.toLocaleString("fr-FR")} FCFA
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-primaire/50">
        <Icone nom="expand_more_rounded" taille={22} />
      </span>
    </div>
  );
}

/** `_noticeRetrait` : encart primaire 6 %, bord 25 %, la règle des 48 h lue avant de payer. */
function NoticeRetrait({ nbBoutiques, heures }: { nbBoutiques: number; heures: number }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-primaire/25 bg-primaire/6 p-3">
      <Icone nom="info_outline_rounded" taille={18} className="mt-0.5 shrink-0 text-primaire" />
      <div>
        <p className="text-[12.5px] font-semibold leading-[1.4] text-gray-800">
          {nbBoutiques > 1
            ? `Vous irez chercher vos articles vous-même dans les ${nbBoutiques} boutiques concernées.`
            : "Vous irez chercher vos articles vous-même à la boutique."}
        </p>
        <p className="mt-1.5 text-[12.5px] leading-[1.4] text-gray-700">
          Vous recevrez un code de retrait dès que votre commande sera prête, puis vous disposerez de {heures} h pour la récupérer.
          Passé ce délai, les dommages survenus sur le colis ne sont plus à la charge de la boutique.
        </p>
      </div>
    </div>
  );
}
