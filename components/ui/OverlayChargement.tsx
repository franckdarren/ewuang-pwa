/**
 * `LoadingDialog` d'ewg (ewuang_core/components/loading_dialog.dart), affiché
 * pendant chaque action : voile noir 54 %, carte blanche arrondie 20, cercle
 * pulsant (`SpinKitPulse`) dans une pastille, message 18/600, puis la pilule
 * « Veuillez patienter » et ses trois points (`SpinKitThreeBounce`).
 */
export function OverlayChargement({ message, sousTitre }: { message: string; sousTitre?: string }) {
  return (
    <div role="status" aria-live="polite" className="fondu-phase fixed inset-0 z-60 flex items-center justify-center bg-black/54 px-8">
      <div className="flex w-full max-w-xs flex-col items-center rounded-[20px] bg-white p-8 text-center shadow-[0_0_20px_rgb(24_51_86/0.1)]">
        <span className="flex rounded-full bg-primaire/10 p-4">
          <span className="relative block h-15 w-15">
            <span className="spin-pulse absolute inset-0 rounded-full bg-primaire" />
          </span>
        </span>
        <p className="mt-6 text-ewg-xl font-semibold text-primaire">{message}</p>
        {sousTitre && <p className="mt-2 text-ewg-base text-texte-secondaire">{sousTitre}</p>}
        <span className="mt-4 flex items-center gap-2 rounded-[20px] bg-secondaire/10 px-4 py-2">
          <span aria-hidden className="flex items-center gap-0.5">
            {[0, 1, 2].map((i) => (
              <span key={i} className="spin-rebond block h-1.5 w-1.5 rounded-full bg-secondaire" style={{ animationDelay: `${(i - 2) * 0.16}s` }} />
            ))}
          </span>
          <span className="text-ewg-sm font-medium text-secondaire">Veuillez patienter</span>
        </span>
      </div>
    </div>
  );
}
