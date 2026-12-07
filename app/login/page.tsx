"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useApp } from "@/lib/auth/context";
import { getUserLocationLabel } from "@/lib/permissions";
import { formatRoleLabel } from "@/lib/utils/format";
import { LoginFormValues, loginSchema } from "@/lib/validation/schemas";
import {
  ArrowRight,
  Building2,
  Lock,
  ShieldCheck,
  UserCheck,
} from "lucide-react";

const FEATURED_DEMO_IDS = [
  "usr_country_male",
  "usr_state_tx_male",
  "usr_city_houston_male",
  "usr_zip_houston_male",
  "usr_country_female",
  "usr_city_houston_female",
  "usr_system_admin",
];

export default function LoginPage() {
  const {
    isHydrated,
    currentUser,
    users,
    loginWithCredentials,
    loginAsDemoUser,
  } = useApp();
  const router = useRouter();
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: "tariq.mahmood@communityusa.org",
      code: "DEMO2026",
    },
  });

  useEffect(() => {
    if (isHydrated && currentUser) {
      router.replace("/dashboard");
    }
  }, [isHydrated, currentUser, router]);

  const onSubmit = (values: LoginFormValues) => {
    setAuthError(null);
    const result = loginWithCredentials(values.identifier, values.code);
    if (!result.ok) {
      setAuthError(result.error ?? "Unable to sign in.");
      return;
    }
    router.push("/dashboard");
  };

  const handleDemoLogin = (userId: string) => {
    setAuthError(null);
    const result = loginAsDemoUser(userId);
    if (!result.ok) {
      setAuthError(result.error ?? "Unable to sign in.");
      return;
    }
    router.push("/dashboard");
  };

  const featuredUsers = FEATURED_DEMO_IDS.map((id) =>
    users.find((u) => u.id === id)
  ).filter((u): u is NonNullable<typeof u> => Boolean(u));

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-4xl">
        {/* Top Demo Indicator */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-900 text-white">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-base font-semibold text-slate-900">
                Contacts Manager
              </h1>
              <p className="text-xs text-slate-500">
                US Community Contacts & Hierarchy Portal
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
            <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
            Demo Environment · LocalStorage Auth
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Sign In Form */}
          <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-slate-900">
                Sign in to your account
              </h2>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Enter your email or US phone number with your demo access code.
                No real SMS/OTP is sent in this prototype.
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
              >
                {authError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label
                  htmlFor="identifier"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Email or Phone Number
                </label>
                <input
                  id="identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="name@communityusa.org or +1 713-555-0101"
                  {...register("identifier")}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
                {errors.identifier && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.identifier.message}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="code"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Password / Demo Code
                  </label>
                  <button
                    type="button"
                    onClick={() => setValue("code", "DEMO2026")}
                    className="text-[11px] font-medium text-blue-600 hover:underline"
                  >
                    Fill DEMO2026
                  </button>
                </div>
                <div className="relative">
                  <Lock className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="code"
                    type="password"
                    autoComplete="current-password"
                    placeholder="DEMO2026"
                    {...register("code")}
                    className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                {errors.code && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.code.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60 transition-colors"
              >
                <span>Sign In</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* Right: Demo Role Selector */}
          <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-slate-500" />
                  Quick Demo Account Selector
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select any role below to preview its exact geographical and
                  gender-group permissions.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {featuredUsers.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handleDemoLogin(u.id)}
                  className="group flex flex-col justify-between rounded-md border border-slate-200 bg-slate-50/50 p-3 text-left hover:border-blue-500 hover:bg-blue-50/30 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2 w-full">
                    <div>
                      <p className="text-xs font-semibold text-slate-900 group-hover:text-blue-700">
                        {formatRoleLabel(u.role)}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">{u.name}</p>
                    </div>
                    {u.role !== "system_admin" && (
                      <span
                        className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                          u.genderGroup === "Male"
                            ? "border-sky-200 bg-sky-50 text-sky-700"
                            : "border-violet-200 bg-violet-50 text-violet-700"
                        }`}
                      >
                        {u.genderGroup}
                      </span>
                    )}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="truncate">{getUserLocationLabel(u)}</span>
                    <span className="text-blue-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-2">
                      Enter →
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
