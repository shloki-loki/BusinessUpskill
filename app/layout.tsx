import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Newsreader } from "next/font/google";
import Shell from "@/components/Shell";
import { getCompetitionsFile } from "@/lib/data";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: { default: "Business Upskill", template: "%s · Business Upskill" },
  description:
    "Live, verified business, product and data competitions in India, with a desk to track them and proof of everything you complete.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f0e6" },
    { media: "(prefers-color-scheme: dark)", color: "#15130f" },
  ],
};

// Applies the saved Day/Night edition before first paint, so there is no flash.
const themeScript = `try{var t=localStorage.getItem("bu:theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  const file = getCompetitionsFile();
  const activeSources = file.sources.filter((s) => s.published > 0).length;
  return (
    <html lang="en-IN" className={`${newsreader.variable} ${plexSans.variable} ${plexMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Shell generatedAt={file.generatedAt} sourceCount={activeSources}>
          {children}
        </Shell>
      </body>
    </html>
  );
}
