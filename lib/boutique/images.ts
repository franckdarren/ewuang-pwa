/**
 * Réduction des photos avant envoi. Une photo de téléphone (4–8 Mo, 4000 px)
 * mettrait des dizaines de secondes à partir sur un réseau mobile, et dépasse
 * la limite de 5 Mo de `/upload/article`. 1600 px suffisent largement pour
 * l'affichage (les images servies sont redimensionnées par l'optimiseur).
 *
 * JPEG plutôt que WebP : Safari iOS ne sait pas encore encoder du WebP depuis
 * un canvas sur toutes les versions ciblées.
 */

const COTE_MAX = 1600;
const QUALITE = 0.85;

export async function compresserImage(fichier: File): Promise<Blob> {
  // Déjà légère : inutile de dégrader.
  if (fichier.size < 400 * 1024 && fichier.type === "image/jpeg") return fichier;

  const image = await createImageBitmap(fichier, { imageOrientation: "from-image" });
  const echelle = Math.min(1, COTE_MAX / Math.max(image.width, image.height));
  const largeur = Math.round(image.width * echelle);
  const hauteur = Math.round(image.height * echelle);

  const canvas = document.createElement("canvas");
  canvas.width = largeur;
  canvas.height = hauteur;
  const ctx = canvas.getContext("2d");
  if (!ctx) return fichier;
  // Fond blanc : une image PNG transparente deviendrait noire en JPEG.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, largeur, hauteur);
  ctx.drawImage(image, 0, 0, largeur, hauteur);
  image.close();

  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", QUALITE));
  return blob && blob.size < fichier.size ? blob : fichier;
}
