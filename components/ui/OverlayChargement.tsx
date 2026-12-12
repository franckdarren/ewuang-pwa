/**
 * Voile plein écran pendant une action (connexion, paiement, envoi…), comme
 * l'overlay d'ewg : il bloque les doubles clics et dit ce qui se passe.
 */
export function OverlayChargement({ message }: { message: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-primaire/40 backdrop-blur-[2px]"
    >
      <div className="flex min-w-48 flex-col items-center gap-3 rounded-2xl bg-white px-6 py-5 shadow-xl">
        <span
          aria-hidden
          className="h-8 w-8 animate-spin rounded-full border-[3px] border-secondaire border-t-primaire motion-reduce:animate-none"
        />
        <p className="text-sm font-medium text-texte">{message}</p>
      </div>
    </div>
  );
}
