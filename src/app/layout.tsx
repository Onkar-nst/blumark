import type { Metadata } from "next";
import { Barlow_Condensed, Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const condensed = Barlow_Condensed({
  variable: "--font-condensed",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.blumarkindustries.in"),
  title: {
    default: "Blumark Industries | Forklifts, Pallet Trucks & Stackers",
    template: "%s | Blumark Industries",
  },
  description:
    "Forklifts, pallet trucks, manual & electric stackers, order pickers and scissor work platforms. Based in Mumbai, supplying across India.",
  openGraph: {
    type: "website",
    siteName: "Blumark Industries",
    images: ["/images/site/hero-warehouse.webp"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${geist.variable} ${condensed.variable}`}>
      <body className="flex min-h-screen flex-col">{children}</body>
    </html>
  );
}
