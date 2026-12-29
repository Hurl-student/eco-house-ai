import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./sarang.css";

const sans = localFont({ src: "./fonts/PretendardVariable.woff2", weight: "45 920", variable: "--font-pretendard", display: "block" });
const mono = localFont({
  src: [
    { path: "./fonts/jetbrains-mono-400.woff2", weight: "400" },
    { path: "./fonts/jetbrains-mono-700.woff2", weight: "700" },
  ],
  variable: "--font-jetbrains", display: "block",
});

export const metadata: Metadata = {
  title: "친환경 주택과 AI 워크플로우",
  description: "전 생애주기 환경영향 저감 전략: 패시브 · 액티브 · AI",
};
export const viewport: Viewport = { themeColor: "#2C5F2D" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
