import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Outline to Deadlines",
  description: "Turn course outlines into a deadline list, a workload chart and a calendar file.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}