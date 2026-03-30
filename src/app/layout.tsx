import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "待办清单",
  description: "简洁高效的待办事项管理应用，帮助你管理日常任务和目标。",
  keywords: ["待办清单", "Todo", "任务管理", "Next.js", "TypeScript", "Tailwind CSS"],
  authors: [{ name: "Todo List Team" }],
  icons: {
    icon: "/todo-icon.svg",
  },
  openGraph: {
    title: "待办清单",
    description: "简洁高效的待办事项管理应用",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "待办清单",
    description: "简洁高效的待办事项管理应用",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
