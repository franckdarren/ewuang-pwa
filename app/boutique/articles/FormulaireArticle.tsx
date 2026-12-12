"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { Champ } from "@/components/ui/Champ";
import { OverlayChargement } from "@/components/ui/OverlayChargement";
import { creerArticle, modifierArticle, type ChampsArticle } from "@/lib/boutique/articles";
import { API_URL } from "@/lib/config";
import { lireCategorie, lireListe, lireObjet, type Article, type Categorie } from "@/lib/catalogue/types";
import { formatFcfa } from "@/lib/format";
import { ChampPhoto } from "./ChampPhoto";
import { SectionVariantes, type VarianteForm } from "./SectionVariantes";

const MAX_DESCRIPTION = 2000;

/** Catégories à plat (sous-catégories indentées), pour un `<select>`. */
function aplatir(liste: Categorie[], profondeur = 0): { id: string; libelle: string }[] {
  return liste.flatMap((c) => [{ id: c.id, libelle: `${"— ".repeat(profondeur)}${c.nom}` }, ...aplatir(c.children, profondeur + 1)]);
}

/** Création (`article` absent) ou modification d'un article. */
export function FormulaireArticle({ article }: { article?: Article }) {
  const router = useRouter();
  const [categories, setCategories] = useState<{ id: string; libelle: string }[] | null>(null);
  const [nom, setNom] = useState(article?.nom ?? "");
  const [description, setDescription] = useState(article?.description ?? "");
  const [categorieId, setCategorieId] = useState(article?.categorie_id ?? "");
  const [prix, setPrix] = useState(article ? String(article.prix) : "");
  const [promo, setPromo] = useState(article?.is_promotion && article.prix_promotion > 0 ? String(article.prix_promotion) : "");
  const [madeInGabon, setMadeInGabon] = useState(article?.made_in_gabon ?? false);
  const [stock, setStock] = useState(article ? String(article.stock) : "1");
  const [photo, setPhoto] = useState<File | null>(null);
  const [variantes, setVariantes] = useState<VarianteForm[]>(
    (article?.variations ?? []).map((v) => ({
      cle: v.id,
      id: v.id,
      taille: v.taille ?? "",
      couleur: v.couleur ?? "",
      stock: v.stock,
      photo: null,
      image: v.image,
    })),
  );
  const [supprimees, setSupprimees] = useState<string[]>([]);
  const [etape, setEtape] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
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
  const promoN = promo ? Number(promo) : null;
  const prixValide = Number.isInteger(prixN) && prixN > 0;
  const promoValide = promoN === null || (Number.isInteger(promoN) && promoN > 0 && promoN < prixN);
  const stockN = Number(stock);
  const formulaireValide =
    nom.trim().length > 0 && categorieId && prixValide && promoValide && (variantes.length > 0 || (Number.isInteger(stockN) && stockN >= 0));

  function retirerVariante(v: VarianteForm) {
    if (v.id) setSupprimees((s) => [...s, v.id as string]);
    setVariantes((l) => l.filter((x) => x.cle !== v.cle));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!formulaireValide) return;
    setErreur(null);
    setAvertissements([]);
    const champs: ChampsArticle = {
      nom,
      description,
      categorieId,
      prix: prixN,
      prixPromotion: promoN,
      madeInGabon,
      stock: variantes.length > 0 ? 0 : stockN,
    };
    const r = article
      ? await modifierArticle(article.id, champs, photo, variantes, supprimees, setEtape)
      : await creerArticle(champs, photo, variantes, setEtape);
    setEtape(null);
    if (!r.ok) return setErreur(r.message);
    if (r.avertissements.length > 0) {
      // Article enregistré, mais une photo n'est pas passée : on reste ici,
      // avertissement visible, avec le lien vers la modification (une
      // nouvelle soumission de création ferait un doublon).
      setAvertissements(r.avertissements);
      setCreeId(r.articleId);
      return;
    }
    router.replace("/boutique/articles");
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {etape && <OverlayChargement message={etape} />}

      <ChampPhoto libelle="Photo principale" actuelle={article?.image_principale ?? null} fichier={photo} onChange={setPhoto} />

      <Champ libelle="Nom de l'article" required maxLength={255} value={nom} onChange={(e) => setNom(e.target.value)} />

      <div>
        <label htmlFor="description" className="mb-1.5 block text-sm font-medium">
          Description
        </label>
        <textarea
          id="description"
          rows={4}
          maxLength={MAX_DESCRIPTION}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-xl border border-bordure bg-white p-3 text-base focus:outline-none focus:ring-2 focus:ring-primaire/40"
        />
      </div>

      <div>
        <label htmlFor="categorie" className="mb-1.5 block text-sm font-medium">
          Catégorie
        </label>
        <select
          id="categorie"
          value={categorieId}
          onChange={(e) => setCategorieId(e.target.value)}
          disabled={categories === null}
          className="h-12 w-full rounded-xl border border-bordure bg-white px-3 text-base focus:outline-none focus:ring-2 focus:ring-primaire/40"
        >
          <option value="">{categories === null ? "Chargement…" : "Choisissez une catégorie"}</option>
          {categories?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.libelle}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Champ libelle="Prix (FCFA)" type="number" inputMode="numeric" min={1} value={prix} onChange={(e) => setPrix(e.target.value)} />
        <Champ
          libelle="Prix promo (facultatif)"
          type="number"
          inputMode="numeric"
          min={1}
          value={promo}
          onChange={(e) => setPromo(e.target.value)}
          erreur={promo && !promoValide ? "Doit être inférieur au prix." : null}
        />
      </div>
      {promoN !== null && promoValide && prixValide && (
        <p className="-mt-3 text-sm text-succes">
          Réduction de {Math.round(((prixN - promoN) / prixN) * 100)} % — affiché {formatFcfa(promoN)} au lieu de {formatFcfa(prixN)}.
        </p>
      )}

      <label className="flex items-center gap-3 text-sm font-medium">
        <input type="checkbox" checked={madeInGabon} onChange={(e) => setMadeInGabon(e.target.checked)} className="h-5 w-5 accent-primaire" />
        Fabriqué au Gabon
      </label>

      <SectionVariantes variantes={variantes} onChange={setVariantes} onSupprimer={retirerVariante} />

      {variantes.length === 0 && (
        <Champ libelle="Stock disponible" type="number" inputMode="numeric" min={0} value={stock} onChange={(e) => setStock(e.target.value)} />
      )}

      {avertissements.length > 0 && (
        <div role="alert" className="rounded-xl bg-tertiaire/30 p-4 text-sm">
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
      {erreur && (
        <p role="alert" className="rounded-xl bg-erreur/10 px-4 py-3 text-sm text-erreur">
          {erreur}
        </p>
      )}
      <Bouton type="submit" disabled={!formulaireValide || etape !== null || creeId !== null}>
        {article ? "Enregistrer les modifications" : "Mettre en vente"}
      </Bouton>
    </form>
  );
}
