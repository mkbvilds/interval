import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const display = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["500", "700", "800"],
});

export const metadata: Metadata = {
  title: { default: "Interval", template: "%s · Interval" },
  description: "Your private film library.",
};

export const viewport: Viewport = { themeColor: "#09090a", colorScheme: "dark" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // The Mac app identifies itself so pages can leave room for the window buttons.
  const desktop = (await headers()).get("user-agent")?.includes("IntervalDesktop") ?? false;
  return (
    <html lang="en" className={`${geist.variable} ${display.variable} antialiased ${desktop ? "desktop" : ""}`}>
      <body className="min-h-dvh bg-bg font-sans text-fg">{children}</body>
    </html>
  );
}
