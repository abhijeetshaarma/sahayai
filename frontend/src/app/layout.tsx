import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { PwaManager } from "@/components/PwaManager";

export const metadata: Metadata = {
  title: "SahayAI — Multilingual Government Scheme Assistant",
  description: "Discover Central and Odisha welfare schemes in English, Hindi, and Odia with deterministic eligibility checks and official document citations.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#059669",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <AuthProvider>
          <PwaManager />
          <Navbar />
          <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
