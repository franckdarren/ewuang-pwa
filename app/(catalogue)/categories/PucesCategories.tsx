import { connection } from "next/server";
import { BarreFiltres, PuceFiltre, iconeCategorie } from "@/components/catalogue/Sections";
import { categories } from "@/lib/catalogue/serveur";

/** `CategoryChips` d'ewg : « Tous » puis chaque catégorie avec son icône. `actif` null = « Tous ». */
export async function PucesCategories({ actif }: { actif: string | null }) {
  await connection();
  const liste = await categories();
  return (
    <div className="fondu-phase">
      <BarreFiltres>
        <PuceFiltre libelle="Tous" icone="grid_view_rounded" actif={actif === null} href="/categories" />
        {liste.map((c) => (
          <PuceFiltre key={c.id} libelle={c.nom} icone={iconeCategorie(c.nom)} actif={c.id === actif} href={`/categories/${c.id}`} />
        ))}
      </BarreFiltres>
    </div>
  );
}
