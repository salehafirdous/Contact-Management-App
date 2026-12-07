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
  Mail,
  MapPin,
  Shield,
  ShieldCheck,
  Sparkles,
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

  const maleUsers = featuredUsers.filter(
    (u) => u.role !== "system_admin" && u.genderGroup === "Male"
  );
  const femaleUsers = featuredUsers.filter(
    (u) => u.role !== "system_admin" && u.genderGroup === "Female"
  );
  const adminUsers = featuredUsers.filter((u) => u.role === "system_admin");

  return (
    <div className="min-h-screen flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column: Brand + Sign-In Card */}
          <div className="lg:col-span-5 rounded-2xl skeuo-card p-6 sm:p-7 flex flex-col justify-between">
            <div>
              {/* Brand Header */}
              <div className="flex items-center justify-between gap-2 pb-5 border-b border-slate-200/70">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl skeuo-btn-primary">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h1 className="text-base font-semibold tracking-tight text-slate-900">
                      Contacts Manager
                    </h1>
                    <p className="text-[11px] text-slate-500">
                      US Community CRM Portal
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-gradient-to-b from-amber-50 to-amber-100/80 px-2.5 py-0.5 text-[10px] font-semibold text-amber-900 shadow-xs">
                  <ShieldCheck className="h-3 w-3 text-amber-600" />
                  Demo
                </span>
              </div>

              <div className="mt-5 mb-5">
                <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                  Welcome back
                </h2>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  Sign in with your email or US phone number and demo access
                  code. No real SMS/OTP is sent in this prototype.
                </p>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
                >
                  {authError}
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <label
                    htmlFor="identifier"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Email or Phone Number
                  </label>
                  <div className="relative">
                    <Mail className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="identifier"
                      type="text"
                      autoComplete="username"
                      placeholder="name@communityusa.org or +1 713-555-0101"
                      {...register("identifier")}
                      className="w-full rounded-xl skeuo-input pl-9 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                  {errors.identifier && (
                    <p className="mt-1 text-xs text-rose-600">
                      {errors.identifier.message}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="code"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Password / Demo Code
                    </label>
                    <button
                      type="button"
                      onClick={() => setValue("code", "DEMO2026")}
                      className="text-[11px] font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
                    >
                      Fill DEMO2026
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="code"
                      type="password"
                      autoComplete="current-password"
                      placeholder="DEMO2026"
                      {...register("code")}
                      className="w-full rounded-xl skeuo-input pl-9 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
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
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl skeuo-btn-primary px-4 py-2.5 text-sm font-medium disabled:opacity-60"
                >
                  <span>Sign In</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200/70 flex items-center justify-between text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                LocalStorage Session
              </span>
              <span>Gender & Scope Isolated</span>
            </div>
          </div>

          {/* Right Column: Grouped Demo Role Showcase */}
          <div className="lg:col-span-7 rounded-2xl skeuo-surface p-6 sm:p-7 flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-indigo-600" />
                    Quick Demo Account Selector
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Select any role below to preview its exact geographical and
                    gender-group permissions.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {/* Male Group */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="h-2 w-2 rounded-full bg-sky-500" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Male Group Hierarchy
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {maleUsers.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => handleDemoLogin(u.id)}
                        className="group flex flex-col justify-between rounded-xl skeuo-card-interactive p-3 text-left"
                      >
                        <div className="flex items-start justify-between gap-2 w-full">
                          <div>
                            <p className="text-xs font-semibold text-slate-900 group-hover:text-indigo-700">
                              {formatRoleLabel(u.role)}
                            </p>
                            <p className="text-xs text-slate-600 mt-0.5">
                              {u.name}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-md border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700">
                            {u.genderGroup}
                          </span>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                            {getUserLocationLabel(u)}
                          </span>
                          <span className="text-indigo-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-2">
                            Enter →
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Female Group */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="h-2 w-2 rounded-full bg-violet-500" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Female Group Hierarchy
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {femaleUsers.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => handleDemoLogin(u.id)}
                        className="group flex flex-col justify-between rounded-xl skeuo-card-interactive p-3 text-left"
                      >
                        <div className="flex items-start justify-between gap-2 w-full">
                          <div>
                            <p className="text-xs font-semibold text-slate-900 group-hover:text-indigo-700">
                              {formatRoleLabel(u.role)}
                            </p>
                            <p className="text-xs text-slate-600 mt-0.5">
                              {u.name}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-md border border-violet-200 bg-violet-50 px-1.5 py-0.5 text-[10px] font-medium text-violet-700">
                            {u.genderGroup}
                          </span>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                            {getUserLocationLabel(u)}
                          </span>
                          <span className="text-indigo-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-2">
                            Enter →
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Platform Admin */}
                {adminUsers.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="h-2 w-2 rounded-full bg-amber-500" />
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Technical Administration
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2.5">
                      {adminUsers.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => handleDemoLogin(u.id)}
                          className="group flex items-center justify-between rounded-xl skeuo-card-interactive p-3 text-left"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-700 skeuo-icon-well">
                              <Shield className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-slate-900 group-hover:text-indigo-700">
                                {formatRoleLabel(u.role)} · {u.name}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {getUserLocationLabel(u)} (User & Audit Access Only)
                              </p>
                            </div>
                          </div>
                          <span className="text-xs text-indigo-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-2">
                            Enter →
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
