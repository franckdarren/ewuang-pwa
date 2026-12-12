import type { Article } from "@/lib/catalogue/types";

/** Image d'un article : la principale, sinon la première image de variation. */
export function imageArticle(a: Article): string | null {
  return a.image_principale ?? a.variations.find((v) => v.image)?.image ?? null;
}
