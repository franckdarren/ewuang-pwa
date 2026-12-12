import Image from "next/image";

type Props = { nom: string; logo: string | null; taille: 36 | 48; surFonce?: boolean };

/**
 * `CircleAvatar` des écrans de messagerie d'ewg : logo de l'interlocuteur, à
 * défaut son initiale (turquoise sur turquoise 10 % dans la liste, blanc sur
 * blanc 25 % dans la barre de titre).
 */
export function AvatarFil({ nom, logo, taille, surFonce = false }: Props) {
  const initiale = nom ? nom.charAt(0).toUpperCase() : "?";
  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold ${
        surFonce ? "bg-white/25 text-ewg-lg text-white" : "bg-secondaire/10 text-ewg-xl text-secondaire"
      }`}
      style={{ width: taille, height: taille }}
      aria-hidden
    >
      {logo ? <Image src={logo} alt="" fill sizes={`${taille}px`} className="object-cover" /> : initiale}
    </span>
  );
}
