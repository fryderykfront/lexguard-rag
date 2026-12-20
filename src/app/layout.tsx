import type { Metadata } from "next";
import { LanguageProvider } from "@/components/LanguageProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "LexGuard — EU GDPR & AI Act Compliance RAG",
  description:
    "Citation-backed regulatory compliance auditing and grounded legal Q&A for EU GDPR and the EU AI Act.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F7F6F2] text-[#141413] font-sans antialiased selection:bg-[#141413] selection:text-[#F7F6F2]">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
