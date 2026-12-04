"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  BookOpen,
  CalendarDays,
  FileHeart,
  FileText,
  Home,
  Lock,
  Moon,
  Plus,
  Settings as SettingsIcon,
  Stethoscope,
  Sun,
  User,
  Utensils,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { BrandLogo } from "@/components/brand/brand-logo";
import { saveSettings } from "@/lib/db/repositories";
import { applyThemeToDocument } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { useAppBootstrap } from "@/hooks/use-app-bootstrap";
import { PwaRuntime } from "@/components/layout/pwa-runtime";
import { ErrorBanner, LoadingState } from "@/components/ui/states";
import { OnboardingFlow } from "@/features/onboarding/onboarding-flow";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: string;
  isPrimaryAction?: boolean;
}

const PRIMARY_TABS: NavItem[] = [
  { label: "Home", href: "/", icon: Home },
  { label: "Cycle", href: "/cycle", icon: CalendarDays, matchPrefix: "/cycle" },
  {
    label: "Log",
    href: "/log",
    icon: Plus,
    matchPrefix: "/log",
    isPrimaryAction: true,
  },
  {
    label: "Insights",
    href: "/insights",
    icon: BarChart3,
    matchPrefix: "/insights",
  },
  {
    label: "Profile",
    href: "/profile",
    icon: User,
    matchPrefix: "/profile",
  },
];

const DESKTOP_TRACK_LINKS: NavItem[] = [
  { label: "Symptoms", href: "/log/symptoms", icon: Stethoscope },
  { label: "Nutrition & Water", href: "/log/nutrition", icon: Utensils },
  { label: "Movement", href: "/log/activity", icon: Activity },
  { label: "Sleep", href: "/log/sleep", icon: Moon },
];

const DESKTOP_CARE_LINKS: NavItem[] = [
  { label: "Meal & Workout Plan", href: "/learn", icon: BookOpen },
  { label: "Health Records", href: "/profile/records", icon: FileHeart },
  { label: "Doctor Report", href: "/insights/report", icon: FileText },
  { label: "Settings & Backup", href: "/profile/settings", icon: SettingsIcon },
];

