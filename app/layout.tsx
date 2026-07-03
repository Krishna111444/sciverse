import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SciVerse — Learn science by playing it",
  description:
    "Four science games, one platform. Command the immune system, wire neurons, evolve creatures, and race through the periodic table.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
