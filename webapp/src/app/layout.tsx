import type { Metadata } from "next";
import "./globals.css";
import Providers from "@/components/Providers";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "DSA Practice Tracker",
  description: "Track your data-structures & algorithms practice across every problem set, in one place.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <Header />
          <main className="mx-auto max-w-[1500px] px-4 pb-24">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
