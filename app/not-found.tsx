import Link from "next/link";

export default function PageIntrouvable() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="text-5xl font-bold text-secondaire">404</p>
      <h1 className="text-xl font-bold text-primaire">Page introuvable</h1>
      <p className="max-w-xs text-sm text-texte-secondaire">Cette page n&apos;existe pas ou a été déplacée.</p>
      <Link href="/" className="mt-2 rounded-xl bg-primaire px-5 py-3 font-semibold text-white">
        Retour à l&apos;accueil
      </Link>
    </main>
  );
}
