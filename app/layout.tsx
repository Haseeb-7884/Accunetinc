import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Accunet Inc. | Web Development, Google Workspace, Cloud & VoIP",
  description:
    "Accunet Inc. is a Fremont, CA internet consulting company founded in 2001. Custom web development, Google Workspace, cloud computing on AWS, Google Cloud and Azure, and VoIP telephony.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
