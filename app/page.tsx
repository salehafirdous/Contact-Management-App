"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/auth/context";

export default function HomePage() {
  const { isHydrated, currentUser } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!isHydrated) return;
    if (currentUser) {
      router.replace("/dashboard");
    } else {
      router.replace("/login");
    }
  }, [isHydrated, currentUser, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-300 border-t-slate-800" />
    </div>
  );
}
