import Image from "next/image";
import type { ReactNode } from "react";

/** Bandeau bleu Ewuang + carte blanche qui chevauche, comme l'écran de connexion d'ewg. */
export default function LayoutAuth({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <header
        className="relative bg-primaire px-6 pb-20 text-white"
        style={{ paddingTop: "calc(env(safe-area-inset-top) + 2.5rem)" }}
      >
        <Image src="/logo.png" alt="Ewuang" width={108} height={96} priority className="h-12 w-auto" />
        <p className="mt-4 max-w-xs text-sm text-white/80">La marketplace gabonaise, près de chez vous.</p>
        {/* Arrondi de transition vers la carte, plutôt qu'une coupure nette. */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-6 rounded-t-4xl bg-surface" />
      </header>
      <main className="-mt-14 flex-1 px-4" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 2rem)" }}>
        <div className="mx-auto w-full max-w-md rounded-3xl bg-white p-6 shadow-[0_8px_30px_rgba(24,51,86,0.12)]">
          {children}
        </div>
      </main>
    </div>
  );
}
