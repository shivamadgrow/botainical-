import type { Metadata } from "next";
import { Figtree, Fredoka } from "next/font/google";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  ),
  title: {
    default: "Cozy Greenery | Delhi NCR Plant & Nursery Marketplace",
    template: "%s | Cozy Greenery",
  },
  description:
    "Cozy Greenery curates beautiful and easy-to-care-for indoor & outdoor plants from our flagship nursery and verified Delhi NCR partner nurseries.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "Cozy Greenery",
    title: "Cozy Greenery | Bring Nature's Beauty into your Home",
    description:
      "Shop nursery-grown plants, pots, and care essentials delivered across serviceable Delhi NCR pincodes.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${figtree.variable} ${fredoka.variable} h-full scroll-smooth antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-[#17210F]">
        {children}
      </body>
    </html>
  );
}
