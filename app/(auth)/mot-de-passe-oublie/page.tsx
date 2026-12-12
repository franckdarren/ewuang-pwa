import type { Metadata } from "next";
import { BoutonRetourAuth } from "@/components/auth/TitreAuth";
import { FormulaireMotDePasseOublie } from "./FormulaireMotDePasseOublie";

export const metadata: Metadata = { title: "Mot de passe oublié" };

/** `ForgotPasswordScreen` d'ewg : « Mot de passe / oublié ? ». Le titre et l'accroche suivent l'état d'envoi. */
export default function PageMotDePasseOublie() {
  return (
    <>
      <div className="h-5" />
      <BoutonRetourAuth href="/login" />
      <div className="mt-6">
        <FormulaireMotDePasseOublie />
      </div>
    </>
  );
}
