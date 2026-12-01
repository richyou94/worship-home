import type { Metadata, Viewport } from "next";
import { Noto_Sans_KR } from "next/font/google";
import "./globals.css";

// Noto Sans KR reads naturally in both Korean and English, matching the
// channel's bilingual worship content.
const notoSansKR = Noto_Sans_KR({
  variable: "--font-noto-sans-kr",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Worship Home",
  description:
    "We share moments of worship from our home. We hope this becomes a place where we can worship together.",
};

export const viewport: Viewport = {
  themeColor: "#faf6f3",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Defaults to English; the language switcher updates this on the client
    // when a visitor changes languages or returns with a saved preference.
    <html lang="en" className={`${notoSansKR.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
