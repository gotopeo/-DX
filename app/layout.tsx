import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "施工体制台帳 作成ツール",
  description: "書類をアップロードするだけで施工体制台帳を自動生成",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body className="bg-gray-50 min-h-screen">{children}</body>
    </html>
  );
}
