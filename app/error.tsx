"use client";

import { useEffect } from "react";

export default function PageErreur({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-xl font-bold text-primaire">Une erreur est survenue</h1>
      <p className="max-w-xs text-sm text-texte-secondaire">
        Nous n&apos;avons pas pu afficher cette page. Réessayez dans un instant.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-2 rounded-xl bg-primaire px-5 py-3 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaire"
      >
        Réessayer
      </button>
    </main>
  );
}
