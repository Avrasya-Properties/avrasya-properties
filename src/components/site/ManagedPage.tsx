import { useEffect, type ComponentType, type ReactNode } from "react";
import { useManagedPage } from "@/data/live";
import { DEFAULT_SITE_SETTINGS, useSiteSettings } from "@/admin/demo";
import { sanitizeSafeUrl } from "@/lib/security";
import { Enquiry } from "./Enquiry";
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Compass,
  FileCheck,
  FileCheck2,
  Gem,
  KeyRound,
  Landmark,
  MapPin,
  Quote,
  Scale,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { useTranslation } from "@/hooks/useLanguage";

const FEATURE_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  ShieldCheck,
  Scale,
  Building2,
  KeyRound,
  Landmark,
  FileCheck,
  FileCheck2,
  Gem,
  MapPin,
  TrendingUp,
  CheckCircle2,
  Award,
  Compass,
};

function sanitizeImageSrc(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("data:image/")) return trimmed;
  return sanitizeSafeUrl(trimmed);
}

interface RepeatableItem {
  id: string;
  type: "metric" | "testimonial" | "feature";
  label?: string;
  value?: string;
  description?: string;
  quote?: string;
  author?: string;
  title?: string;
  avatar?: string;
  icon?: string;
}

interface ManagedSection {
  title?: string | null;
  sort_order?: number | null;
  is_visible?: boolean | null;
  content_json: Record<string, any>;
}

