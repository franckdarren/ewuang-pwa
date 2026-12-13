"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Icone } from "@/components/ui/Icone";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { afficherToast } from "@/components/ui/Toast";
import { creerArticle, modifierArticle, type ChampsArticle } from "@/lib/boutique/articles";
import { API_URL } from "@/lib/config";
import { lireCategorie, lireListe, lireObjet, type Article, type Categorie } from "@/lib/catalogue/types";
import { ChampPhoto } from "./ChampPhoto";
import { ChampSaisie, Interrupteur, Section } from "./ElementsFormulaire";
import { SectionVariantes, type VarianteForm } from "./SectionVariantes";

const MAX_DESCRIPTION = 2000;

/** Catégories à plat (sous-catégories indentées), pour un `<select>`. */
function aplatir(liste: Categorie[], profondeur = 0): { id: string; libelle: string }[] {
  return liste.flatMap((c) => [{ id: c.id, libelle: `${"— ".repeat(profondeur)}${c.nom}` }, ...aplatir(c.children, profondeur + 1)]);
}

/**
 * `CreateArticlePage` d'ewg, en création (`article` absent) comme en
 * modification : sections Informations générales, Options (Made in Gabon,
 * promotion avec prix et pourcentage liés), Image principale, Variations.
 * La vidéo promotionnelle d'ewg n'est pas encore proposée par la PWA.
 */
