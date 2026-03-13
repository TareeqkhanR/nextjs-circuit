import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CircuitLab 3D — Electronics Simulator",
  description: "Interactive 3D electronics experiment simulator for students",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=DM+Sans:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-bg text-white font-sans antialiased overflow-hidden">
        {children}
      </body>
    </html>
  );
}