function isRouteActive(pathname: string, item: NavItem): boolean {
  if (item.href === "/") return pathname === "/";
  if (item.matchPrefix) return pathname.startsWith(item.matchPrefix);
  return pathname === item.href;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { profile, settings, isLoading, error } = useAppBootstrap();
  const [systemDark, setSystemDark] = React.useState(false);

  const themePref = settings?.theme ?? "system";
  const effectiveTheme: "light" | "dark" =
    themePref === "system" ? (systemDark ? "dark" : "light") : themePref;

  React.useEffect(() => {
    applyThemeToDocument(themePref);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const syncSystem = () => {
      setSystemDark(mq.matches);
      if (themePref === "system") applyThemeToDocument("system");
    };
    const frame = window.requestAnimationFrame(syncSystem);
    mq.addEventListener("change", syncSystem);
    return () => {
      window.cancelAnimationFrame(frame);
      mq.removeEventListener("change", syncSystem);
    };
  }, [themePref]);

  async function toggleQuickTheme() {
    const next = effectiveTheme === "dark" ? "light" : "dark";
    applyThemeToDocument(next);
    await saveSettings({ theme: next });
  }

  if (isLoading) {
    return (
      <div className="min-h-dvh bg-canvas">
        <PwaRuntime />
        <LoadingState label="Opening your private local records..." />
      </div>
    );
  }

  if (error || !profile || !settings) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4">
        <PwaRuntime />
        <ErrorBanner
          message={
            error ??
            "Local storage could not be initialized. Check that private browsing or storage restrictions are not blocking IndexedDB."
          }
        />
      </div>
    );
  }

  if (!profile.onboardingCompleted) {
    return (
      <div className="min-h-dvh bg-canvas">
        <PwaRuntime />
        <OnboardingFlow profile={profile} settings={settings} />
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-lavender-strong focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-on-accent"
      >
        Skip to main content
      </a>
      <PwaRuntime />

      <div className="flex min-h-dvh w-full">
        {/* Desktop Sidebar (distinct tonal layer, sticky full-height) */}
        <aside
          aria-label="Workspace navigation"
          className="print-hide hidden md:sticky md:top-0 md:flex md:h-dvh md:w-64 md:shrink-0 md:flex-col md:overflow-y-auto md:overscroll-contain md:border-r md:border-border-soft md:bg-sidebar md:px-3.5 md:py-5"
        >
          <Link href="/" className="mb-6 flex items-center gap-2.5 px-2">
            <BrandLogo size={38} />
            <div>
              <p className="text-base font-bold tracking-[-0.02em] text-ink leading-tight">
                {BRAND.name}
              </p>
              <p className="text-[11px] text-muted">{BRAND.subtitle}</p>
            </div>
          </Link>

          <nav aria-label="Primary sections" className="space-y-1">
            {PRIMARY_TABS.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors duration-150",
                    active
                      ? "bg-surface text-lavender-strong font-semibold border border-border-soft"
                      : "text-muted hover:bg-surface/65 hover:text-ink border border-transparent"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-5 space-y-4 border-t border-border-soft pt-4">
            <div>
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                Track
              </p>
              <nav aria-label="Trackers" className="space-y-0.5">
                {DESKTOP_TRACK_LINKS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-9 items-center gap-2.5 rounded-lg px-3 py-1.5 text-[13.5px] transition-colors duration-150",
                        active
                          ? "bg-surface text-lavender-strong font-semibold border border-border-soft"
                          : "text-muted hover:bg-surface/65 hover:text-ink border border-transparent"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div>
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                Plan &amp; Care
              </p>
              <nav aria-label="Plan and care tools" className="space-y-0.5">
                {DESKTOP_CARE_LINKS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-9 items-center gap-2.5 rounded-lg px-3 py-1.5 text-[13.5px] transition-colors duration-150",
                        active
                          ? "bg-surface text-lavender-strong font-semibold border border-border-soft"
                          : "text-muted hover:bg-surface/65 hover:text-ink border border-transparent"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>

          <div className="mt-auto space-y-2 pt-6">
            <button
              type="button"
              onClick={toggleQuickTheme}
              aria-label={`Switch to ${effectiveTheme === "dark" ? "light" : "dark"} mode`}
              className="flex min-h-10 w-full items-center justify-between rounded-xl border border-border-soft bg-surface px-3 py-2 text-xs font-medium text-ink hover:bg-subtle transition-colors duration-150 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                {effectiveTheme === "dark" ? (
                  <Sun className="h-3.5 w-3.5 text-lavender-strong" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-lavender-strong" />
                )}
                <span>{effectiveTheme === "dark" ? "Light mode" : "Dark mode"}</span>
              </span>
              <span className="text-[11px] text-muted capitalize">{themePref}</span>
            </button>
            <div className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-muted">
              <Lock className="h-3.5 w-3.5 text-lavender-strong shrink-0" />
              <span>Stored locally on this device</span>
            </div>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile Header */}
          <header className="print-hide safe-top sticky top-0 z-30 flex items-center justify-between border-b border-border-soft bg-canvas px-4 py-2.5 [contain:layout_style] md:hidden">
            <Link href="/" className="flex items-center gap-2">
              <BrandLogo size={32} />
              <div className="leading-tight">
                <span className="block text-sm font-bold tracking-[-0.015em] text-ink">
                  {BRAND.name}
                </span>
                <span className="block text-[10px] text-muted">
                  {BRAND.subtitle}
                </span>
              </div>
            </Link>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleQuickTheme}
                aria-label={`Switch to ${effectiveTheme === "dark" ? "light" : "dark"} mode`}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-subtle hover:text-ink cursor-pointer"
              >
                {effectiveTheme === "dark" ? (
                  <Sun className="h-5 w-5" />
                ) : (
                  <Moon className="h-5 w-5" />
                )}
              </button>
              <Link
                href="/profile/settings"
                aria-label="Open settings"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-subtle hover:text-ink"
              >
                <SettingsIcon className="h-5 w-5" />
              </Link>
            </div>
          </header>

          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-5 focus:outline-none md:px-8 md:pb-12 md:pt-8 lg:px-10"
          >
            {children}
          </main>
        </div>
      </div>

      {/* Mobile 5-Tab Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="print-hide safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border-soft bg-surface px-2 pt-1.5 [contain:layout_style] md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 items-end gap-1">
          {PRIMARY_TABS.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(pathname, item);

            if (item.isPrimaryAction) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className="flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold text-lavender-strong"
                >
                  <span
                    className={cn(
                      "flex h-11 w-11 items-center justify-center rounded-2xl shadow-sm transition-transform",
                      active
                        ? "bg-lavender-hover text-on-accent scale-105"
                        : "bg-lavender-strong text-on-accent"
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors",
                  active
                    ? "text-lavender-strong font-semibold"
                    : "text-muted hover:text-ink"
                )}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
