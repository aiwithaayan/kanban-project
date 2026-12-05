import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kanban Board",
  description: "Single-board Kanban project workspace",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full bg-[#09090b] text-zinc-100 flex flex-col selection:bg-[#209dd7]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
