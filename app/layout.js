import "./globals.css";

export const metadata = {
  title: "やることリスト",
  description: "シンプルで使いやすい ToDo リスト",
};

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#020617" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="min-h-full pb-44">{children}</body>
    </html>
  );
}
