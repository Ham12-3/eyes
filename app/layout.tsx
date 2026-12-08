import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "./globals.css";
export const metadata: Metadata = {
  title: "IRIS — Interactive Anatomy Atlas",
  description:
    "Explore the architecture of human vision in an interactive three-dimensional eye atlas.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-GB"
      className={GeistSans.variable + " " + GeistMono.variable}
    >
      <body>{children}</body>
    </html>
  );
}
