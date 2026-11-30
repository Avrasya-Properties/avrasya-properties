import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Heart, Menu, MessageSquare, X } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { type SupportedCurrency } from "@/data/properties";
import { useCurrency, useShortlist } from "@/hooks/usePreferences";
import { useLiveContact } from "@/hooks/useLiveContact";
import { useLanguage } from "@/hooks/useLanguage";
import { useTheme } from "@/hooks/useTheme";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeToggle } from "./ThemeToggle";
import { Magnetic } from "./Motion";
import { useSiteSettings } from "@/admin/store";
import { sanitizeSafeUrl } from "@/lib/security";
import { PLACEHOLDER_IMAGES, resolvePlaceholderSrc } from "@/data/placeholders";
import { PageIdentityLineArt } from "./PageIdentityLineArt";
import { AnnouncementTicker } from "./AnnouncementTicker";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export function Logo({
  className = "h-10",
  variant = "auto",
}: {
  className?: string;
  variant?: "auto" | "light" | "dark";
}) {
  const { isDark } = useTheme();
  const isLight = variant === "light" || (variant === "auto" && isDark);
  const settings = useSiteSettings();
  const configuredLight = settings?.websiteDesign?.["logoLight"];
  const configuredDark = settings?.websiteDesign?.["logoDark"];
  const lightLogoSrc =
    configuredLight &&
    configuredLight !== "/images/avrasya-logo.svg" &&
    configuredLight !== "/images/avrasya-logo-white.svg" &&
    configuredLight !== "/images/avrasya-logo.png"
      ? configuredLight
      : "/images/avrasya-logo-pure-white.svg";
  const darkLogoSrc = configuredDark || "/images/avrasya-logo.svg";

  return (
    <img
      src={isLight ? lightLogoSrc : darkLogoSrc}
      data-theme-logo-light={variant === "auto" ? lightLogoSrc : undefined}
      data-theme-logo-dark={variant === "auto" ? darkLogoSrc : undefined}
      alt="Avrasya Properties Group"
      className={`w-auto shrink-0 select-none object-contain ${className}`}
    />
  );
}

