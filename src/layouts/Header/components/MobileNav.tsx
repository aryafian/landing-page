"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import NavDropdown from "./NavDropdown";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/config";
import { useAuth } from "@/contexts/AuthContext";
import { LogOut, User } from "lucide-react";

type MobileNavProps = {
  isOpen: boolean;
  setIsOpen: (value: boolean) => void;
};

export default function MobileNav({ isOpen, setIsOpen }: MobileNavProps) {
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const { user, isAuthenticated, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    if (window.confirm("Apakah Anda yakin ingin logout?")) {
      logout();
      setIsOpen(false);
      router.push("/login");
    }
  };

  return (
    <div
      className={cn(
        "md:hidden fixed inset-x-0 top-[60px] bg-black/95 backdrop-blur-lg border-t border-white/10 transition-all duration-300 overflow-hidden",
        isOpen ? "max-h-[calc(100vh-60px)] opacity-100" : "max-h-0 opacity-0"
      )}
    >
      <div
        className={cn(
          "container mx-auto px-3 py-4 flex flex-col gap-2 transition-all duration-300 overflow-y-auto",
          isOpen ? "translate-y-0" : "-translate-y-4"
        )}
      >
        <NavDropdown
          id="mobileProducts"
          label="Products"
          items={siteConfig.productItems}
          isMobile={true}
          activeDropdown={activeDropdown}
          setActiveDropdown={setActiveDropdown}
        />

        <NavDropdown
          id="mobileSolutions"
          label="Solutions"
          items={siteConfig.solutionItems}
          isMobile={true}
          activeDropdown={activeDropdown}
          setActiveDropdown={setActiveDropdown}
        />

        {siteConfig.navLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="py-2 px-2 border-b border-white/10 hover:bg-white/5 rounded-md transition-colors active:bg-white/10"
          >
            {link.label}
          </Link>
        ))}

        <div className="flex flex-col gap-2 pt-3">
          {isAuthenticated ? (
            <>
              <div className="flex items-center gap-2 text-white/80 py-2 px-3 bg-white/5 rounded-lg">
                <User className="w-4 h-4" />
                <span className="text-sm">{user?.email}</span>
              </div>
              <Button
                onClick={handleLogout}
                variant="outline"
                className="w-full border-white/20 text-white hover:bg-white/10 h-10 active:bg-white/20"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button
                  variant="outline"
                  className="w-full border-white/20 text-white hover:bg-white/10 h-10 active:bg-white/20"
                  onClick={() => setIsOpen(false)}
                >
                  Log in
                </Button>
              </Link>
              <Link href="/get-started">
                <Button 
                  className="w-full bg-gradient-to-r from-red-500 to-amber-500 hover:from-red-600 hover:to-amber-600 text-white border-0 h-10 shadow-lg shadow-amber-500/20 active:opacity-90"
                  onClick={() => setIsOpen(false)}
                >
                  Get Started
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
