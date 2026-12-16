import { Inter, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { siteUrl } from "./lib/site-url";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-serif",
});
const mono = JetBrains_Mono({ subsets: ["latin"], display: "swap", variable: "--font-mono" });

const description =
  "Arthur Hinton is a growth lead in Melbourne. Growth at InvestorHub, partner at Empty Labs, writer, long-distance runner and builder of small open-source tools.";

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Arthur Hinton · Growth, writing and things I've built", template: "%s · Arthur Hinton" },
  description,
  applicationName: "Arthur Hinton",
  authors: [{ name: "Arthur Hinton", url: siteUrl }],
  creator: "Arthur Hinton",
  keywords: ["Arthur Hinton", "growth", "InvestorHub", "Empty Labs", "Melbourne", "startups", "open source"],
  openGraph: {
    type: "website",
    locale: "en_AU",
    url: "/",
    siteName: "Arthur Hinton",
    title: "Arthur Hinton",
    description,
  },
  twitter: { card: "summary_large_image", title: "Arthur Hinton", description },
  robots: { index: true, follow: true },
};

export const viewport = { themeColor: "#d9d9d9" };

export default function RootLayout({ children }) {
  return (
    <html lang="en-AU" suppressHydrationWarning className={`${inter.variable} ${serif.variable} ${mono.variable}`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
