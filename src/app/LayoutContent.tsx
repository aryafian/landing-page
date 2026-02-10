"use client";

import { usePathname } from "next/navigation";
import { Header, Footer } from "@/layouts";
import { AuthProvider } from "@/contexts/AuthContext";

export function LayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hideFooter = pathname === "/get-started" || pathname === "/login" || pathname === "/register";

  return (
    <AuthProvider>
      <Header />
      <main>{children}</main>
      {!hideFooter && <Footer />}
    </AuthProvider>
  );
}
