import type { Metadata } from "next";
import { Manrope, Sora } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Expense Tracker | MyRiskExp",
  description:
    "Bilingual (EN/ES) personal expense tracker. Data stays in your browser. Engineering project by MyRiskExp, built with AI assistance under human review.",
  authors: [{ name: "David Medina Gutiérrez", url: "https://github.com/myriskexp" }],
  openGraph: {
    title: "Expense Tracker | MyRiskExp",
    description:
      "Bilingual (EN/ES) expense tracker that keeps all data in your browser.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${manrope.variable} ${sora.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
