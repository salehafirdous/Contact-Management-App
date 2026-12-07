import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/lib/auth/context";
import { ToastContainer } from "@/components/shared/toast-container";

export const metadata: Metadata = {
  title: "Contacts Manager — US Community CRM",
  description:
    "Role-based community contacts management application with hierarchical access control.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-[#F8FAFC] text-slate-900 antialiased">
        <AppProvider>
          {children}
          <ToastContainer />
        </AppProvider>
      </body>
    </html>
  );
}