export function ManagedPage({
  slug,
  children,
  secondary = false,
}: {
  slug: string;
  children: ReactNode;
  secondary?: boolean;
}) {
  const q = useManagedPage(slug);
  const settings = useSiteSettings();
  const { t } = useTranslation();
  const rawCompanyName = settings?.companyName?.trim();
  const brandName =
    rawCompanyName && rawCompanyName !== DEFAULT_SITE_SETTINGS.companyName
      ? rawCompanyName
      : "Avrasya Properties";

  useEffect(() => {
    if (!q.data?.published || !q.data.title) return;
    const previousTitle = document.title;
    document.title = `${q.data.title} | ${brandName}`;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const existed = !!meta,
      previous = meta?.content || "";
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "description";
      document.head.appendChild(meta);
    }
    meta.content = q.data.meta_description || "";
    return () => {
      document.title = previousTitle;
      if (existed) meta!.content = previous;
      else meta!.remove();
    };
  }, [q.data?.published, q.data?.title, q.data?.meta_description, brandName]);

  if (q.isError) {
    return (
      <>
        <div role="alert" className="container-site my-6 rounded border p-4 text-sm">
          {t.chrome.managedUnavailable}{" "}
          <button className="underline" onClick={() => void q.refetch()}>
            {t.common.retry}
          </button>
        </div>
        {children}
      </>
    );
  }

  if (!q.data || !q.data.published) return <>{children}</>;

  const visibleSections = [...(q.data.sections || [])]
    .sort(
      (a: ManagedSection, b: ManagedSection) =>
        (a.sort_order ?? 999) - (b.sort_order ?? 999),
    )
    .filter(
      (s: ManagedSection) =>
        s.is_visible !== false &&
        s.content_json &&
        s.content_json["is_visible"] !== false,
    );

  // If page has no authored visible sections, preserve default baseline layout cleanly
  if (visibleSections.length === 0) return <>{children}</>;

  const managedContent = (
    <article className="container-site max-w-4xl py-12">
      {secondary ? (
        <h2 className="headline text-3xl mb-6">{q.data.title}</h2>
      ) : (
        <h1 className="headline text-4xl mb-6">{q.data.title}</h1>
      )}
      {visibleSections.map((section: ManagedSection, i: number) => {
        const c = section.content_json || {};
        const title = section.title || c["title"];
        const rawBg = typeof c["background_image"] === "string" ? c["background_image"].trim() : "";
        const safeBg = sanitizeImageSrc(rawBg);
        const overlay =
          c["background_overlay"] === "dark" ||
          c["background_overlay"] === "light" ||
          c["background_overlay"] === "none"
            ? (c["background_overlay"] as "dark" | "light" | "none")
            : safeBg
              ? "dark"
              : "none";
        const isDarkBg = Boolean(safeBg && overlay === "dark");
        const isSecondaryCta = c["cta_style"] === "secondary";

        return (
          <section
            key={i}
            data-cms-bg={rawBg || undefined}
            className={`relative my-10 overflow-hidden pt-8 first:border-0 first:pt-0 ${
              safeBg
                ? `rounded-2xl border border-border/50 p-6 sm:p-8 ${isDarkBg ? "text-white" : "text-[#163038]"}`
                : "border-t border-border/40"
            }`}
            style={
              safeBg
                ? {
                    backgroundImage: `url(${safeBg})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }
                : undefined
            }
          >
            {safeBg && overlay !== "none" && (
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 ${
                  overlay === "dark" ? "bg-[#0E2228]/72" : "bg-white/82"
                }`}
              />
            )}
            <div className={safeBg ? "relative z-10" : undefined}>
              {c["kicker"] && (
                <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C5A059] mb-2">
                  {c["kicker"]}
                </span>
              )}
              {title && (
                <h3
                  className={`mb-3 font-display text-2xl font-semibold ${
                    isDarkBg ? "text-white" : "text-[#163038] dark:text-[#F4F2ED]"
                  }`}
                >
                  {title}
                </h3>
              )}
              {c["subtitle"] && (
                <p
                  className={`mb-4 text-base leading-relaxed ${
                    isDarkBg ? "text-white/85" : "text-muted-foreground"
                  }`}
                >
                  {c["subtitle"]}
                </p>
              )}
              {Array.isArray(c["paragraphs"]) &&
                c["paragraphs"]
                  .filter((p: unknown): p is string => typeof p === "string")
                  .map((p: string, j: number) => (
                    <p
                      key={j}
                      className={`mb-4 whitespace-pre-line leading-relaxed ${
                        isDarkBg ? "text-white/85" : "text-muted-foreground"
                      }`}
                    >
                      {p}
                    </p>
                  ))}

              {/* Repeatable Cards (Metrics / Testimonials / Features) */}
              {Array.isArray(c["repeatable_items"]) && c["repeatable_items"].length > 0 && (
                <div className="my-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {c["repeatable_items"].map((item: RepeatableItem) => {
                    const IconComp = item.icon ? FEATURE_ICONS[item.icon] : undefined;
                    const avatarSrc = sanitizeImageSrc(item.avatar);

                    if (item.type === "metric") {
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border border-border bg-card p-5 text-foreground shadow-xs"
                        >
                          {IconComp && <IconComp className="mb-2 h-5 w-5 text-[#C5A059]" />}
                          <div className="text-2xl font-bold tracking-tight text-[#C5A059]">
                            {item.value}
                          </div>
                          <div className="mt-1 text-xs font-semibold uppercase tracking-wider">
                            {item.label}
                          </div>
                          {item.description && (
                            <p className="mt-1 text-xs opacity-75">{item.description}</p>
                          )}
                        </div>
                      );
                    }
                    if (item.type === "testimonial") {
                      return (
                        <div
                          key={item.id}
                          className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 text-foreground shadow-xs"
                        >
                          <Quote className="size-5 text-[#C5A059] opacity-80 mb-2" />
                          <p className="text-xs italic leading-relaxed">&ldquo;{item.quote}&rdquo;</p>
                          <div className="mt-3 flex items-center gap-2.5 border-t border-border/40 pt-2.5 text-xs font-semibold text-foreground">
                            {avatarSrc && (
                              <img
                                src={avatarSrc}
                                alt={item.author || "Client"}
                                className="h-8 w-8 shrink-0 rounded-full border border-border object-cover"
                              />
                            )}
                            <div>
                              {item.author}{" "}
                              {item.title && (
                                <span className="font-normal opacity-70">· {item.title}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    }
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-border bg-card p-5 text-foreground shadow-xs"
                      >
                        <div className="mb-2 flex items-center gap-2">
                          {avatarSrc && (
                            <img
                              src={avatarSrc}
                              alt={item.title || ""}
                              className="h-8 w-8 shrink-0 rounded-full border border-border object-cover"
                            />
                          )}
                          {IconComp && <IconComp className="h-5 w-5 shrink-0 text-[#C5A059]" />}
                        </div>
                        <div className="font-semibold text-sm">{item.title}</div>
                        {item.description && (
                          <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* CTA Button */}
              {c["cta_label"] && sanitizeSafeUrl(c["cta_link"]) && (
                <div className="mt-4">
                  <a
                    href={sanitizeSafeUrl(c["cta_link"])}
                    data-cta-style={isSecondaryCta ? "secondary" : "primary"}
                    className={
                      isSecondaryCta
                        ? "inline-flex items-center gap-2 rounded-full border border-[#163038]/30 bg-white px-5 py-2.5 text-xs font-semibold text-[#163038] transition-colors hover:border-[#163038] hover:bg-[#F7F6F2]"
                        : "inline-flex items-center gap-2 rounded-full bg-[#163038] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#10785F]"
                    }
                  >
                    <span>{c["cta_label"]}</span>
                    <ArrowRight className="size-3.5" />
                  </a>
                </div>
              )}

              {/* Enquiry Form */}
              {c["enquiry"] === true && (
                <div className="mt-6">
                  <Enquiry compact />
                </div>
              )}
            </div>
          </section>
        );
      })}
    </article>
  );

  return (
    <>
      {children}
      {managedContent}
    </>
  );
}