export function Header() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [currency, setCurrency] = useCurrency();
  const { count: shortlistCount } = useShortlist();
  const contact = useLiveContact();
  const { t, locale } = useLanguage();
  const settings = useSiteSettings();
  const isHome = pathname === "/";

  const translateDefaultNavLabel = (href: string, label: string) => {
    if (locale === "en") return label;
    const defaultByHref: Record<string, { expected: string[]; value: string }> = {
      "/": { expected: ["Home"], value: t.nav.home },
      "/properties": { expected: ["Properties", "Offers & Projects"], value: t.nav.properties },
      "/locations": { expected: ["Locations", "Destinations"], value: t.chrome.navLocations },
      "/services": { expected: ["Services"], value: t.nav.services },
      "/citizenship": { expected: ["Citizenship"], value: t.nav.citizenship },
      "/why-turkiye": { expected: ["Why Türkiye", "Why Turkey"], value: t.nav.whyTurkiye },
      "/calculator": { expected: ["Calculator"], value: t.nav.calculator },
      "/about": { expected: ["About", "About Us"], value: t.nav.about },
      "/contact": { expected: ["Contact"], value: t.nav.contact },
    };
    const match = defaultByHref[href];
    if (match && match.expected.includes(label.trim())) {
      return match.value;
    }
    return label;
  };

  const dynamicNavItems = useMemo(() => {
    let rawItems = settings?.navigationItems;
    if (!rawItems && typeof settings?.websiteDesign?.["navigation"] === "string") {
      try {
        const parsed = JSON.parse(settings.websiteDesign["navigation"]);
        if (Array.isArray(parsed)) rawItems = parsed;
      } catch {
        /* intentionally ignored */
      }
    }
    if (Array.isArray(rawItems) && rawItems.length > 0) {
      return [...rawItems]
        .filter((item) => item.is_visible !== false)
        .sort((a, b) => (a.order || 0) - (b.order || 0))
        .map((item) => ({
          to: item.href,
          label: translateDefaultNavLabel(item.href, item.label),
        }));
    }
    return [
      { to: "/", label: t.nav.home || "Home" },
      { to: "/properties", label: t.nav.properties },
      { to: "/locations", label: t.chrome.navLocations },
      { to: "/services", label: t.nav.services },
      { to: "/citizenship", label: t.nav.citizenship },
      { to: "/why-turkiye", label: t.nav.whyTurkiye },
      { to: "/calculator", label: t.nav.calculator },
      { to: "/about", label: t.nav.about },
    ];
  }, [settings?.navigationItems, settings?.websiteDesign?.["navigation"], t, locale]);

  const ctaConfig = useMemo(() => {
    const rawCta = settings?.headerCta;
    if (rawCta) {
      const trimmed = rawCta.label?.trim() || "";
      const localizedLabel =
        locale !== "en"
          ? !trimmed || trimmed === "Contact"
            ? t.nav.contact
            : trimmed === "Book Consultation"
              ? t.nav.bookConsultation
              : rawCta.label
          : rawCta.label;
      return {
        ...rawCta,
        label: localizedLabel,
      };
    }
    return {
      label: t.nav.contact || "Contact",
      href: "/contact",
      is_visible: true,
    };
  }, [settings.headerCta, t, locale]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 96);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Prevent background scroll and trap keyboard when mobile navigation drawer is open
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    if (open) {
      window.addEventListener("keydown", onKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      <AnnouncementTicker settings={settings} />
      <header
        data-ink-live
        className="sticky top-0 z-[1001] border-b border-[#DEE0DD] bg-[#F7F6F2]/95"
        style={{ fontFamily: "var(--font-sans)" }}
      >
        <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-2 px-4 sm:px-6 xl:gap-3">
          {/* Original Avrasya Logo Left */}
          <Link
            to="/"
            aria-label="Avrasya Properties — Home"
            className="inline-flex min-h-11 shrink-0 items-center no-underline"
          >
            <Logo
              className="h-8 max-w-[132px] sm:h-9 xl:max-w-[148px] 2xl:h-10 2xl:max-w-none"
              variant="auto"
            />
          </Link>

          {/* Primary desktop navigation */}
          <nav
            aria-label="Primary"
            className="hidden min-w-0 items-center gap-0.5 xl:flex 2xl:gap-1"
          >
            {dynamicNavItems.map((item) => {
              const active =
                item.to === "/"
                  ? pathname === "/"
                  : pathname === item.to || pathname.startsWith(`${item.to}/`);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  data-nav-link
                  className={`group relative overflow-hidden rounded-full px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap no-underline 2xl:px-3 2xl:text-[13px] ${
                    active
                      ? "bg-[#163038] text-white shadow-xs"
                      : "text-[#163038] hover:bg-[#163038]/8"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Utilities & Contact Pill */}
          <div className="hidden shrink-0 items-center gap-1.5 xl:flex 2xl:gap-2">
            <ThemeToggle variant="navbar" />
            <LanguageSwitcher variant="navbar" />

            <div className="relative flex items-center">
              <select
                aria-label={t.nav.displayCurrency}
                value={currency}
                onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
                className="cursor-pointer appearance-none rounded-full border border-[#163038]/15 bg-transparent py-1.5 pe-5 ps-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#163038] hover:border-[#163038] focus:outline-none"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="TRY">TRY (₺)</option>
              </select>
              <span className="pointer-events-none absolute end-2 text-[8px] text-[#5C6F73]">
                ▼
              </span>
            </div>

            <Link
              to="/properties"
              search={{ savedOnly: true }}
              title={t.nav.viewShortlist}
              className="relative flex items-center gap-1 rounded-full border border-[#163038]/15 px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.1em] whitespace-nowrap text-[#163038] no-underline hover:border-[#163038]"
            >
              <Heart
                className={`h-3.5 w-3.5 shrink-0 ${
                  shortlistCount > 0 ? "fill-[#C5A059] text-[#C5A059]" : ""
                }`}
              />
              <span>{t.nav.saved}</span>
              {shortlistCount > 0 && (
                <span className="font-bold text-[#C5A059]">{shortlistCount}</span>
              )}
            </Link>

            {ctaConfig.is_visible !== false && (
              <Link
                to={ctaConfig.href || "/contact"}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#163038] bg-[#163038] px-3.5 py-1.5 text-[12px] font-medium whitespace-nowrap text-white no-underline shadow-xs hover:bg-[#10785F]"
              >
                <span>{ctaConfig.label || t.nav.contact}</span>
                <span aria-hidden="true" className="rtl:rotate-180">
                  →
                </span>
              </Link>
            )}
          </div>

          {/* Mobile Hamburger Trigger */}
          <div className="flex shrink-0 items-center gap-1.5 xl:hidden">
            <ThemeToggle variant="compact" />
            <LanguageSwitcher variant="compact" />
            <button
              type="button"
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
              onClick={() => setOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#163038]/15 bg-white text-[#163038] dark:border-[#C5A059]/35 dark:bg-[#112228] dark:text-[#F4F2ED]"
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen Accessible Mobile Navigation Drawer Overlay (< xl)
          Rendered as a sibling of <header> so <header>'s does not
          create a 72px containing block for `position: fixed; inset: 0`. */}
      {open && (
        <div
          id="mobile-nav"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation Drawer"
          style={{ fontFamily: '"Geist", "Inter", sans-serif' }}
          className="fixed inset-0 z-[100] flex h-dvh flex-col justify-between overflow-y-auto bg-[#163038] px-6 py-6 text-white xl:hidden"
        >
          {/* Drawer Top Header */}
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <Link
              to="/"
              onClick={() => setOpen(false)}
              aria-label="Avrasya Properties — Home"
              className="inline-flex items-center no-underline"
            >
              <Logo className="h-8 max-w-[140px]" variant="light" />
            </Link>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t.nav.closeMenu || "Close navigation"}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white hover:text-[#163038] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Drawer Nav Links List */}
          <nav
            aria-label="Mobile Navigation Links"
            className="flex flex-col gap-1.5 py-4 overflow-y-auto"
          >
            {dynamicNavItems.map((item, idx) => {
              const active =
                item.to === "/"
                  ? pathname === "/"
                  : pathname === item.to || pathname.startsWith(`${item.to}/`);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-between rounded-xl px-4 py-3 text-lg font-light tracking-wide no-underline transition-colors ${
                    active
                      ? "bg-white/15 text-white font-normal"
                      : "text-white/95 hover:bg-white/10 active:bg-white/15"
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="text-xs text-white/40 font-mono">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Drawer Footer with Theme, Language, Currency & Direct Contacts */}
          <div className="border-t border-white/10 pt-4 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-widest text-[#C5A059]">
                {t.chrome.themeLabel}
              </span>
              <ThemeToggle variant="mobile" />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-widest text-[#C5A059]">
                {t.nav.language}
              </span>
              <LanguageSwitcher variant="navbar" />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-widest text-[#C5A059]">
                {t.chrome.currencyLabel}
              </span>
              <select
                aria-label={t.nav.displayCurrency}
                value={currency}
                onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
                className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-white cursor-pointer"
              >
                <option value="USD" className="text-neutral-900">
                  USD ($)
                </option>
                <option value="EUR" className="text-neutral-900">
                  EUR (€)
                </option>
                <option value="GBP" className="text-neutral-900">
                  GBP (£)
                </option>
                <option value="TRY" className="text-neutral-900">
                  TRY (₺)
                </option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <a
                href={contact.whatsapp}
                target="_blank"
                rel="noreferrer"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#10785F] py-2.5 text-xs font-semibold text-white no-underline transition-colors hover:bg-[#0c5d49]"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>{t.nav.whatsApp}</span>
              </a>

              {ctaConfig.is_visible !== false && (
                <Link
                  to={ctaConfig.href || "/contact"}
                  onClick={() => setOpen(false)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 py-2.5 text-xs font-medium text-white no-underline transition-colors hover:bg-white hover:text-[#163038]"
                >
                  <span>{ctaConfig.label || t.nav.bookConsultation || t.nav.contact}</span>
                  <span>→</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Section 5 – Footer (Recreated from Reference Image 5 — Bildora Pre-Footer CTA + Dark Footer)
 */
export function Footer() {
  const { t, locale } = useLanguage();
  const contact = useLiveContact();
  const settings = useSiteSettings();

  const footerSettings = useMemo(() => {
    let raw = settings?.footerSettings;
    if (!raw && typeof settings?.websiteDesign?.["footer"] === "string") {
      try {
        const parsed = JSON.parse(settings.websiteDesign["footer"]);
        if (parsed && typeof parsed === "object") raw = parsed;
      } catch {
        /* intentionally ignored */
      }
    }
    return raw;
  }, [settings?.footerSettings, settings?.websiteDesign?.["footer"]]);

  const designFooterNote =
    typeof settings?.websiteDesign?.["footerNote"] === "string"
      ? settings.websiteDesign["footerNote"].trim()
      : "";
  const settingsFooterNote =
    typeof footerSettings?.note === "string" ? footerSettings.note.trim() : "";
  const rawFooterNote =
    designFooterNote && designFooterNote !== "Built to last. Delivered with precision."
      ? designFooterNote
      : settingsFooterNote || designFooterNote;
  const isDefaultFooterNote =
    !rawFooterNote ||
    rawFooterNote.replace(/\s+/g, " ").trim() === "Built to last. Delivered with precision.";
  const footerNote =
    locale !== "en" && isDefaultFooterNote
      ? t.chrome.footerTagline
      : rawFooterNote || t.chrome.footerTagline;

  const rawFooterImage =
    typeof settings?.websiteDesign?.["footerImage"] === "string"
      ? settings.websiteDesign["footerImage"].trim()
      : "";
  const footerImageSrc =
    rawFooterImage && (rawFooterImage.startsWith("data:image/") || sanitizeSafeUrl(rawFooterImage))
      ? rawFooterImage
      : "";

  const rawCopyright = footerSettings?.copyrightText;
  const isDefaultCopyright =
    !rawCopyright ||
    rawCopyright.includes("Avrasya Properties Group — Luxury Real Estate & Advisory");
  const copyrightText =
    locale !== "en" && isDefaultCopyright
      ? `© ${new Date().getFullYear()} ${contact.company} — ${t.chrome.footerCopyright}`
      : rawCopyright ||
        `© ${new Date().getFullYear()} ${contact.company} — ${t.chrome.footerCopyright}`;

  const footerEmail = footerSettings?.contactOverrides?.email || contact.email;
  const footerPhone = footerSettings?.contactOverrides?.phone || contact.phone;
  const footerAddress = footerSettings?.contactOverrides?.address || contact.address;

  const footerColumns = useMemo(() => {
    const translateFooterLink = (href: string, label: string) => {
      if (locale === "en") return label;
      const map: Record<string, { expected: string[]; value: string }> = {
        "/": { expected: ["Home"], value: t.nav.home },
        "/about": { expected: ["About", "About Us"], value: t.nav.about },
        "/services": { expected: ["Services"], value: t.nav.services },
        "/properties": { expected: ["Properties", "Offers & Projects"], value: t.nav.properties },
        "/locations": { expected: ["Locations"], value: t.chrome.navLocations },
        "/citizenship": { expected: ["Citizenship"], value: t.nav.citizenship },
        "/why-turkiye": {
          expected: ["Why Türkiye", "Why Turkey", "Locations"],
          value: t.nav.whyTurkiye,
        },
        "/contact": { expected: ["Contact"], value: t.nav.contact },
        "/calculator": { expected: ["Calculator"], value: t.nav.calculator },
      };
      const entry = map[href];
      return entry && entry.expected.includes(label.trim()) ? entry.value : label;
    };

    const translateColTitle = (title: string) => {
      if (locale === "en") return title;
      if (title.trim() === "Quick Links" || title.trim() === "Quick Link") {
        return t.chrome.quickLinksTitle;
      }
      if (title.trim() === "Explore") {
        return t.chrome.exploreTitle;
      }
      return title;
    };

    if (Array.isArray(footerSettings?.columns) && footerSettings.columns.length > 0) {
      return footerSettings.columns.map(
        (col: { title: string; links: Array<{ label: string; href: string }> }) => ({
          title: translateColTitle(col.title),
          links: (col.links || []).map((l) => ({
            ...l,
            label: translateFooterLink(l.href, l.label),
          })),
        }),
      );
    }
    return [
      {
        title: t.chrome.quickLinksTitle,
        links: [
          { label: t.nav.home, href: "/" },
          { label: t.nav.about, href: "/about" },
          { label: t.nav.properties, href: "/properties" },
          { label: t.nav.services, href: "/services" },
        ],
      },
      {
        title: t.chrome.exploreTitle,
        links: [
          { label: t.chrome.navLocations, href: "/locations" },
          { label: t.nav.citizenship, href: "/citizenship" },
          { label: t.nav.whyTurkiye || "Why Türkiye", href: "/why-turkiye" },
          { label: t.nav.calculator, href: "/calculator" },
        ],
      },
    ];
  }, [footerSettings?.columns, t, locale]);

  const footerRef = useRef<HTMLElement>(null);
  const ctaBandRef = useRef<HTMLDivElement>(null);
  const topColumnsRef = useRef<HTMLDivElement>(null);
  const bottomWordmarkRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined" || navigator.userAgent.includes("jsdom")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      // 0. Upper Pre-Footer CTA Band Reveal
      if (ctaBandRef.current) {
        const items = ctaBandRef.current.querySelectorAll("[data-cta-item]");
        gsap.fromTo(
          items,
          { opacity: 0, y: 26 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            stagger: 0.1,
            ease: "power3.out",
            scrollTrigger: {
              trigger: ctaBandRef.current,
              start: "top 82%",
            },
          },
        );
      }

      // 1. Main Footer 4-Column Staggered Scale & Fade Reveal (matching s5-footer.txt scale(0.98) -> 1)
      if (topColumnsRef.current) {
        const cols = topColumnsRef.current.querySelectorAll("[data-ftr-col]");
        gsap.fromTo(
          cols,
          { opacity: 0, scale: 0.96, y: 24 },
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 0.75,
            stagger: 0.1,
            ease: "power3.out",
            scrollTrigger: {
              trigger: topColumnsRef.current,
              start: "top 88%",
            },
          },
        );
      }

      // 2. Bottom Wordmark & Copyright Bar Reveal
      if (bottomWordmarkRef.current) {
        gsap.fromTo(
          bottomWordmarkRef.current,
          { opacity: 0, y: 32, scale: 0.98 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.9,
            ease: "power3.out",
            scrollTrigger: {
              trigger: bottomWordmarkRef.current,
              start: "top 92%",
            },
          },
        );
      }
    }, footerRef);

    return () => ctx.revert();
  }, [locale]);

  const currentPathname = useRouterState({
    select: (s) => s.location?.pathname ?? "/",
  });
  const hidePreFooterCta = currentPathname.startsWith("/contact");

  const routeCtaCopy = (() => {
    if (locale !== "en") {
      return {
        line1: t.heroShowcase.skyCtaTitleLine1,
        line2: t.heroShowcase.skyCtaTitleItalicLine2,
        subtitle: t.heroShowcase.skyCtaSubtitle,
      };
    }
    if (currentPathname.startsWith("/properties")) {
      return {
        line1: "Need Help Choosing",
        line2: "a Property?",
        subtitle:
          "Tell us your budget, preferred location, and residency or investment goals, and our Istanbul team will prepare a tailored property shortlist.",
      };
    }
    if (currentPathname.startsWith("/locations")) {
      return {
        line1: "Explore Properties in",
        line2: "Your Preferred Location.",
        subtitle:
          "Compare vetted residences across Istanbul, Bodrum, Antalya, and Sakarya with guidance from our local team.",
      };
    }
    if (currentPathname.startsWith("/services")) {
      return {
        line1: "Let Us Guide You",
        line2: "Through the Process.",
        subtitle:
          "From property selection and legal checks to residence permit or citizenship applications, our team coordinates every step.",
      };
    }
    if (currentPathname.startsWith("/citizenship")) {
      return {
        line1: "Discuss Your Citizenship",
        line2: "& Residency Options.",
        subtitle:
          "Speak with our legal and property team about the $400,000 citizenship route or the $150,000 and $200,000 residence permit options.",
      };
    }
    if (currentPathname.startsWith("/why-turkiye")) {
      return {
        line1: "Explore Property",
        line2: "Opportunities in Türkiye.",
        subtitle:
          "Discover carefully reviewed homes and investment properties across Istanbul and coastal Türkiye.",
      };
    }
    if (currentPathname.startsWith("/calculator")) {
      return {
        line1: "Discuss Your",
        line2: "Investment Plan.",
        subtitle:
          "Request a tailored breakdown of purchase costs, rental yield expectations, and qualifying properties for your budget.",
      };
    }
    if (currentPathname.startsWith("/about")) {
      return {
        line1: "Meet Our",
        line2: "Advisory Team.",
        subtitle:
          "Schedule a conversation with our Istanbul office for straightforward guidance on buying property in Türkiye.",
      };
    }
    return {
      line1: t.heroShowcase.skyCtaTitleLine1,
      line2: t.heroShowcase.skyCtaTitleItalicLine2,
      subtitle: t.heroShowcase.skyCtaSubtitle,
    };
  })();

  return (
    <footer
      ref={footerRef}
      data-framer-name="Footer"
      className="relative z-[2] w-full overflow-hidden bg-[#163038] text-white"
      style={{ fontFamily: "var(--font-sans)" }}
    >
      {/* Upper Architectural Pre-Footer CTA Band (Route-aware, suppressed on /contact) */}
      {!hidePreFooterCta && (
        <div
          ref={ctaBandRef}
          data-framer-name="Footer CTA Band"
          className="relative w-full overflow-hidden border-b border-white/10 py-14 sm:py-18 lg:py-22 text-white"
        >
          {/* Background Sunset Penthouse Terrace Image with Multi-layered Luxury Gradient Overlay */}
          <div className="absolute inset-0 z-0">
            <img
              src="/images/footer-terrace-sunset.jpg"
              alt="Avrasya luxury penthouse sunset terrace overlooking the sea"
              className="h-full w-full object-cover object-center "
              loading="lazy"
            />
            {/* Subtle petrol tint and dark vignette overlay for flawless text legibility */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(22, 48, 56, 0.72) 0%, rgba(22, 48, 56, 0.58) 45%, rgba(22, 48, 56, 0.88) 88%, #163038 100%)",
              }}
            />
          </div>

          {/* Content Container */}
          <div className="container-site relative z-10 mx-auto flex max-w-[840px] flex-col items-center px-4 text-center sm:px-6">
            {/* Gold Pill Badge */}
            <div
              data-cta-item
              className="inline-flex items-center justify-center rounded-[99px] bg-[#C5A059] px-4 py-1.5 shadow-md"
            >
              <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-white">
                {t.projectsShowcase.eyebrow}
              </span>
            </div>

            {/* Heading */}
            <h2
              data-cta-item
              className="mt-5 text-[28px] sm:text-[40px] lg:text-[48px] font-normal leading-[1.1] tracking-[-0.02em] text-white"
              style={{ fontFamily: '"Cormorant Garamond", "Instrument Serif", Georgia, serif' }}
            >
              {routeCtaCopy.line1}{" "}
              <span className="italic">{routeCtaCopy.line2}</span>
            </h2>

            {/* Subtitle */}
            <p
              data-cta-item
              className="mt-4 max-w-2xl text-[14px] sm:text-[15.5px] leading-[1.6] text-white/85"
            >
              {routeCtaCopy.subtitle}
            </p>

            {/* Call to Action Buttons */}
            <div
              data-cta-item
              className="mt-7 flex flex-wrap items-center justify-center gap-3.5 sm:gap-4"
            >
              <Link
                to="/contact"
                className="group inline-flex items-center gap-2.5 rounded-full bg-white px-7 py-3 text-[13.5px] font-medium tracking-[0.02em] text-[#163038] shadow-lg transition-all duration-300 ease-out hover:bg-[#C5A059] hover:text-white hover:-translate-y-0.5 hover:shadow-xl no-underline"
              >
                <span>{t.heroShowcase.skyCtaPrimary}</span>
                <span className="transition-transform duration-300 ease-out group-hover:translate-x-1">
                  →
                </span>
              </Link>
              <Link
                to="/properties"
                className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-black/25 px-6 py-3 text-[13.5px] font-medium tracking-[0.02em] text-white transition-all duration-300 ease-out hover:border-white hover:bg-white/15 hover:-translate-y-0.5 no-underline"
              >
                <span>{t.heroShowcase.skyCtaSecondary}</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main Dark Footer Content on #163038 (.framer-1g1y0a9: max-w 1160px) */}
      <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-[36px] px-5 pt-10 pb-6 sm:px-8 lg:gap-[44px] lg:pt-12">
        {/* Top 4-Column Row (.framer-1f27c7d) */}
        <div
          ref={topColumnsRef}
          data-framer-name="Top Content"
          className="flex flex-col justify-between gap-10 lg:flex-row lg:items-start lg:gap-10"
        >
          {/* Left Column: White Avrasya Logo + Tagline (no symbol box, no border) */}
          <div data-ftr-col className="flex w-full max-w-[260px] flex-col items-start gap-[16px]">
            <Logo className="h-11 sm:h-12 w-auto opacity-95" variant="light" />
            <p className="text-[14.5px] font-normal leading-[1.5] text-white/85 whitespace-pre-line">
              {footerNote}
            </p>
            {footerImageSrc && (
              <img
                src={footerImageSrc}
                alt={contact.company}
                data-footer-image
                className="mt-1 h-24 w-full max-w-[220px] rounded-lg border border-white/10 object-cover"
                loading="lazy"
              />
            )}
          </div>

          {/* Right Columns: Dynamic Navigation Columns + Contact Info Column (.framer-vchq4r) */}
          <div className="grid flex-1 grid-cols-1 gap-8 sm:grid-cols-3 lg:max-w-[760px] lg:gap-10">
            {footerColumns.map(
              (
                col: { title: string; links: Array<{ label: string; href: string }> },
                cIdx: number,
              ) => (
                <div key={cIdx} data-ftr-col className="flex flex-col items-start gap-[18px]">
                  <p className="text-[16.5px] font-medium leading-[1.4] text-white">{col.title}</p>
                  <ul className="flex flex-col gap-[12px] text-[14.5px] text-white">
                    {col.links.map((link: { label: string; href: string }, lIdx: number) => (
                      <li key={lIdx}>
                        <Link
                          to={link.href}
                          className="text-white/80 no-underline transition-colors hover:text-[#C5A059]"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ),
            )}

            {/* Contact Info Column (.framer-6niz2k) */}
            <div data-ftr-col className="flex flex-col items-start gap-[18px]">
              <p className="text-[16.5px] font-medium leading-[1.4] text-white">
                {t.chrome.contactInfoTitle}
              </p>

              <div className="flex flex-col gap-[12px]">
                {/* Email */}
                <a
                  href={`mailto:${footerEmail}`}
                  className="flex items-center gap-[12px] text-[14.5px] text-white no-underline transition-opacity hover:opacity-80"
                >
                  <span className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-[10px] bg-[#30312e] text-white">
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                  </span>
                  <span className="break-all">{footerEmail}</span>
                </a>

                {/* Phone */}
                <a
                  href={`tel:${footerPhone.replace(/\s+/g, "")}`}
                  className="flex items-center gap-[12px] text-[14.5px] text-white no-underline transition-opacity hover:opacity-80"
                >
                  <span className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-[10px] bg-[#30312e] text-white">
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </span>
                  <span>{footerPhone}</span>
                </a>

                {/* Address (untruncated so full headquarters address is readable) */}
                <div className="flex items-start gap-[12px] text-[14px] text-white">
                  <span className="mt-0.5 flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-[10px] bg-[#30312e] text-white">
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </span>
                  <span className="leading-[1.5]">{footerAddress}</span>
                </div>
              </div>

              {/* 4 Social Buttons Row (.framer-1n5e99r) */}
              <div className="flex items-center gap-[12px]">
                <a
                  href={contact.whatsapp}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="WhatsApp"
                  className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-white/10 text-white transition-colors hover:bg-[#C5A059]"
                >
                  <MessageSquare className="h-4 w-4" />
                </a>
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Facebook"
                  className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-white/10 text-white transition-colors hover:bg-[#C5A059]"
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                  </svg>
                </a>
                <a
                  href="https://linkedin.com/company/avrasya-properties"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn"
                  className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-white/10 text-white transition-colors hover:bg-[#C5A059]"
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                    <rect width="4" height="12" x="2" y="9" />
                    <circle cx="4" cy="4" r="2" />
                  </svg>
                </a>
                <a
                  href="https://instagram.com/avrasyaproperties"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram"
                  className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-white/10 text-white transition-colors hover:bg-[#C5A059]"
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Compact Brand Wordmark + Copyright Bar (.framer-1v522g2) */}
        <div
          ref={bottomWordmarkRef}
          data-framer-name="Bottom Content"
          className="flex w-full flex-col gap-[16px]"
        >
          {/* Compact Gold Wordmark SVG */}
          <div className="w-full overflow-hidden select-none opacity-90">
            <svg
              viewBox="0 0 1160 180"
              className="block h-auto max-h-[110px] sm:max-h-[145px] w-full mx-auto"
              role="img"
              aria-label="Avrasya"
            >
              <text
                x="50%"
                y="148"
                textAnchor="middle"
                fill="#C5A059"
                fontFamily="Inter, Geist, sans-serif"
                fontWeight="700"
                fontSize="182"
                letterSpacing="-6"
              >
                Avrasya
              </text>
            </svg>
          </div>

          {/* Copyright & Legal Links Row (.framer-10b9k1l) */}
          <div className="flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-[18px] text-[12.5px] text-white sm:flex-row sm:items-center">
            <p>{copyrightText}</p>
            <div className="flex flex-wrap items-center gap-4 text-[12.5px] text-white/80">
              <Link to="/privacy-policy" className="text-white/80 no-underline hover:text-white">
                {t.footer.privacyPolicy}
              </Link>
              <Link to="/terms" className="text-white/80 no-underline hover:text-white">
                {t.footer.termsConditions}
              </Link>
              <Link to="/cookie-policy" className="text-white/80 no-underline hover:text-white">
                {t.footer.cookiePolicy}
              </Link>
              <Link
                to="/investment-disclaimer"
                className="text-white/80 no-underline hover:text-white"
              >
                {t.footer.investmentDisclaimer}
              </Link>
              <LanguageSwitcher variant="footer" />
            </div>
          </div>

          {/* Small credit tag at the end of everything */}
          <div className="flex items-center justify-center pt-1 text-[11px] tracking-[0.08em] text-white/50">
            <span>Built by Zarif</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function PageIntro({
  eyebrow,
  title,
  children,
  description,
  aside,
}: {
  eyebrow: string;
  title: React.ReactNode;
  children?: React.ReactNode;
  description?: React.ReactNode;
  aside?: React.ReactNode;
}) {
  const content = children ?? (description ? <p>{description}</p> : null);
  return (
    <section className="site-page-intro relative overflow-hidden bg-night text-on-dark">
      <div className="container-site relative z-10 flex flex-col gap-6 border-b border-white/10 py-12 md:flex-row md:items-end md:justify-between md:py-20">
        <div className="max-w-3xl">
          <p className="kicker text-brass-light">{eyebrow}</p>
          <h1 className="display-hero mt-4 !text-[2.6rem] md:!text-[4.25rem]">
            <span className="split-line">
              <span style={{ ["--d" as string]: "80ms" }}>{title}</span>
            </span>
          </h1>
          {content && (
            <div className="mt-6 max-w-2xl text-base leading-relaxed text-on-dark-muted">
              {content}
            </div>
          )}
        </div>
        {aside}
      </div>
      <PageIdentityLineArt />
    </section>
  );
}

export function Margin({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="container-site grid gap-6 py-14 md:grid-cols-[14rem_1fr] md:gap-12">
      <div>
        <p className="eyebrow eyebrow-mark border-t border-ink pt-3 md:sticky md:top-24">{label}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

export function CtaBand() {
  const contact = useLiveContact();
  const { t } = useLanguage();
  return (
    <section className="relative overflow-hidden bg-night py-16 text-on-dark md:py-24">
      <div className="container-site relative z-10 grid gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div>
          <p className="kicker text-brass-light">{t.cta.eyebrow}</p>
          <h2 className="headline mt-4 max-w-2xl text-on-dark">{t.cta.title}</h2>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-on-dark-muted md:text-base">
            {t.cta.description}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Magnetic>
            <Link to="/contact" className="btn btn-light">
              {t.cta.requestConsultation}
            </Link>
          </Magnetic>
          <a
            href={contact.whatsapp}
            target="_blank"
            rel="noreferrer"
            className="btn gap-1.5 !border !border-white/30 !bg-transparent !text-white"
          >
            <MessageSquare className="h-3.5 w-3.5" /> {t.cta.chatWhatsApp}
          </a>
        </div>
      </div>
    </section>
  );
}
