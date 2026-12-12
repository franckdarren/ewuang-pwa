import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { BarreOnglets } from "@/components/coquille/BarreOnglets";

export const metadata: Metadata = { title: { default: "Ma boutique", template: "%s · Ma boutique" }, robots: { index: false } };

/** Coquille de l'espace Boutique : en-tête sobre + 4 onglets. */
export default function LayoutBoutique({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <header className="sticky top-0 z-40 bg-primaire text-white" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4">
          <Link href="/boutique" aria-label="Ma boutique, accueil">
            <Image src="/logo.png" alt="" width={36} height={32} className="h-8 w-auto" priority />
          </Link>
          <p className="font-semibold">Ma boutique</p>
        </div>
      </header>
      <main
        className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 5.5rem)" }}
      >
        {children}
      </main>
      <BarreOnglets espace="boutique" />
    </div>
  );
}
