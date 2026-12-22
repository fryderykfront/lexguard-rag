import type { Metadata } from "next";
import { LanguageProvider } from "@/components/LanguageProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "LexGuard — EU GDPR & AI Act Compliance RAG",
  description:
    "Citation-backed regulatory compliance auditing and grounded legal Q&A for EU GDPR and the EU AI Act.",
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("lexguard_theme");var t=(s==="dark"||s==="light")?s:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t;}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] font-sans antialiased selection:bg-[var(--btn-bg)] selection:text-[var(--btn-fg)]">
        <ThemeProvider>
          <LanguageProvider>{children}</LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
