"use client";

/** Boîte de confirmation (AlertDialog Material d'ewg) : titre, texte, « Annuler » / action en rouge. */
export function Confirmation({
  titre,
  texte,
  action,
  onAnnuler,
  onConfirmer,
}: {
  titre: string;
  texte: string;
  action: string;
  onAnnuler: () => void;
  onConfirmer: () => void;
}) {
  return (
    <div role="alertdialog" aria-modal="true" aria-labelledby="confirmation-titre" className="fondu-phase fixed inset-0 z-60 flex items-center justify-center bg-black/54 px-10">
      <div className="w-full max-w-sm rounded-[28px] bg-white p-6">
        <h2 id="confirmation-titre" className="text-ewg-xxl font-semibold text-primaire">
          {titre}
        </h2>
        <p className="mt-4 text-ewg-base text-texte-secondaire">{texte}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onAnnuler} className="rounded-full px-4 py-2.5 text-ewg-base font-semibold text-primaire hover:bg-primaire/5">
            Annuler
          </button>
          <button type="button" onClick={onConfirmer} className="rounded-full px-4 py-2.5 text-ewg-base font-semibold text-erreur hover:bg-erreur/5">
            {action}
          </button>
        </div>
      </div>
    </div>
  );
}