export function FormulaireArticle({ article }: { article?: Article }) {
  const router = useRouter();
  const [categories, setCategories] = useState<{ id: string; libelle: string }[] | null>(null);
  const [nom, setNom] = useState(article?.nom ?? "");
  const [description, setDescription] = useState(article?.description ?? "");
  const [categorieId, setCategorieId] = useState(article?.categorie_id ?? "");
  const [prix, setPrix] = useState(article ? String(article.prix) : "");
  const promoInitiale = article?.is_promotion && article.prix_promotion > 0;
  const [enPromo, setEnPromo] = useState(Boolean(promoInitiale));
  const [promo, setPromo] = useState(promoInitiale ? String(article?.prix_promotion) : "");
  const [pourcentage, setPourcentage] = useState(promoInitiale ? String(article?.pourcentage_reduction ?? "") : "");
  const [madeInGabon, setMadeInGabon] = useState(article?.made_in_gabon ?? false);
  const [stock, setStock] = useState(article ? String(article.stock) : "");
  const [photo, setPhoto] = useState<File | null>(null);
  const [variantes, setVariantes] = useState<VarianteForm[]>(
    (article?.variations ?? []).map((v) => ({ cle: v.id, id: v.id, taille: v.taille ?? "", couleur: v.couleur ?? "", stock: v.stock, photo: null, image: v.image })),
  );
  const [supprimees, setSupprimees] = useState<string[]>([]);
  const [tente, setTente] = useState(false);
  const [etape, setEtape] = useState<string | null>(null);
  const [avertissements, setAvertissements] = useState<string[]>([]);
  /** Article créé malgré un échec de photo : le formulaire de création est alors verrouillé. */
  const [creeId, setCreeId] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/categories/tree`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const liste = lireListe(lireObjet(d).categories)
          .map(lireCategorie)
          .filter((c): c is Categorie => c !== null);
        setCategories(aplatir(liste));
      })
      .catch(() => setCategories([]));
  }, []);

  const prixN = Number(prix);
  const prixValide = prix !== "" && Number.isInteger(prixN) && prixN > 0;
  const promoN = enPromo && promo ? Number(promo) : null;
  const promoValide = !enPromo || (promoN !== null && Number.isInteger(promoN) && promoN > 0 && promoN < prixN);
  const stockN = Number(stock);
  const avecVariantes = variantes.length > 0;
  const stockAffiche = avecVariantes ? String(variantes.reduce((t, v) => t + v.stock, 0)) : stock;
  const aImage = photo !== null || Boolean(article?.image_principale);

  const erreurs = {
    nom: nom.trim() ? null : "Obligatoire",
    description: description.trim() ? null : "Obligatoire",
    prix: prixValide ? null : "Obligatoire",
    stock: avecVariantes || (stock !== "" && Number.isInteger(stockN) && stockN >= 0) ? null : "Obligatoire",
    promo: promoValide ? null : "Doit être inférieur au prix",
  };

  /** `_promo.onPrixPromoChange` : le pourcentage suit le prix promotion. */
  function changerPromo(v: string) {
    setPromo(v);
    const p = Number(v);
    setPourcentage(prixValide && v && p > 0 && p < prixN ? String(Math.round(((prixN - p) / prixN) * 100)) : "");
  }

  /** `_promo.onPourcentageChange` : le prix promotion suit le pourcentage. */
  function changerPourcentage(v: string) {
    const pct = Math.min(99, Number(v));
    setPourcentage(v ? String(pct) : "");
    setPromo(prixValide && v && pct > 0 ? String(Math.round(prixN * (1 - pct / 100))) : "");
  }

  function retirerVariante(v: VarianteForm) {
    if (v.id) setSupprimees((s) => [...s, v.id as string]);
    setVariantes((l) => l.filter((x) => x.cle !== v.cle));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTente(true);
    if (!categorieId) return afficherToast("Veuillez sélectionner une catégorie");
    if (Object.values(erreurs).some(Boolean)) return afficherToast("Certains champs sont incomplets. Vérifiez les indications en rouge.");
    if (!aImage) return afficherToast("Ajoutez une image principale pour publier cet article");
    setAvertissements([]);
    const champs: ChampsArticle = {
      nom,
      description,
      categorieId,
      prix: prixN,
      prixPromotion: promoN,
      madeInGabon,
      stock: avecVariantes ? 0 : stockN,
    };
    const r = article ? await modifierArticle(article.id, champs, photo, variantes, supprimees, setEtape) : await creerArticle(champs, photo, variantes, setEtape);
    setEtape(null);
    if (!r.ok) return afficherToast(r.message);
    if (r.avertissements.length > 0) {
      // Article enregistré, mais une photo n'est pas passée : on reste ici,
      // avertissement visible, avec le lien vers la modification (une
      // nouvelle soumission de création ferait un doublon).
      setAvertissements(r.avertissements);
      setCreeId(r.articleId);
      return;
    }
    afficherToast(article ? "Article modifié avec succès" : "Article créé avec succès");
    router.replace("/boutique/articles");
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 pb-4">
      {etape && <OverlayChargement message={etape} />}

      <Section titre="Informations générales" icone="info_outline_rounded">
        <ChampSaisie id="nom" libelle="Nom" obligatoire maxLength={255} valeur={nom} onChange={setNom} erreur={tente ? erreurs.nom : null} />
        <ChampSaisie
          id="description"
          libelle="Description"
          obligatoire
          multiligne
          maxLength={MAX_DESCRIPTION}
          valeur={description}
          onChange={setDescription}
          erreur={tente ? erreurs.description : null}
        />
        <div className="grid grid-cols-2 gap-3">
          <ChampSaisie id="prix" libelle="Prix (FCFA)" obligatoire numerique valeur={prix} onChange={setPrix} erreur={tente ? erreurs.prix : null} />
          <ChampSaisie
            id="stock"
            libelle={avecVariantes ? "Stock (auto)" : "Stock"}
            obligatoire={!avecVariantes}
            numerique
            desactive={avecVariantes}
            valeur={stockAffiche}
            onChange={setStock}
            aide={avecVariantes ? "Somme des stocks des variations" : undefined}
            erreur={tente ? erreurs.stock : null}
          />
        </div>
        <div className="my-3">
          <label htmlFor="categorie" className="mb-2 ml-1 block text-ewg-base font-semibold text-primaire">
            Catégorie<span className="text-erreur"> *</span>
          </label>
          <div className="relative">
            <select
              id="categorie"
              value={categorieId}
              onChange={(e) => setCategorieId(e.target.value)}
              disabled={categories === null}
              className={`h-14 w-full appearance-none rounded-2xl border bg-white pl-4 pr-10 text-base font-medium text-primaire shadow-[0_2px_6px_rgb(24_51_86/0.05)] outline-none focus:border-secondaire ${
                tente && !categorieId ? "border-erreur" : "border-primaire/15"
              }`}
            >
              <option value="">{categories === null ? "Chargement…" : "Sélectionnez une catégorie"}</option>
              {categories?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.libelle}
                </option>
              ))}
            </select>
            <Icone nom="expand_more_rounded" taille={22} className="pointer-events-none absolute right-3 top-4 text-primaire/60" />
          </div>
        </div>
      </Section>

      <Section titre="Options" icone="tune">
        <Interrupteur titre="Made in Gabon" sousTitre="Produit fabriqué au Gabon" actif={madeInGabon} onChange={setMadeInGabon} />
        <div className="mt-2">
          <Interrupteur titre="En promotion" sousTitre="Appliquer une réduction" actif={enPromo} onChange={setEnPromo} />
        </div>
        {enPromo && (
          <div className="mt-4">
            <ChampSaisie
              id="promo"
              libelle="Prix promotion (FCFA)"
              obligatoire
              numerique
              valeur={promo}
              onChange={changerPromo}
              aide="Saisissez le prix OU le pourcentage, l'autre se calcule automatiquement"
              erreur={tente ? erreurs.promo : null}
            />
            <ChampSaisie id="pourcentage" libelle="Pourcentage de réduction (%)" obligatoire numerique valeur={pourcentage} onChange={changerPourcentage} />
          </div>
        )}
      </Section>

      <Section titre="Image principale" icone="image" obligatoire>
        <ChampPhoto libelle="Choisir l'image principale" actuelle={article?.image_principale ?? null} fichier={photo} onChange={setPhoto} />
      </Section>

      <SectionVariantes variantes={variantes} onChange={setVariantes} onSupprimer={retirerVariante} />

      {avertissements.length > 0 && (
        <div role="alert" className="rounded-xl bg-tertiaire/30 p-4 text-ewg-base text-primaire">
          <p className="font-semibold">Article enregistré, mais :</p>
          <ul className="mt-1 list-disc pl-5">
            {avertissements.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          {creeId ? (
            <Link href={`/boutique/articles/${creeId}`} className="mt-2 inline-block font-semibold text-primaire underline">
              Ouvrir l&apos;article pour ajouter la photo
            </Link>
          ) : (
            <p className="mt-1">Choisissez à nouveau la photo puis enregistrez.</p>
          )}
        </div>
      )}

      <button
        type="submit"
        disabled={etape !== null || creeId !== null}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-primaire texte-bouton text-white disabled:bg-primaire/50 active:scale-[0.98]"
      >
        <Icone nom={article ? "check_rounded" : "add_rounded"} taille={22} />
        {article ? "Enregistrer les modifications" : "Créer l'article"}
      </button>
    </form>
  );
}
