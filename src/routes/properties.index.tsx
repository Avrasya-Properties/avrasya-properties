import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  Heart,
  LayoutGrid,
  List as ListIcon,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  BUDGETS,
  DEFAULT_AMENITY_CATALOG,
  filterProperties,
  LAYOUTS,
  PROPERTY_CATEGORIES,
  TYPE_LABEL,
  localizedRecordTypeLabel,
  type Filters,
  type RecordType,
  type SupportedCurrency,
} from "@/data/properties";
import { PropertyCard } from "@/components/site/PropertyCard";
import { PropertyListRow } from "@/components/site/PropertyListRow";
import { useCurrency, useShortlist } from "@/hooks/usePreferences";
import { useLanguage } from "@/hooks/useLanguage";
import { meta } from "@/components/site/TextPage";
import { useCatalogue } from "@/data/live";
import { useSiteSettings } from "@/admin/store";
import {
  allDistricts,
  allNeighborhoods,
  publicRegions,
  regionForCity,
  slugifyRegion,
} from "@/data/regions";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export type PropertiesSearch = Filters & {
  savedOnly?: boolean | undefined;
  view?: "grid" | "list" | "map" | undefined;
};

const PRICE_HISTOGRAM_HEIGHTS = [16, 26, 40, 52, 46, 36, 28, 22, 18, 12];

export const Route = createFileRoute("/properties/")({
  validateSearch: (raw: Record<string, unknown>): PropertiesSearch => {
    const s = (k: string) =>
      typeof raw[k] === "string" && raw[k] ? (raw[k] as string) : undefined;
    const n = (k: string) => {
      const val = Number(raw[k]);
      return raw[k] !== undefined && raw[k] !== "" && Number.isFinite(val) ? val : undefined;
    };
    return {
      q: s("q"),
      region: s("region"),
      loc: s("loc"),
      neighborhood: s("neighborhood"),
      side: s("side"),
      layout: s("layout"),
      type: s("type"),
      category: s("category"),
      project: s("project"),
      budget: s("budget"),
      minPrice: n("minPrice"),
      maxPrice: n("maxPrice"),
      bedrooms: n("bedrooms"),
      bathrooms: n("bathrooms"),
      minArea: n("minArea"),
      maxArea: n("maxArea"),
      availability: s("availability"),
      completionStatus: s("completionStatus"),
      sort: s("sort"),
      view: raw["view"] === "map" ? "map" : raw["view"] === "list" ? "list" : undefined,
      cbiOnly: raw["cbiOnly"] === true || raw["cbiOnly"] === "true" || undefined,
      savedOnly: raw["savedOnly"] === true || raw["savedOnly"] === "true" || undefined,
    };
  },
  head: () =>
    meta(
      "Properties · Avrasya Properties",
      "Verified homes, apartments, and investment packages across Türkiye. Filter by city, district, price, layout, or $400,000+ citizenship eligibility.",
    ),
  component: PropertiesIndex,
});

