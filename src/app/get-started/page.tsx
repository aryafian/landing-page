"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Check, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const packages = [
  {
    id: "1month",
    duration: "1 Bulan",
    price: "Rp 50.000",
    discount: null,
    description: "Akses penuh fitur",
  },
  {
    id: "3month",
    duration: "3 Bulan",
    price: "Rp 135.000",
    discount: "HEMAT 10%",
    description: "Akses penuh fitur",
  },
  {
    id: "6month",
    duration: "6 Bulan",
    price: "Rp 250.000",
    discount: "HEMAT 17%",
    description: "Akses penuh fitur",
  },
];

export default function GetStartedPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    whatsapp: "",
  });
  const [selectedPackage, setSelectedPackage] = useState("3month");
  const [showPassword, setShowPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const { login, isAuthenticated, user } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (!agreedToTerms) {
      setError("Anda harus menyetujui Syarat & Ketentuan");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("http://localhost:4000/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed");
      }

      // Use auth context and save additional data
      login(data.token, data.user);
      localStorage.setItem("selectedPackage", selectedPackage);
      localStorage.setItem("whatsapp", formData.whatsapp);

      // Redirect to payment or dashboard
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const handleProceedToPayment = () => {
    // Save selected package
    localStorage.setItem("selectedPackage", selectedPackage);
    
    // Redirect to payment or dashboard
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-black-900 to-slate-900 text-white py-20 px-4">
      <div className="max-w-7xl mx-auto">
        <div className={`grid ${isAuthenticated ? 'md:grid-cols-1 max-w-3xl mx-auto' : 'md:grid-cols-2'} gap-8`}>
          {/* Left Column - Registration Form (only show if not authenticated) */}
          {!isAuthenticated && (
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8">
              <h2 className="text-3xl font-bold mb-2">Daftar Akun Baru</h2>
              <p className="text-white/60 mb-8">
                Lengkapi data di bawah untuk membuat akun
              </p>

              <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="bg-red-500/10 border border-red-500/50 text-red-500 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              {/* Nama Lengkap */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium mb-2">
                  <span className="text-orange-500"></span> Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-transparent"
                  placeholder="Nama lengkap Anda"
                />
              </div>

              {/* Email */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium mb-2">
                  <span className="text-orange-500"></span> Email
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-transparent"
                  placeholder="nama@email.com"
                />
              </div>

              {/* Password */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium mb-2">
                  <span className="text-orange-500"></span> Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-transparent pr-12"
                    placeholder="Buat password Anda"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/60"
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>

              {/* WhatsApp */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium mb-2">
                  <span className="text-orange-500"></span> Nomor WhatsApp
                </label>
                <input
                  type="tel"
                  required
                  value={formData.whatsapp}
                  onChange={(e) =>
                    setFormData({ ...formData, whatsapp: e.target.value })
                  }
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-transparent"
                  placeholder="081999974614"
                />
              </div>

              {/* Terms Checkbox */}
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  id="terms"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-white/20 bg-white/5 text-orange-500 focus:ring-2 focus:ring-orange-500/50"
                />
                <label htmlFor="terms" className="text-sm text-white/80">
                  Saya menyetujui{" "}
                  <Link
                    href="/terms"
                    className="text-orange-500 hover:text-orange-400"
                  >
                    Syarat & Ketentuan
                  </Link>
                </label>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={loading || !agreedToTerms}
                className="w-full bg-gradient-to-r from-red-500 to-amber-500 hover:from-red-600 hover:to-amber-600 text-white border-0 shadow-lg shadow-amber-500/20 hover:shadow-amber-500/30 transition-shadow py-6 text-base font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  "Memproses..."
                ) : (
                  <>
                    <span className="mr-2"></span> Daftar dan Pilih Paket
                  </>
                )}
              </Button>

              {/* Login Link */}
              <div className="text-center">
                <p className="text-white/60 text-sm">
                  Sudah punya akun?{" "}
                  <Link
                    href="/login"
                    className="text-orange-500 hover:text-orange-400 font-medium"
                  >
                    Login disini
                  </Link>
                </p>
              </div>
            </form>
          </div>
          )}

          {/* Right Column - Package Selection */}
          <div className="space-y-6">

            {/* Package Selection */}
            <div>
              <h3 className="text-2xl font-bold mb-2">
                Pilih Paket Berlangganan
              </h3>
              <p className="text-white/60 mb-6">
                Pilih durasi berlangganan yang sesuai
              </p>

              <div className="space-y-4">
                {packages.map((pkg) => (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setSelectedPackage(pkg.id)}
                    className={`w-full p-4 rounded-xl border-2 transition-all text-left relative ${
                      selectedPackage === pkg.id
                        ? "border-orange-500 bg-orange-500/10"
                        : "border-white/10 bg-white/5 hover:border-white/20"
                    }`}
                  >
                    {pkg.discount && (
                      <div className="absolute -top-3 right-4 bg-amber-500 text-black text-xs font-bold px-3 py-1 rounded-full">
                        {pkg.discount}
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-lg">
                          {pkg.duration}
                        </div>
                        <div className="text-2xl font-bold text-orange-500">
                          {pkg.price}
                        </div>
                      </div>
                      {selectedPackage === pkg.id && (
                        <div className="w-6 h-6 rounded-full bg-orange-500 flex items-center justify-center">
                          <Check className="w-4 h-4 text-white" />
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-2 text-sm text-white/60">
                      <Check className="w-4 h-4 text-orange-500" />
                      {pkg.description}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Payment Method */}
            <div>
              <h3 className="text-xl font-bold mb-4">Metode Pembayaran</h3>
              <div className="p-4 rounded-xl border-2 border-orange-500 bg-orange-500/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-orange-500 rounded-lg flex items-center justify-center">
                    <span className="text-2xl">💳</span>
                  </div>
                  <div>
                    <div className="font-bold">QRIS [ ALL PAYMENT ]</div>
                    <div className="text-sm text-white/60">
                      All Payment Methods
                    </div>
                  </div>
                </div>
                <div className="w-6 h-6 rounded-full bg-orange-500 flex items-center justify-center">
                  <Check className="w-4 h-4 text-white" />
                </div>
              </div>
            </div>

            {/* Proceed to Payment Button (for authenticated users) */}
            {isAuthenticated && (
              <Button
                onClick={handleProceedToPayment}
                className="w-full bg-gradient-to-r from-red-500 to-amber-500 hover:from-red-600 hover:to-amber-600 text-white border-0 shadow-lg shadow-amber-500/20 hover:shadow-amber-500/30 transition-shadow py-6 text-base font-semibold"
              >
                Lanjutkan ke Pembayaran
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
