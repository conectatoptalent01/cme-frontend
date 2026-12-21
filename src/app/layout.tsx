import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import RegisterServiceWorker from "../../components/pwa/RegisterServiceWorker";
import InstallPrompt from "../../components/pwa/InstallPrompt";

const inter = Inter({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CME",
  description: "Una plataforma para conectarte",
  applicationName: "CME",
  appleWebApp: {
    capable: true,
    title: "CME",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#152048",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={inter.className}>
        {children}
        <InstallPrompt />
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
