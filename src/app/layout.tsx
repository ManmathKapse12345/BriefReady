import type { Metadata } from "next";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./globals.css";

const description =
  "Paste a vague client request. Get a draft brief where every line is the client's own words, plus what is unclear, what is missing and the questions to ask.";

export const metadata: Metadata = {
  metadataBase: new URL("https://briefready-chi-opal.vercel.app"),
  title: "BriefReady: turn a vague request into a draft brief",
  description,
  openGraph: { title: "BriefReady", description, type: "website", url: "/" },
  twitter: { card: "summary", title: "BriefReady", description },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