function PropertiesIndex() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/properties/" });
  const [currency, setCurrency] = useCurrency();
  const { shortlist: savedIds } = useShortlist();
  const [openDropdown, setOpenDropdown] = useState<null | "price" | "sort">(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [selectedMapSlug, setSelectedMapSlug] = useState<string | null>(null);

  const pageRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const filterBarRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const { t } = useLanguage();
  const catalogue = useCatalogue();
  const settings = useSiteSettings();
  const regions = useMemo(() => publicRegions(settings.regions), [settings.regions]);
  const budgets: readonly { id: string; label: string; min: number; max: number }[] = settings
    .budgetRanges?.length
    ? settings.budgetRanges
    : BUDGETS;

  const cityOptions = useMemo(() => {
    const options = new Map<string, { slug: string; name: string }>();
    regions.forEach((region) => options.set(region.slug, { slug: region.slug, name: region.name }));
    catalogue.properties.forEach((property) => {
      const city = property.city.trim();
      if (!city) return;
      const configuredRegion = regionForCity(city, regions);
      const slug = configuredRegion?.slug ?? slugifyRegion(city);
      if (!options.has(slug)) {
        options.set(slug, { slug, name: configuredRegion?.name ?? city });
      }
    });
    return [...options.values()];
  }, [regions, catalogue.properties]);

  const districtOptions = useMemo(() => {
    const activeRegion = regions.find((region) => region.slug === search.region);
    const configured = activeRegion
      ? activeRegion.districts
      : [...allDistricts(regions), ...(settings.districts ?? [])];
    const catalogueDistricts = catalogue.properties
      .filter((property) => {
        if (!search.region) return true;
        return activeRegion
          ? Boolean(regionForCity(property.city, [activeRegion]))
          : slugifyRegion(property.city) === search.region;
      })
      .map((property) => property.location_label?.trim() ?? "")
      .filter(Boolean);
    return [...new Set([...configured, ...catalogueDistricts])];
  }, [regions, search.region, settings.districts, catalogue.properties]);

  const neighborhoodOptions = useMemo(() => {
    const activeRegion = regions.find((region) => region.slug === search.region);
    const scopedRegions = activeRegion ? [activeRegion] : regions;
    const fromRegions = allNeighborhoods(scopedRegions, search.loc);
    const fromCatalogue = catalogue.properties
      .filter((property) => {
        const cityMatches = !search.region
          ? true
          : activeRegion
            ? Boolean(regionForCity(property.city, [activeRegion]))
            : slugifyRegion(property.city) === search.region;
        return cityMatches && (!search.loc || property.location_label === search.loc);
      })
      .map((r) => String(r.details["neighborhood"] ?? "").trim())
      .filter(Boolean);
    return [...new Set([...fromRegions, ...fromCatalogue])];
  }, [regions, search.region, search.loc, catalogue.properties]);

  const projectOptions = useMemo(() => {
    return [
      ...new Set(
        catalogue.properties.map((r) => String(r.details["project"] ?? "").trim()).filter(Boolean),
      ),
    ];
  }, [catalogue.properties]);

  const categoryOptions = useMemo((): string[] => {
    const configured = settings?.propertyCategories?.length
      ? settings.propertyCategories
      : [...PROPERTY_CATEGORIES];
    const names: string[] = (configured as readonly unknown[]).map((c) => String(c));
    return Array.from(new Set<string>(names));
  }, [settings?.propertyCategories]);

  const layoutOptions = useMemo((): string[] => {
    const configured = settings?.layouts?.length ? settings.layouts : [...LAYOUTS];
    return Array.from(new Set(configured.map((l) => String(l).trim()).filter(Boolean)));
  }, [settings?.layouts]);

  const list = useMemo(() => {
    const effectiveSearch = search.sort ? search : { ...search, sort: "featured" };
    const filtered = filterProperties(effectiveSearch, catalogue.properties, budgets, regions);
    const ordered =
      !search.sort || search.sort === "featured"
        ? [...filtered].sort((a, b) => {
            const aFeat =
              (a as { featured?: boolean }).featured === true || a.details?.["featured"] === true
                ? 1
                : 0;
            const bFeat =
              (b as { featured?: boolean }).featured === true || b.details?.["featured"] === true
                ? 1
                : 0;
            return bFeat - aFeat;
          })
        : filtered;
    if (!search.savedOnly) return ordered;
    return ordered.filter((r) => savedIds.includes(r.slug));
  }, [search, catalogue.properties, budgets, regions, savedIds]);

  const setParam = <K extends keyof PropertiesSearch>(key: K, value: PropertiesSearch[K]) => {
    void navigate({
      search: (prev: PropertiesSearch) => {
        const next: PropertiesSearch = { ...prev, [key]: value };
        if (!value) {
          delete next[key];
        }
        return next;
      },
      replace: true,
    });
  };

  const setCity = (city: string) => {
    void navigate({
      search: (prev: PropertiesSearch) => {
        const next: PropertiesSearch = { ...prev, region: city || undefined };
        delete next.loc;
        delete next.neighborhood;
        delete next.side;
        if (!city) delete next.region;
        return next;
      },
      replace: true,
    });
  };

  const resetAll = () => {
    setOpenDropdown(null);
    void navigate({ search: {}, replace: true });
  };

  // GSAP Entrance Animations matching Caldren's `/properties` page
  useEffect(() => {
    if (typeof window === "undefined" || navigator.userAgent.includes("jsdom")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      if (headerRef.current) {
        const els = headerRef.current.querySelectorAll("[data-prop-hero]");
        gsap.fromTo(
          els,
          { opacity: 0, y: 24 },
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
            stagger: 0.1,
            ease: "power3.out",
          },
        );
      }

      if (filterBarRef.current) {
        gsap.fromTo(
          filterBarRef.current,
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.75,
            delay: 0.18,
            ease: "power3.out",
          },
        );
      }
    }, pageRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || navigator.userAgent.includes("jsdom")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!gridRef.current || list.length === 0) return;

    const cards = gridRef.current.querySelectorAll("[data-prop-card-item]");
    if (!cards.length) return;

    gsap.fromTo(
      cards,
      { opacity: 0, y: 28 },
      {
        opacity: 1,
        y: 0,
        duration: 0.65,
        stagger: 0.06,
        ease: "power3.out",
        overwrite: "auto",
      },
    );
  }, [list.length, search.loc, search.type, search.budget, search.sort, search.layout]);

  const sortOptions = [
    {
      key: "",
      label: t.properties.allTypes === "All Record Types" ? "Featured" : t.projectsShowcase.eyebrow,
    },
    { key: "newest", label: t.properties.sortNewest },
    { key: "price-asc", label: t.properties.sortLowest },
    { key: "price-desc", label: t.properties.sortHighest },
    { key: "area-desc", label: `${t.propertiesExtra.minArea} ↓` },
    { key: "area-asc", label: `${t.propertiesExtra.minArea} ↑` },
  ] as const;

  const currentBudgetLabel =
    budgets.find((b) => b.id === search.budget)?.label ?? t.properties.allBudgets;

  const PAGE_SIZE = 9;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    search.loc,
    search.region,
    search.side,
    search.type,
    search.layout,
    search.budget,
    search.cbiOnly,
    search.q,
    search.sort,
    search.neighborhood,
    search.category,
    search.completionStatus,
    search.project,
    search.minPrice,
    search.maxPrice,
    search.minArea,
    search.maxArea,
  ]);

  const visibleList = list.slice(0, visibleCount);
  const hasMoreProperties = list.length > visibleCount;

  const formattedCount = String(list.length).padStart(2, "0");

  return (
    <div
      ref={pageRef}
      className="min-h-screen w-full bg-[#F9F8F5] text-[#163038]"
      style={{ fontFamily: '"Geist", "Inter", sans-serif' }}
    >
      {/* 1. Caldren Page Header (.framer-hu4qot: max-w 1312px, pt-96px pb-56px px-64px, space-between, items-end) */}
      <section
        ref={headerRef}
        data-framer-name="Page Header"
        className="mx-auto flex w-full max-w-[1312px] flex-col items-start justify-between gap-8 px-5 pt-14 pb-10 sm:px-8 lg:flex-row lg:items-end lg:px-[64px] lg:pt-[96px] lg:pb-[56px]"
      >
        <div data-prop-hero className="max-w-[780px]">
          <p className="sr-only">
            {t.properties.eyebrow} — {t.properties.title} {t.properties.titleEm}
          </p>
          <h1 className="m-0 text-[52px] font-normal leading-[1.03] tracking-[-0.04em] text-[#163038] sm:text-[76px] lg:text-[112px]">
            <span>{t.propertiesExtra.everyResidence}</span>
            <br />
            <span
              className="italic font-normal tracking-[-0.02em] text-[#163038]"
              style={{
                fontFamily: '"Cormorant Garamond", "Instrument Serif", Georgia, serif',
              }}
            >
              {t.propertiesExtra.considered}
            </span>
          </h1>
        </div>

        {/* Right Count Block (.framer-1w2l7p4: width 280px, gap 10px) */}
        <div data-prop-hero className="flex w-full max-w-[290px] flex-col items-start gap-[10px]">
          <div className="text-[48px] font-normal leading-none tracking-[-0.04em] text-[#163038] tabular-nums sm:text-[64px]">
            {formattedCount}
          </div>
          <p className="m-0 text-[15px] font-normal leading-[1.45] tracking-[-0.01em] text-[#5C6F73]">
            {t.propertiesExtra.residenceCountSuffix}
          </p>
        </div>
      </section>

      {/* 2. Caldren Filter Bar (.framer-brcnnd -> .framer-1qccw: bg #F7F6F2, rounded 4px, p-8px) */}
      <section
        ref={filterBarRef}
        aria-label="Filter properties"
        data-framer-name="Filter Bar"
        className="mx-auto w-full max-w-[1312px] px-5 sm:px-8 lg:px-[64px]"
      >
        <div className="relative grid grid-cols-1 items-stretch rounded-[8px] border border-[#DEE0DD] bg-[#F7F6F2] p-[8px] shadow-xs lg:grid-cols-[repeat(5,minmax(0,1fr))_auto] lg:items-center">
          {/* Column 1: CITY */}
          <div className="flex min-w-0 flex-col gap-[4px] px-[18px] py-[10px] lg:px-[18px] lg:py-[12px]">
            <label
              htmlFor="f-city"
              className="text-[10px] font-semibold uppercase leading-[1.2] tracking-[0.14em] text-[#5C6F73]"
            >
              {t.properties.filterRegion}
            </label>
            <div className="relative flex items-center">
              <select
                id="f-city"
                value={search.region ?? ""}
                onChange={(e) => setCity(e.target.value)}
                className="w-full cursor-pointer appearance-none bg-transparent pr-6 text-[14px] font-medium text-[#163038] focus:outline-none"
              >
                <option value="">{t.properties.allRegions}</option>
                {cityOptions.map((city) => (
                  <option key={city.slug} value={city.slug}>
                    {city.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-0 h-4 w-4 text-[#5C6F73]" />
            </div>
          </div>

          {/* Column 2: DISTRICT */}
          <div className="flex min-w-0 flex-col gap-[4px] border-t border-[#DEE0DD] px-[18px] py-[10px] lg:border-t-0 lg:border-l lg:px-[18px] lg:py-[12px]">
            <label
              htmlFor="f-district"
              className="text-[10px] font-semibold uppercase leading-[1.2] tracking-[0.14em] text-[#5C6F73]"
            >
              {t.propertiesExtra.labelLocation}
            </label>
            <div className="relative flex items-center">
              <select
                id="f-district"
                value={search.loc ?? ""}
                onChange={(e) => setParam("loc", e.target.value || undefined)}
                className="w-full cursor-pointer appearance-none bg-transparent pr-6 text-[14px] font-medium text-[#163038] focus:outline-none"
              >
                <option value="">{t.properties.allDistricts}</option>
                {districtOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-0 h-4 w-4 text-[#5C6F73]" />
            </div>
          </div>

          {/* Column 3: PROPERTY TYPE */}
          <div className="flex flex-1 flex-col gap-[4px] border-t border-[#DEE0DD] px-[18px] py-[10px] lg:border-t-0 lg:border-l lg:px-[22px] lg:py-[12px]">
            <label
              htmlFor="f-record-type"
              className="text-[10px] font-semibold uppercase leading-[1.2] tracking-[0.14em] text-[#5C6F73]"
            >
              {t.propertiesExtra.labelPropertyType}
            </label>
            <div className="relative flex items-center">
              <select
                id="f-record-type"
                value={search.type ?? ""}
                onChange={(e) => setParam("type", e.target.value || undefined)}
                className="w-full cursor-pointer appearance-none bg-transparent pr-6 text-[14px] font-medium text-[#163038] focus:outline-none"
              >
                <option value="">{t.properties.allTypes}</option>
                {(Object.keys(TYPE_LABEL) as RecordType[]).map((rt) => (
                  <option key={rt} value={rt}>
                    {localizedRecordTypeLabel(rt, t.common, t.propertiesExtra.typeLabels)}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-0 h-4 w-4 text-[#5C6F73]" />
            </div>
          </div>

          {/* Column 4: PRICE */}
          <div className="relative flex flex-1 flex-col gap-[4px] border-t border-[#DEE0DD] px-[18px] py-[10px] lg:border-t-0 lg:border-l lg:px-[22px] lg:py-[12px]">
            <div className="flex items-center justify-between">
              <label
                htmlFor="f-budget"
                className="text-[10px] font-semibold uppercase leading-[1.2] tracking-[0.14em] text-[#5C6F73]"
              >
                {t.propertiesExtra.labelPrice}
              </label>
            </div>
            <div className="relative flex items-center">
              <select
                id="f-budget"
                value={search.budget ?? ""}
                onChange={(e) => setParam("budget", e.target.value || undefined)}
                className="w-full cursor-pointer appearance-none bg-transparent pr-6 text-[14px] font-medium text-[#163038] focus:outline-none"
              >
                <option value="">{t.properties.allBudgets}</option>
                {budgets.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-0 h-4 w-4 text-[#5C6F73]" />
            </div>
          </div>

          {/* Column 5: BEDROOMS / LAYOUT */}
          <div className="relative flex flex-1 flex-col gap-[4px] border-t border-[#DEE0DD] px-[18px] py-[10px] lg:border-t-0 lg:border-l lg:px-[22px] lg:py-[12px]">
            <label
              htmlFor="f-bedrooms"
              className="text-[10px] font-semibold uppercase leading-[1.2] tracking-[0.14em] text-[#5C6F73]"
            >
              {t.propertiesExtra.labelBedrooms}
            </label>
            <div className="relative flex items-center">
              <select
                id="f-bedrooms"
                value={search.layout ?? ""}
                onChange={(e) => setParam("layout", e.target.value || undefined)}
                className="w-full cursor-pointer appearance-none bg-transparent pr-6 text-[14px] font-medium text-[#163038] focus:outline-none"
              >
                <option value="">{t.properties.allLayouts}</option>
                {layoutOptions.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-0 h-4 w-4 text-[#5C6F73]" />
            </div>
          </div>

          {/* Search Button (.framer-tboi5m: bg #163038, rounded 6px) */}
          <button
            type="button"
            onClick={() => {
              const qInput = document.getElementById("f-q");
              qInput?.focus();
            }}
            className="mt-2 inline-flex shrink-0 items-center justify-center gap-[10px] rounded-[6px] bg-[#163038] px-[32px] py-[16px] text-[14px] font-medium text-white transition-all duration-300 hover:bg-[#10785F] shadow-xs lg:mt-0 cursor-pointer"
          >
            <span>{t.propertiesExtra.searchBtn}</span>
            <span aria-hidden="true">&rarr;</span>
          </button>
        </div>

        {/* Secondary Search & Side/Currency Bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#DEE0DD] bg-[#F7F6F2] px-4 py-3">
          <div className="relative flex min-w-[240px] flex-1 items-center">
            <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#5C6F73]" />
            <input
              id="f-q"
              type="search"
              value={search.q ?? ""}
              onChange={(e) => setParam("q", e.target.value || undefined)}
              placeholder={t.properties.searchPlaceholder}
              aria-label={t.properties.searchPlaceholder}
              className="w-full rounded-full border border-[#DEE0DD] bg-white py-1.5 pr-8 pl-8 text-[13px] text-[#163038] placeholder:text-[#5C6F73]/70 focus:border-[#163038] focus:outline-none"
            />
            {search.q && (
              <button
                type="button"
                onClick={() => setParam("q", undefined)}
                aria-label="Clear search"
                className="absolute right-2.5 text-[#5C6F73] hover:text-[#163038]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="f-side"
                className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#5C6F73]"
              >
                {t.propertiesExtra.labelSide}
              </label>
              <select
                id="f-side"
                value={search.side ?? ""}
                onChange={(e) => setParam("side", e.target.value || undefined)}
                className="rounded-full border border-[#DEE0DD] bg-white px-3 py-1 text-[12px] text-[#163038]"
              >
                <option value="">{t.properties.allSides}</option>
                <option value="Europe">{t.properties.sideEurope}</option>
                <option value="Asia">{t.properties.sideAsia}</option>
              </select>
            </div>

            <div
              role="group"
              aria-label="Display currency"
              className="inline-flex items-center rounded-full border border-[#DEE0DD] bg-white p-0.5"
            >
              {(["USD", "EUR", "GBP", "TRY"] as SupportedCurrency[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                    currency === c
                      ? "bg-[#163038] text-white"
                      : "text-[#5C6F73] hover:text-[#163038]"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t.propertiesExtra.labelBedrooms}>
              <button
                type="button"
                onClick={() => setParam("layout", undefined)}
                aria-pressed={!search.layout}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                  !search.layout
                    ? "border-[#163038] bg-[#163038] text-white"
                    : "border-[#DEE0DD] bg-white text-[#5C6F73] hover:text-[#163038]"
                }`}
              >
                {t.properties.allLayouts}
              </button>
              {layoutOptions.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setParam("layout", search.layout === l ? undefined : l)}
                  aria-pressed={search.layout === l}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                    search.layout === l
                      ? "border-[#163038] bg-[#163038] text-white"
                      : "border-[#DEE0DD] bg-white text-[#5C6F73] hover:text-[#163038]"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              aria-expanded={showAdvanced}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                showAdvanced
                  ? "border-[#163038] bg-[#163038] text-white"
                  : "border-[#DEE0DD] bg-white text-[#163038] hover:border-[#163038]"
              }`}
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>{t.propertiesExtra.moreFilters}</span>
            </button>

            <div
              role="group"
              aria-label="View mode"
              className="inline-flex items-center rounded-full border border-[#DEE0DD] bg-white p-0.5"
            >
              <button
                type="button"
                onClick={() => setParam("view", undefined)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                  search.view !== "map" && search.view !== "list"
                    ? "bg-[#163038] text-white"
                    : "text-[#5C6F73] hover:text-[#163038]"
                }`}
              >
                <LayoutGrid className="h-3 w-3" /> {t.propertiesExtra.grid}
              </button>
              <button
                type="button"
                onClick={() => setParam("view", "list")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${search.view === "list" ? "bg-[#163038] text-white" : "text-[#5C6F73] hover:text-[#163038]"}`}
              >
                <ListIcon className="h-3 w-3" /> {t.propertiesExtra.list}
              </button>
              <button
                type="button"
                onClick={() => setParam("view", "map")}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                  search.view === "map"
                    ? "bg-[#163038] text-white"
                    : "text-[#5C6F73] hover:text-[#163038]"
                }`}
              >
                <MapIcon className="h-3 w-3" /> {t.propertiesExtra.map}
              </button>
            </div>
          </div>
        </div>

        {/* Advanced Multi-Criteria Filter Drawer */}
        {showAdvanced && (
          <div className="mt-3 grid grid-cols-1 gap-3 rounded-[8px] border border-[#DEE0DD] bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C6F73] mb-1">
                {t.propertiesExtra.neighborhood}
              </label>
              <select
                value={search.neighborhood ?? ""}
                onChange={(e) => setParam("neighborhood", e.target.value || undefined)}
                className="w-full rounded-[6px] border border-[#DEE0DD] bg-[#F7F6F2] px-3 py-1.5 text-[13px] text-[#163038]"
              >
                <option value="">{t.propertiesExtra.allNeighborhoods}</option>
                {neighborhoodOptions.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C6F73] mb-1">
                {t.propertiesExtra.category}
              </label>
              <select
                value={search.category ?? ""}
                onChange={(e) => setParam("category", e.target.value || undefined)}
                className="w-full rounded-[6px] border border-[#DEE0DD] bg-[#F7F6F2] px-3 py-1.5 text-[13px] text-[#163038]"
              >
                <option value="">{t.propertiesExtra.allCategories}</option>
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C6F73] mb-1">
                {t.propertiesExtra.project}
              </label>
              <select
                value={search.project ?? ""}
                onChange={(e) => setParam("project", e.target.value || undefined)}
                className="w-full rounded-[6px] border border-[#DEE0DD] bg-[#F7F6F2] px-3 py-1.5 text-[13px] text-[#163038]"
              >
                <option value="">{t.propertiesExtra.allDevelopments}</option>
                {projectOptions.map((proj) => (
                  <option key={proj} value={proj}>
                    {proj}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C6F73] mb-1">
                {t.propertiesExtra.completionStatus}
              </label>
              <select
                value={search.completionStatus ?? ""}
                onChange={(e) => setParam("completionStatus", e.target.value || undefined)}
                className="w-full rounded-[6px] border border-[#DEE0DD] bg-[#F7F6F2] px-3 py-1.5 text-[13px] text-[#163038]"
              >
                <option value="">{t.propertiesExtra.anyStatus}</option>
                <option value="Ready">{t.propertiesExtra.ready}</option>
                <option value="Under Construction">{t.propertiesExtra.underConstruction}</option>
                <option value="Off-Plan">{t.propertiesExtra.offPlan}</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C6F73] mb-1">
                {t.propertiesExtra.minArea}
              </label>
              <input
                type="number"
                placeholder="80"
                value={search.minArea ?? ""}
                onChange={(e) =>
                  setParam("minArea", e.target.value ? Number(e.target.value) : undefined)
                }
                className="w-full rounded-[6px] border border-[#DEE0DD] bg-[#F7F6F2] px-3 py-1.5 text-[13px] text-[#163038]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C6F73] mb-1">
                {t.propertiesExtra.maxArea}
              </label>
              <input
                type="number"
                placeholder="500"
                value={search.maxArea ?? ""}
                onChange={(e) =>
                  setParam("maxArea", e.target.value ? Number(e.target.value) : undefined)
                }
                className="w-full rounded-[6px] border border-[#DEE0DD] bg-[#F7F6F2] px-3 py-1.5 text-[13px] text-[#163038]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C6F73] mb-1">
                {t.propertiesExtra.minPrice}
              </label>
              <input
                type="number"
                placeholder="250000"
                value={search.minPrice ?? ""}
                onChange={(e) =>
                  setParam("minPrice", e.target.value ? Number(e.target.value) : undefined)
                }
                className="w-full rounded-[6px] border border-[#DEE0DD] bg-[#F7F6F2] px-3 py-1.5 text-[13px] text-[#163038]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C6F73] mb-1">
                {t.propertiesExtra.maxPrice}
              </label>
              <input
                type="number"
                placeholder="e.g. 1500000"
                value={search.maxPrice ?? ""}
                onChange={(e) =>
                  setParam("maxPrice", e.target.value ? Number(e.target.value) : undefined)
                }
                className="w-full rounded-[6px] border border-[#DEE0DD] bg-[#F7F6F2] px-3 py-1.5 text-[13px] text-[#163038]"
              />
            </div>
          </div>
        )}
      </section>

      {/* 3. Caldren Results Row (.framer-1tr7ym2: max-w 1312px, pt-36px pb-28px px-64px, space-between) */}
      <section
        data-framer-name="Results Row"
        className="mx-auto flex w-full max-w-[1312px] flex-wrap items-center justify-between gap-4 px-5 pt-8 pb-6 sm:px-8 lg:px-[64px] lg:pt-[36px] lg:pb-[28px]"
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[14px] font-normal tracking-[-0.01em] text-[#5C6F73]">
            <strong className="font-medium text-[#163038] tabular-nums">{list.length}</strong>{" "}
            {t.properties.showingCount}
          </span>

          <span className="text-[#163038]/20">|</span>

          <button
            type="button"
            onClick={() => setParam("cbiOnly", search.cbiOnly ? undefined : true)}
            aria-pressed={Boolean(search.cbiOnly)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] transition-colors ${
              search.cbiOnly
                ? "border-[#163038] bg-[#163038] text-white"
                : "border-[#DEE0DD] bg-white text-[#163038] hover:border-[#163038]"
            }`}
          >
            <span>{t.properties.cbiOnly}</span>
          </button>

          <button
            type="button"
            onClick={() => setParam("savedOnly", search.savedOnly ? undefined : true)}
            aria-pressed={Boolean(search.savedOnly)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] transition-colors ${
              search.savedOnly
                ? "border-[#C5A059] bg-[#C5A059] text-white"
                : "border-[#DEE0DD] bg-white text-[#163038] hover:border-[#163038]"
            }`}
          >
            <Heart className={`h-3 w-3 ${search.savedOnly ? "fill-current" : ""}`} />
            <span>
              {t.properties.savedOnly} ({savedIds.length})
            </span>
          </button>

          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.12em] text-[#5C6F73] transition-colors hover:text-[#163038]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{t.properties.resetFilters}</span>
          </button>
        </div>

        {/* Right: Caldren Sort Trigger & Dropdown (.framer-10m6c9y / .framer-cjwmkm) */}
        <div className="relative flex items-center gap-2">
          <label htmlFor="f-sort" className="text-[14px] text-[#5C6F73]">
            {t.properties.sortBy}:
          </label>
          <select
            id="f-sort"
            value={search.sort ?? ""}
            onChange={(e) => setParam("sort", e.target.value || undefined)}
            className="cursor-pointer appearance-none bg-transparent pr-5 text-[14px] font-medium text-[#163038] focus:outline-none"
          >
            {sortOptions.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            aria-label="Open sort menu"
            onClick={() => setOpenDropdown((prev) => (prev === "sort" ? null : "sort"))}
            className="inline-flex items-center justify-center text-[#163038]"
          >
            <ChevronDown className="h-4 w-4" />
          </button>

          {openDropdown === "sort" && (
            <div className="absolute top-full right-0 z-30 mt-2 flex w-[220px] flex-col gap-0.5 rounded-[6px] border border-[#DEE0DD] bg-white p-2 shadow-[0_24px_60px_rgba(22,48,56,0.12)]">
              {sortOptions.map((opt) => {
                const isSelected = (search.sort ?? "") === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setParam("sort", opt.key || undefined);
                      setOpenDropdown(null);
                    }}
                    className={`flex items-center justify-between rounded-[4px] px-3.5 py-2.5 text-left text-[14px] transition-all hover:translate-x-1 hover:bg-[#F7F6F2] ${
                      isSelected ? "font-medium text-[#163038]" : "text-[#5C6F73]"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 text-[#163038]" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 4. Caldren 3-Column Property Grid (.framer-gyeasi: max-w 1312px, grid-cols-3, gap 56px 24px, pb-120px) */}
      <section
        data-framer-name="Grid Section"
        className="mx-auto w-full max-w-[1312px] px-5 pb-24 sm:px-8 lg:px-[64px] lg:pb-[120px]"
      >
        {catalogue.isPending ? (
          <div className="py-24 text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#163038] border-t-transparent" />
            <p className="mt-4 text-sm text-[#5C6F73]">{t.common.loading}</p>
          </div>
        ) : catalogue.isError ? (
          <div className="rounded-[6px] border border-red-500/20 bg-red-500/5 p-12 text-center">
            <h3 className="text-xl font-medium text-[#163038]">{t.common.error}</h3>
            <button
              type="button"
              onClick={() => void catalogue.refetch()}
              className="mt-6 inline-flex items-center rounded-full bg-[#163038] px-6 py-2.5 text-xs font-medium uppercase tracking-widest text-white"
            >
              {t.common.retry}
            </button>
          </div>
        ) : list.length === 0 ? (
          <div className="rounded-[6px] border border-[#DEE0DD] bg-[#F7F6F2] p-12 text-center">
            <SlidersHorizontal className="mx-auto h-6 w-6 text-[#C5A059]" />
            <h3 className="mt-4 text-[24px] font-normal tracking-[-0.02em] text-[#163038]">
              {t.properties.noResultsTitle}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-[14px] text-[#5C6F73]">
              {t.properties.noResultsDesc}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex h-[44px] items-center justify-center rounded-full bg-[#163038] px-6 text-[13px] font-medium text-white"
              >
                {t.properties.resetFilters}
              </button>
              <Link
                to="/contact"
                className="inline-flex h-[44px] items-center justify-center rounded-full border border-[#DEE0DD] bg-white px-6 text-[13px] font-medium text-[#163038] no-underline"
              >
                {t.cta.requestConsultation}
              </Link>
            </div>
          </div>
        ) : search.view === "list" ? (
          <>
            <div className="flex flex-col gap-5">
              {visibleList.map((r) => (
                <PropertyListRow key={r.slug} r={r} />
              ))}
            </div>
            {list.length > PAGE_SIZE && (
              <div className="mt-10 flex flex-col items-center justify-center gap-3 border-t border-[#DEE0DD] pt-8 text-center">
                <p className="text-xs font-medium text-[#5C6F73]">
                  Showing {visibleList.length} of {list.length} properties
                </p>
                {hasMoreProperties && (
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                      className="inline-flex h-11 items-center justify-center rounded-full bg-[#163038] px-7 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#0E2228]"
                    >
                      Load More Properties ({list.length - visibleList.length} remaining)
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibleCount(list.length)}
                      className="inline-flex h-11 items-center justify-center rounded-full border border-[#DEE0DD] bg-white px-5 text-xs font-medium text-[#163038] transition-colors hover:border-[#163038]"
                    >
                      Show All ({list.length})
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        ) : search.view === "map" ? (
          <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
            <div className="relative min-h-[520px] overflow-hidden rounded-[8px] border border-[#DEE0DD] bg-[#163038] p-6 text-white flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C5A059]">
                    {t.propertiesExtra.atlasEyebrow}
                  </p>
                  <h3 className="mt-1 text-xl font-medium">
                    {t.propertiesExtra.atlasTitle} ({list.length})
                  </h3>
                </div>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs">
                  {t.propertiesExtra.atlasHint}
                </span>
              </div>

              <div className="my-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {list.map((r) => {
                  const isActive = (selectedMapSlug ?? list[0]?.slug) === r.slug;
                  const coords = r.details["coordinates"] as
                    | { lat?: number; lng?: number }
                    | undefined;
                  return (
                    <button
                      key={r.slug}
                      type="button"
                      onClick={() => setSelectedMapSlug(r.slug)}
                      className={`flex flex-col items-start gap-1 rounded-[6px] border p-3 text-left transition-all ${
                        isActive
                          ? "border-[#C5A059] bg-[#C5A059]/20 text-white"
                          : "border-white/15 bg-white/5 text-white/80 hover:border-white/40"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C5A059]">
                        <MapPin className="h-3 w-3" /> {r.location_label || r.city}
                      </span>
                      <span className="line-clamp-1 text-xs font-medium">{r.marketing_title}</span>
                      {coords?.lat && coords?.lng && (
                        <span className="font-mono text-[10px] text-white/50">
                          {coords.lat.toFixed(3)}°, {coords.lng.toFixed(3)}°
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-white/60">{t.propertiesExtra.atlasFooter}</p>
            </div>

            <div>
              {(() => {
                const activeProp = list.find((r) => r.slug === selectedMapSlug) ?? list[0];
                return activeProp ? <PropertyCard r={activeProp} index={0} /> : null;
              })()}
            </div>
          </div>
        ) : (
          <>
            <div
              ref={gridRef}
              className="grid grid-cols-1 gap-x-[28px] gap-y-[32px] md:grid-cols-2 lg:grid-cols-3 lg:gap-y-[40px]"
            >
              {visibleList.map((r, index) => (
                <div key={r.slug} data-prop-card-item>
                  <PropertyCard r={r} index={index} />
                </div>
              ))}
            </div>

            {list.length > PAGE_SIZE && (
              <div
                data-properties-pagination
                className="mt-12 flex flex-col items-center justify-center gap-3.5 border-t border-[#DEE0DD] pt-8 text-center"
              >
                <p className="text-xs font-medium text-[#5C6F73]">
                  Showing {visibleList.length} of {list.length} properties
                </p>
                {hasMoreProperties && (
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                      className="inline-flex h-11 items-center justify-center rounded-full bg-[#163038] px-7 text-xs font-semibold uppercase tracking-wider text-white shadow-xs transition-colors hover:bg-[#0E2228]"
                    >
                      Load More Properties ({list.length - visibleList.length} remaining)
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibleCount(list.length)}
                      className="inline-flex h-11 items-center justify-center rounded-full border border-[#DEE0DD] bg-white px-5 text-xs font-medium text-[#163038] transition-colors hover:border-[#163038]"
                    >
                      Show All ({list.length})
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
