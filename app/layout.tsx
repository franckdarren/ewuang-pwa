import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { EnregistrementSW } from "@/components/pwa/EnregistrementSW";
import { AideInstallation } from "@/components/pwa/AideInstallation";
import { FournisseurSession } from "@/components/session/FournisseurSession";
import { ZoneToast } from "@/components/ui/Toast";
import "./globals.css";

// Police d'ewg (GoogleFonts.poppins). Auto-hébergée par next/font : aucun appel
// à Google depuis le téléphone, et seulement les graisses utilisées.
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Ewuang", template: "%s · Ewuang" },
  description: "La marketplace gabonaise : achetez et vendez près de chez vous.",
  applicationName: "Ewuang",
  appleWebApp: {
    capable: true,
    title: "Ewuang",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/icons/Icon-192.png",
    apple: "/icons/Icon-192.png",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#183356",
  width: "device-width",
  initialScale: 1,
  // Contenu sous l'encoche et la barre d'accueil iOS, compensé par les marges
  // `safe-area-inset` dans globals.css.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${poppins.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <FournisseurSession>{children}</FournisseurSession>
        <AideInstallation />
        <ZoneToast />
        <EnregistrementSW />
      </body>
    </html>
  );
}
