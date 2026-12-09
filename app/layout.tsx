import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { OfflineBanner } from "@/components/pwa/offline-banner";
import { SwRegister } from "@/components/pwa/sw-register";
import { Providers } from "@/components/providers";
import "./globals.css";

// Body/UI text: Figtree. Headings, room numbers and figures: Bricolage Grotesque
// (approved by the owner, Dec 2026; see DESIGN.md).
const uiSans = Figtree({
  variable: "--font-ui-sans",
  subsets: ["latin"],
});

const displayFace = Bricolage_Grotesque({
  variable: "--font-display-face",
  subsets: ["latin"],
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: {
    default: "Lodge Manager",
    template: "%s · Lodge Manager",
  },
  description: "Lodge room and guest management",
  appleWebApp: {
    capable: true,
    title: "Lodge",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Light by default regardless of the phone's OS theme; ThemeColorSync updates it when the user picks dark.
  themeColor: "#faf8f3",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${uiSans.variable} ${displayFace.variable} h-full antialiased`}
    >
      <body className="bg-background text-foreground min-h-dvh font-sans antialiased">
        <Providers>
          <OfflineBanner />
          {children}
        </Providers>
        <SwRegister />
      </body>
    </html>
  );
}
