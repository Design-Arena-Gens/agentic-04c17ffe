import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "n8n Video Chatbot",
  description: "AI chatbot for video grabbing with n8n workflow integration",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
