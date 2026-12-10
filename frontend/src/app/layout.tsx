import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { Navbar } from "@/components/Navbar";
import { PwaManager } from "@/components/PwaManager";

export const metadata: Metadata = {
  title: "SahayAI — Pan-India 23-Language Scheme Finder",
  description:
    "Discover Central, State & UT welfare schemes across all 22 Eighth Schedule languages + English with deterministic eligibility rules and official .gov.in document citations.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#059669",
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var t = localStorage.getItem('sahayai-theme');
    if (t !== 'dark' && t !== 'light') {
      t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.dataset.theme = t;
    if (t === 'dark') document.documentElement.classList.add('dark');
    var f = localStorage.getItem('sahayai-font-scale');
    if (f === 'sm') document.documentElement.style.fontSize = '14px';
    else if (f === 'lg') document.documentElement.style.fontSize = '18px';
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased">
        <ThemeProvider>
          <AuthProvider>
            <PwaManager />
            <Navbar />
            <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
