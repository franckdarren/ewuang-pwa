import Link from "next/link";

type Props = { titre: string; retour: string; libelleRetour?: string };

/** En-tête des écrans de tâche (panier, commande, paiement) : retour + titre. */
export function EnTeteTache({ titre, retour, libelleRetour = "Retour" }: Props) {
  return (
    <header
      className="sticky top-0 z-40 bg-primaire text-white"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-2">
        <Link
          href={retour}
          aria-label={libelleRetour}
          className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
        <h1 className="text-lg font-semibold">{titre}</h1>
      </div>
    </header>
  );
}
