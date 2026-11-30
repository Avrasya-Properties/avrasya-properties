// Browser-only demo repository. These role checks are UX rules, not backend security.
import { useSyncExternalStore } from "react";
import { websiteChanged } from "@/lib/website-sync";
import {
  contactMatch,
  exactBudget,
  requireAmount,
  requireDate,
  requireEnum,
  requireText,
  validateDealSelection,
  validateSettings,
  validateWorkspace,
} from "./domain.js";
import {
  properties as sourceRecords,
  getPropertyMedia,
  PROPERTY_CATEGORIES,
  DEFAULT_AMENITY_CATALOG,
  type GalleryItem,
  type FloorPlanItem,
  type PropertyDocumentItem,
  type PropertySpecs,
  type PropertyPaymentPlan,
  type PropertyTranslation,
} from "@/data/properties";
import { defaultRegions, type Region } from "@/data/regions";

export type Role = "admin" | "manager" | "agent" | "viewer";
export type User = { id: string; name: string; email: string; role: Role };
export const USERS: User[] = [
  { id: "u1", name: "Selin Arda", email: "admin@avrasya.test", role: "admin" },
  { id: "u2", name: "Murat Kaya", email: "manager@avrasya.test", role: "manager" },
  { id: "u3", name: "Elif Demir", email: "agent@avrasya.test", role: "agent" },
  { id: "u4", name: "Can Yılmaz", email: "viewer@avrasya.test", role: "viewer" },
];
export const DEMO_PASSWORD = "AvrasyaDemo!26";
export const DEMO_ENABLED =
  import.meta.env.DEV || import.meta.env["VITE_ENABLE_ADMIN_DEMO"] === "true";

export const AVAIL = [
  "Unknown",
  "Available",
  "Under Offer",
  "Reserved",
  "Sold",
  "Rented",
  "Coming Soon",
  "Unavailable",
  "Off Market",
] as const;
export const PUBL = ["Draft", "In Review", "Published", "Archived"] as const;
export const LEAD_STAGES = [
  "New",
  "Contacted",
  "Qualified",
  "Viewing",
  "Negotiation",
  "Converted",
  "Lost",
  "On Hold",
] as const;
export const DEAL_STAGES = [
  "Opportunity",
  "Offer Prepared",
  "Offer Accepted",
  "Reserved",
  "Due Diligence",
  "Contract",
  "Won",
  "Lost",
] as const;
export const SOURCES = ["Website", "WhatsApp", "Phone", "Referral", "Walk-in", "Campaign"] as const;
export type Currency = "USD" | "TRY" | "EUR" | "GBP";

export type Property = {
  galleryImages?: string[] | undefined;
  galleryItems?: GalleryItem[] | undefined;
  floorPlan?: string | null | undefined;
  floorPlans?: FloorPlanItem[] | undefined;
  documents?: PropertyDocumentItem[] | undefined;
  highlights?: string[] | undefined;
  id: string;
  ref: string;
  slug: string;
  title: string;
  shortDescription?: string | undefined;
  district: string;
  neighborhood?: string | undefined;
  city: string;
  type: string;
  propertyCategory?: string | undefined;
  layout: string | null;
  bedrooms?: number | null | undefined;
  bathrooms: number | null;
  livingRooms?: number | null | undefined;
  grossM2: number | null;
  netM2: number | null;
  areaM2: number | null;
  amount: number | null;
  originalPrice?: number | null | undefined;
  discountedPrice?: number | null | undefined;
  rentalPrice?: number | null | undefined;
  pricePerM2?: number | null | undefined;
  priceVisibility?: "show" | "on-request" | "hide" | undefined;
  lastPriceUpdate?: string | null | undefined;
  paymentPlan?: PropertyPaymentPlan | undefined;
  currency: Currency | null;
  mode: "sale" | "rent";
  priceType: "fixed" | "from" | "on-request";
  priceBasis?: string | undefined;
  availability: (typeof AVAIL)[number];
  publication: (typeof PUBL)[number];
  featured?: boolean | undefined;
  agentId: string;
  cover: string | null;
  description: string;
  project: string;
  developer?: string | undefined;
  address?: string | undefined;
  coordinates?: { lat: number; lng: number } | null | undefined;
  specs?: PropertySpecs | undefined;
  virtualTourUrl?: string | undefined;
  videoUrl?: string | undefined;
  model3dUrl?: string | undefined;
  translations?: Record<string, PropertyTranslation> | undefined;
  createdAt?: string | undefined;
  updatedAt: string;
  sourceNote?: string | undefined;
  cbiEligible?: boolean | undefined;
  side?: "Europe" | "Asia" | "unknown" | undefined;
  tapuStatus?: string | undefined;
  seo_title?: string | undefined;
  seo_description?: string | undefined;
  og_image_url?: string | undefined;
};
export type Contact = {
  id: string;
  name: string;
  kind: "person" | "company";
  email: string;
  phone: string;
  roles: string[];
  language: string;
  agentId: string;
  notes: string;
};
export type Lead = {
  id: string;
  contactId: string;
  source: string;
  agentId: string;
  districts: string;
  layout: string;
  budgetMin: number | null;
  budgetMax: number | null;
  currency: Currency;
  stage: (typeof LEAD_STAGES)[number];
  lossReason?: string;
  nextFollowUp: string | null;
  shortlist: string[];
  dealId?: string;
};
export type Task = {
  id: string;
  title: string;
  assigneeId: string;
  due: string;
  priority: "Low" | "Normal" | "High";
  done: boolean;
  link?: { kind: string; id: string };
};
export type Viewing = {
  id: string;
  contactId: string;
  propertyId: string;
  agentId: string;
  start: string;
  end: string;
  status: "Scheduled" | "Confirmed" | "Completed" | "Cancelled" | "No-show";
  notes: string;
};
export type Deal = {
  id: string;
  title: string;
  contactId: string;
  leadId?: string;
  propertyIds: string[];
  agentId: string;
  stage: (typeof DEAL_STAGES)[number];
  amount: number | null;
  currency: Currency;
  expectedClose: string | null;
};
export type Activity = {
  id: string;
  at: string;
  userId: string;
  kind: string;
  text: string;
  ref?: { kind: string; id: string };
};

export type Inquiry = {
  id: string;
  name: string;
  email: string;
  phone: string;
  topic: string;
  budget: string;
  message: string;
  source:
    | "Website Consultation"
    | "WhatsApp Click"
    | "Contact Brief"
    | "Property Modal"
    | "Hero Section";
  propertySlug?: string | undefined;
  status: "New" | "Contacted" | "In Progress" | "Completed" | "Archived" | "Qualified";
  createdAt: string;
  notes?: string | undefined;
  leadId?: string | undefined;
  agentId?: string | undefined;
};

export type BudgetRange = {
  id: string;
  label: string;
  min: number;
  max: number;
};

export type NavigationItem = {
  label: string;
  href: string;
  order: number;
  is_visible: boolean;
};

export type FooterColumn = {
  title: string;
  links: Array<{ label: string; href: string }>;
};

export type FooterSettings = {
  columns: FooterColumn[];
  note?: string | undefined;
  copyrightText?: string | undefined;
  contactOverrides?:
    | {
        email?: string | undefined;
        phone?: string | undefined;
        address?: string | undefined;
      }
    | undefined;
};

export type HeaderCtaSettings = {
  label: string;
  href: string;
  is_visible: boolean;
};

export const DEFAULT_NAVIGATION_ITEMS: NavigationItem[] = [
  { label: "Home", href: "/", order: 1, is_visible: true },
  { label: "Properties", href: "/properties", order: 2, is_visible: true },
  { label: "Locations", href: "/locations", order: 3, is_visible: true },
  { label: "Services", href: "/services", order: 4, is_visible: true },
  { label: "Citizenship", href: "/citizenship", order: 5, is_visible: true },
  { label: "Why Türkiye", href: "/why-turkiye", order: 6, is_visible: true },
  { label: "Calculator", href: "/calculator", order: 7, is_visible: true },
  { label: "About", href: "/about", order: 8, is_visible: true },
  { label: "Contact", href: "/contact", order: 9, is_visible: true },
];

export const DEFAULT_FOOTER_SETTINGS: FooterSettings = {
  columns: [
    {
      title: "Quick Links",
      links: [
        { label: "Home", href: "/" },
        { label: "About", href: "/about" },
        { label: "Properties", href: "/properties" },
        { label: "Services", href: "/services" },
      ],
    },
    {
      title: "Explore",
      links: [
        { label: "Locations", href: "/locations" },
        { label: "Citizenship", href: "/citizenship" },
        { label: "Why Türkiye", href: "/why-turkiye" },
        { label: "Calculator", href: "/calculator" },
      ],
    },
  ],
  note: "Built to last. Delivered with precision.",
  copyrightText: "Avrasya Properties Group — Luxury Real Estate & Advisory.",
};

export interface PartnerItem {
  id: string;
  name: string;
  logo: string;
  website?: string | undefined;
  sortOrder: number;
  is_visible: boolean;
}

export const DEFAULT_PARTNERS: PartnerItem[] = [
  {
    id: "partner-initiate",
    name: "The Initiate Consultancy",
    logo: "/images/partners/the-initiate.png",
    website: "https://theinitiate.com",
    sortOrder: 1,
    is_visible: true,
  },
  {
    id: "partner-tez-gayrimenkul",
    name: "Tez Gayrimenkul",
    logo: "/images/partners/tez-gayrimenkul.png",
    website: "https://tezgayrimenkul.com",
    sortOrder: 2,
    is_visible: true,
  },
  {
    id: "partner-tez-tercume",
    name: "Tezz Tercüme",
    logo: "/images/partners/tez-tercume.png",
    website: "https://teztercume.com",
    sortOrder: 3,
    is_visible: true,
  },
  {
    id: "partner-merkad",
    name: "Merkad Turizm",
    logo: "/images/partners/merkad-turizm.png",
    website: "https://merkadturizm.com",
    sortOrder: 4,
    is_visible: true,
  },
  {
    id: "partner-ryans",
    name: "Ryans",
    logo: "/images/partners/ryans.png",
    website: "https://ryans.com.tr",
    sortOrder: 5,
    is_visible: true,
  },
];

export interface AnnouncementItem {
  id: string;
  text: string;
  href?: string | undefined;
  enabled: boolean;
  order: number;
}

export const DEFAULT_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: "ann-1",
    text: "NEW RESIDENCE PERMIT OPTIONS — $150,000 FOR 3 YEARS | $200,000 FOR 5 YEARS",
    href: "/citizenship#residence-permit-options",
    enabled: true,
    order: 1,
  },
  {
    id: "ann-2",
    text: "TURKISH CITIZENSHIP BY INVESTMENT — QUALIFYING INVESTMENT FROM $400,000",
    href: "/citizenship",
    enabled: true,
    order: 2,
  },
  {
    id: "ann-3",
    text: "EXPLORE OUR LATEST PROPERTY OPPORTUNITIES IN ISTANBUL",
    href: "/properties",
    enabled: true,
    order: 3,
  },
  {
    id: "ann-4",
    text: "BOOK A PRIVATE CONSULTATION WITH OUR ADVISORY TEAM",
    href: "/contact",
    enabled: true,
    order: 4,
  },
];

/**
 * Splits a `"|"`-separated announcement string into clean, trimmed, deduplicated headlines.
 * Preserves the internal `"|"` separator when joining two adjacent dollar/year residence-permit tier clauses
 * such as `"$150,000 FOR 3 YEARS | $200,000 FOR 5 YEARS"`.
 */
export function parsePipeSeparatedAnnouncements(raw: string): string[] {
  if (!raw || typeof raw !== "string") return [];
  const pieces = raw.split("|").map((s) => s.trim());
  const merged: string[] = [];
  for (const part of pieces) {
    if (!part) continue;
    const prev = merged[merged.length - 1];
    if (
      prev &&
      /\$\d[\d,]*\s+FOR\s+\d+\s+YEARS$/i.test(prev) &&
      /^\$\d[\d,]*\s+FOR\s+\d+\s+YEARS/i.test(part)
    ) {
      merged[merged.length - 1] = `${prev} | ${part}`;
    } else {
      merged.push(part);
    }
  }
  const seen = new Set<string>();
  const deduped: string[] = [];
  for (const item of merged) {
    const key = item.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(item);
    }
  }
  return deduped;
}

export function serializeAnnouncementsToText(items: AnnouncementItem[]): string {
  return [...items]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .filter((item) => item.enabled !== false && item.text.trim().length > 0)
    .map((item) => item.text.trim())
    .join(" | ");
}

export function resolveAnnouncementsList(
  settings?: Partial<SiteSettings> | null,
): AnnouncementItem[] {
  let parsedFromDesign: AnnouncementItem[] = [];
  const rawDesignJson = settings?.websiteDesign?.["announcements"];
  if (typeof rawDesignJson === "string" && rawDesignJson.trim()) {
    try {
      const candidate: unknown = JSON.parse(rawDesignJson);
      if (Array.isArray(candidate)) {
        parsedFromDesign = candidate
          .filter(
            (x): x is AnnouncementItem =>
              Boolean(x) && typeof x === "object" && typeof (x as AnnouncementItem).text === "string",
          )
          .map((item, idx) => ({
            id: typeof item.id === "string" && item.id.trim() ? item.id.trim() : `ann-${idx + 1}`,
            text: item.text.trim(),
            href: typeof item.href === "string" && item.href.trim() ? item.href.trim() : undefined,
            enabled: item.enabled !== false,
            order: typeof item.order === "number" ? item.order : idx + 1,
          }))
          .filter((item) => item.text.length > 0)
          .sort((a, b) => a.order - b.order);
      }
    } catch {
      /* intentionally ignored */
    }
  }

  const rawText = typeof settings?.announcementText === "string" ? settings.announcementText.trim() : "";
  if (parsedFromDesign.length > 0) {
    const serialized = serializeAnnouncementsToText(parsedFromDesign);
    if (!rawText || rawText === serialized) {
      return parsedFromDesign;
    }
    const existingByText = new Map<string, AnnouncementItem>();
    for (const item of [...DEFAULT_ANNOUNCEMENTS, ...parsedFromDesign]) {
      existingByText.set(item.text.trim().toLowerCase(), item);
    }
    const parsedLines = parsePipeSeparatedAnnouncements(rawText);
    if (parsedLines.length > 0) {
      return parsedLines.map((line, idx) => {
        const match = existingByText.get(line.toLowerCase());
        return {
          id: match?.id ?? `ann-custom-${idx + 1}`,
          text: line,
          href: match?.href,
          enabled: true,
          order: idx + 1,
        };
      });
    }
    return parsedFromDesign;
  }

  if (rawText) {
    const existingByText = new Map<string, AnnouncementItem>();
    for (const item of DEFAULT_ANNOUNCEMENTS) {
      existingByText.set(item.text.trim().toLowerCase(), item);
    }
    return parsePipeSeparatedAnnouncements(rawText).map((line, idx) => {
      const match = existingByText.get(line.toLowerCase());
      return {
        id: match?.id ?? `ann-custom-${idx + 1}`,
        text: line,
        href: match?.href,
        enabled: true,
        order: idx + 1,
      };
    });
  }

  return DEFAULT_ANNOUNCEMENTS.map((item) => ({ ...item }));
}

export type HomepageSectionConfig = {
  id: string;
  label: string;
  description: string;
  visible: boolean;
  order: number;
};

export const DEFAULT_HOMEPAGE_SECTIONS: HomepageSectionConfig[] = [
  {
    id: "hero",
    label: "Hero Banner",
    description: "Main hero headline, quick enquiry & featured backdrop",
    visible: true,
    order: 1,
  },
  {
    id: "about",
    label: "About & Credibility",
    description: "Advisory introduction, heritage statement & portfolio metrics",
    visible: true,
    order: 2,
  },
  {
    id: "locations",
    label: "Explore Locations",
    description: "Istanbul districts, regions & European/Asian side showcase",
    visible: true,
    order: 3,
  },
  {
    id: "projects",
    label: "Featured Properties",
    description: "Curated residential & investment properties showcase",
    visible: true,
    order: 4,
  },
  {
    id: "why-turkiye",
    label: "Why Türkiye",
    description: "Investment fundamentals, citizenship threshold & market case",
    visible: true,
    order: 5,
  },
  {
    id: "services",
    label: "Advisory Services",
    description: "End-to-end acquisition, legal due diligence & citizenship services",
    visible: true,
    order: 6,
  },
  {
    id: "partners",
    label: "Trusted Partners",
    description: "Partner logos strip & institutional alliances",
    visible: true,
    order: 7,
  },
  {
    id: "cta",
    label: "Consultation CTA",
    description: "Closing private advisory call-to-action banner",
    visible: true,
    order: 8,
  },
];

export function resolveHomepageSections(
  settings?: Partial<SiteSettings> | null,
): HomepageSectionConfig[] {
  const defaultsById = new Map(DEFAULT_HOMEPAGE_SECTIONS.map((sec) => [sec.id, sec]));
  const raw = settings?.websiteDesign?.["homepageSections"];
  if (typeof raw !== "string" || !raw.trim()) {
    return DEFAULT_HOMEPAGE_SECTIONS.map((sec) => ({ ...sec }));
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return DEFAULT_HOMEPAGE_SECTIONS.map((sec) => ({ ...sec }));
  }

  if (!Array.isArray(parsed) || parsed.length === 0) {
    return DEFAULT_HOMEPAGE_SECTIONS.map((sec) => ({ ...sec }));
  }

  const seen = new Set<string>();
  const resolved: HomepageSectionConfig[] = [];

  parsed.forEach((entry, idx) => {
    if (!entry || typeof entry !== "object") return;
    const item = entry as Partial<HomepageSectionConfig>;
    if (typeof item.id !== "string" || !item.id.trim() || seen.has(item.id)) return;
    const def = defaultsById.get(item.id);
    seen.add(item.id);
    resolved.push({
      id: item.id,
      label: typeof item.label === "string" && item.label.trim() ? item.label : def?.label || item.id,
      description:
        typeof item.description === "string" && item.description.trim()
          ? item.description
          : def?.description || "",
      visible: item.visible !== false,
      order: typeof item.order === "number" && Number.isFinite(item.order) ? item.order : idx + 1,
    });
  });

  if (resolved.length === 0) {
    return DEFAULT_HOMEPAGE_SECTIONS.map((sec) => ({ ...sec }));
  }

  let maxOrder = resolved.reduce((max, sec) => Math.max(max, sec.order), 0);
  for (const def of DEFAULT_HOMEPAGE_SECTIONS) {
    if (!seen.has(def.id)) {
      maxOrder += 1;
      resolved.push({ ...def, order: maxOrder });
    }
  }

  return resolved.sort((a, b) => a.order - b.order);
}

export type SiteSettings = {
  websiteDesign?: Record<string, string> | undefined;
  navigationItems?: NavigationItem[] | undefined;
  footerSettings?: FooterSettings | undefined;
  headerCta?: HeaderCtaSettings | undefined;
  partners?: PartnerItem[] | undefined;
  companyName: string;
  registeredEntity: string;
  taxOffice: string;
  licenseNo: string;
  tagline: string;
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  advisoryHours: string;
  heroHeadline: string;
  heroSubtitle: string;
  eyebrowText: string;
  cbiThresholdUsd: number;
  preloaderOpacity: number;
  exchangeRateEur: number;
  exchangeRateTry: number;
  exchangeRateGbp: number;
  enableFrankfurterSync: boolean;
  announcementText: string;
  announcementActive: boolean;
  districts: string[];
  regions: Region[];
  layouts: string[];
  propertyCategories?: string[] | undefined;
  amenityCatalog?: string[] | undefined;
  budgetRanges: BudgetRange[];
  siteTitle: string;
  metaDescription: string;
  siteUrl: string;
  ogImage: string;
  keywords: string;
  googleVerification: string;
  indexingEnabled: boolean;
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  websiteDesign: {
    navigation: JSON.stringify(DEFAULT_NAVIGATION_ITEMS),
    footer: JSON.stringify(DEFAULT_FOOTER_SETTINGS),
    footerNote: DEFAULT_FOOTER_SETTINGS.note || "",
    partners: JSON.stringify(DEFAULT_PARTNERS),
    announcements: JSON.stringify(DEFAULT_ANNOUNCEMENTS),
    header_cta: JSON.stringify({
      label: "Book Consultation",
      href: "/contact",
      is_visible: true,
    }),
  },
  navigationItems: DEFAULT_NAVIGATION_ITEMS,
  footerSettings: DEFAULT_FOOTER_SETTINGS,
  partners: DEFAULT_PARTNERS,
  headerCta: {
    label: "Book Consultation",
    href: "/contact",
    is_visible: true,
  },
  companyName: "Avrasya Properties Group",
  registeredEntity: "Avrasya Properties Group",
  taxOffice: "Üsküdar / İstanbul",
  licenseNo: "",
  tagline: "Your Future Starts with the Right Investment.",
  email: "info@avrasyaproperties.com",
  phone: "+90 545 924 80 42",
  whatsapp: "https://wa.me/905459248042",
  address: "Mecidiyeköy Mah., Hark Sk. No: 6 A, 34387 Şişli/İstanbul",
  advisoryHours: "Mon – Fri: 09:30 – 18:30 TRT | Sat: By Private Appointment",
  heroHeadline: "Find your place in Istanbul. Invest in what comes next.",
  heroSubtitle:
    "Discover exceptional homes and investment opportunities across Türkiye, with trusted guidance at every step.",
  eyebrowText: "Istanbul Portfolio Collection",
  cbiThresholdUsd: 400000,
  preloaderOpacity: 0.5,
  exchangeRateEur: 0.892,
  exchangeRateTry: 49.17,
  exchangeRateGbp: 0.756,
  enableFrankfurterSync: true,
  announcementText: serializeAnnouncementsToText(DEFAULT_ANNOUNCEMENTS),
  announcementActive: true,
  districts: [
    "Maslak",
    "Şişli",
    "Beşiktaş",
    "Kadıköy",
    "Sarıyer",
    "Üsküdar",
    "Beyoğlu",
    "Bakırköy",
    "Ataşehir",
    "Göktürk",
    "Bomonti",
    "Zekeriyaköy",
    "Ümraniye",
  ],
  regions: defaultRegions(),
  layouts: [
    "Studio",
    "1+1",
    "2+1",
    "3+1",
    "4+1",
    "5+1",
    "Duplex",
    "Penthouse",
    "Waterfront Villa",
    "Commercial",
  ],
  propertyCategories: [...PROPERTY_CATEGORIES],
  amenityCatalog: [...DEFAULT_AMENITY_CATALOG],
  budgetRanges: [
    { id: "u300", label: "Up to $300,000", min: 0, max: 300000 },
    { id: "300-450", label: "$300,000 – $450,000", min: 300000, max: 450000 },
    { id: "450-600", label: "$450,000 – $600,000", min: 450000, max: 600000 },
    { id: "600-1m", label: "$600,000 – $1,000,000", min: 600000, max: 1000000 },
    { id: "1m-plus", label: "$1,000,000+", min: 1000000, max: 99999999 },
  ],
  siteTitle: "Avrasya Properties | Istanbul Luxury Real Estate & Advisory",
  metaDescription:
    "Istanbul property advisory for international buyers. Explore published property opportunities, independent legal review, and citizenship advisory services.",
  siteUrl: "https://avrasyaproperties.com",
  ogImage: "https://avrasyaproperties.com/images/properties/hero-main.jpg",
  keywords:
    "Istanbul real estate, Turkish citizenship by investment, luxury apartments Istanbul, Bosphorus property",
  googleVerification: "",
  indexingEnabled: true,
};

export type DB = {
  properties: Property[];
  deletedPropertyIds?: string[] | undefined;
  contacts: Contact[];
  leads: Lead[];
  tasks: Task[];
  viewings: Viewing[];
  deals: Deal[];
  inquiries: Inquiry[];
  siteSettings: SiteSettings;
  activity: Activity[];
  readNotes: string[];
  storageFiles?: import("./media/types").StorageFileRecord[];
};

const KEY = "avrasya-admin-db-v4";
const SKEY = "avrasya-admin-session";
const uid = () => crypto.randomUUID();
const day = (offset: number, h = 10) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  d.setHours(h, 0, 0, 0);
  return d.toISOString();
};

function seed(): DB {
  const agents = ["u2", "u3"];
  const props: Property[] = sourceRecords.map((r, i) => {
    const a = (b: string) => r.areas.find((x) => x.basis === b)?.value_m2 ?? null;
    const media = getPropertyMedia(r);
    const isDuplex = /duplex/i.test(r.layout_label ?? "") || /duplex/i.test(r.marketing_title);
    const isPackage = r.record_type === "package";
    return {
      id: `p${i + 1}`,
      ref: `AVR-${String(1001 + i)}`,
      slug: r.slug,
      title: r.marketing_title,
      shortDescription: String(r.details?.note ?? "").slice(0, 140),
      district: r.location_label ?? "",
      neighborhood:
        r.location_label === "Şişli"
          ? "Feriköy"
          : r.location_label === "Beşiktaş"
            ? "Levent"
            : r.location_label === "Sarıyer" || r.location_label === "Maslak"
              ? "Maslak"
              : "",
      city: r.city,
      type: r.record_type.replace("_", " "),
      propertyCategory: isPackage ? "Commercial property" : isDuplex ? "Duplex" : "Apartment",
      layout: r.layout_label,
      bedrooms: r.layout_label?.match(/(\d+)\s*\+/)
        ? Number(r.layout_label.match(/(\d+)\s*\+/)![1])
        : 1,
      bathrooms: isDuplex ? 2 : 1,
      livingRooms: 1,
      grossM2: a("gross"),
      netM2: a("net"),
      areaM2: a("unspecified"),
      amount: r.price.amount,
      currency: (r.price.currency as Currency) ?? null,
      mode: "sale",
      priceType:
        r.price.amount == null ? "on-request" : r.record_type === "project" ? "from" : "fixed",
      availability: r.availability_verified ? "Available" : "Unknown",
      publication: i % 5 === 3 ? "In Review" : i % 7 === 6 ? "Draft" : "Published",
      featured: i < 4,
      cbiEligible: r.details?.["cbi_verified"] === true || (r.price.amount ?? 0) >= 400000,
      agentId: agents[i % 2],
      cover: media.cover,
      galleryImages: media.gallery,
      galleryItems: media.galleryItems,
      floorPlan: media.floorPlan ?? null,
      floorPlans: media.floorPlans,
      highlights: media.highlights,
      project: String(r.details?.project ?? r.marketing_title.split(" — ")[0]),
      developer: "Avrasya Partner Developments",
      description: String(r.details?.note ?? ""),
      createdAt: day(-10 - i),
      updatedAt: day(-i % 9),
      sourceNote: (r.details?.claims_requiring_confirmation ?? []).join("; "),
      side: r.side,
      specs: {
        completionStatus: "Ready",
        furnishingStatus: "Unfurnished",
        parking: "Underground Assigned Parking",
        heatingSystem: "Central / Underfloor",
        viewType: r.side === "Europe" ? "City & Skyline View" : "Panoramic Urban View",
      },
    } as Property;
  });
  const contacts: Contact[] = [
    ["Amira Haddad", "amira.h@example.test", "+90 555 010 0001", "Arabic"],
    ["Jonas Weber", "jonas.weber@example.test", "+49 151 000 0002", "German"],
    ["Leyla Rahimi", "leyla@example.test", "+90 555 010 0003", "English"],
    ["Northgate Holdings", "office@northgate.test", "+44 20 0000 0004", "English"],
    ["A. Haddad", "AMIRA.H@example.test", "+905550100001", "Arabic"],
  ].map(
    ([name, email, phone, language], i) =>
      ({
        id: `c${i + 1}`,
        name,
        email,
        phone,
        language,
        kind: i === 3 ? "company" : "person",
        roles: ["buyer"],
        agentId: agents[i % 2],
        notes: "",
      }) as Contact,
  );
  const leads: Lead[] = [
    {
      id: "l1",
      contactId: "c1",
      source: "Website",
      agentId: "u3",
      districts: "Beylikdüzü",
      layout: "2+1",
      budgetMin: 150000,
      budgetMax: 250000,
      currency: "USD",
      stage: "New",
      nextFollowUp: day(-1),
      shortlist: [],
    },
    {
      id: "l2",
      contactId: "c2",
      source: "WhatsApp",
      agentId: "u2",
      districts: "Esenyurt",
      layout: "1+1",
      budgetMin: 80000,
      budgetMax: 140000,
      currency: "USD",
      stage: "Qualified",
      nextFollowUp: day(1),
      shortlist: ["p1"],
    },
    {
      id: "l3",
      contactId: "c3",
      source: "Referral",
      agentId: "u3",
      districts: "Kadıköy",
      layout: "3+1",
      budgetMin: 8000000,
      budgetMax: 15000000,
      currency: "TRY",
      stage: "Viewing",
      nextFollowUp: day(2),
      shortlist: [],
    },
    {
      id: "l4",
      contactId: "c4",
      source: "Campaign",
      agentId: "u2",
      districts: "",
      layout: "",
      budgetMin: null,
      budgetMax: null,
      currency: "USD",
      stage: "Negotiation",
      nextFollowUp: null,
      shortlist: [],
    },
  ];
  const inquiries: Inquiry[] = [
    {
      id: "inq-1",
      name: "Tariq Mansour",
      email: "tariq@example.test",
      phone: "+971 50 123 4567",
      topic: "Citizenship by Investment ($400k+)",
      budget: "$550,000",
      message:
        "Looking for 2 residential units qualifying for CBI with guaranteed title deed delivery before Q4.",
      source: "Website Consultation",
      status: "New",
      createdAt: day(0, 9),
      propertySlug: "rams-park-house-maslak-1-1xs",
    },
    {
      id: "inq-2",
      name: "Charlotte Dupont",
      email: "charlotte@example.test",
      phone: "+33 6 12 34 56 78",
      topic: "Property Selection",
      budget: "$750,000",
      message:
        "Interested in Bosphorus view apartments in Beşiktaş or Nişantaşı corridors for long-term rental.",
      source: "Contact Brief",
      status: "Contacted",
      createdAt: day(-1, 14),
      propertySlug: "besiktas-studio-package-500",
    },
    {
      id: "inq-3",
      name: "Alexander Becker",
      email: "alexander@example.test",
      phone: "+49 170 987 6543",
      topic: "Commercial / High-Yield Portfolio",
      budget: "$1,200,000",
      message:
        "Inquiring about Istanbul commercial floorplate or packaged residential units with SPK appraisal reports.",
      source: "WhatsApp Click",
      status: "Qualified",
      createdAt: day(-2, 11),
    },
    {
      id: "inq-4",
      name: "David Sterling",
      email: "david@example.test",
      phone: "+44 7700 900123",
      topic: "Turkish Citizenship (CBI)",
      budget: "$420,000",
      message:
        "Family relocation planning. Requesting full due diligence catalog and private viewing schedule for next week.",
      source: "Website Consultation",
      status: "New",
      createdAt: day(0, 16),
      propertySlug: "pearl-residence-topkapi-2-1",
    },
  ];
  return {
    properties: props,
    deletedPropertyIds: [],
    contacts,
    leads,
    inquiries,
    siteSettings: { ...DEFAULT_SITE_SETTINGS },
    tasks: [
      {
        id: "t1",
        title: "Call Amira about Beylikdüzü options",
        assigneeId: "u3",
        due: day(-1),
        priority: "High",
        done: false,
        link: { kind: "lead", id: "l1" },
      },
      {
        id: "t2",
        title: "Send floor plans to Jonas",
        assigneeId: "u2",
        due: day(0, 15),
        priority: "Normal",
        done: false,
        link: { kind: "lead", id: "l2" },
      },
      {
        id: "t3",
        title: "Verify delivery date with developer",
        assigneeId: "u2",
        due: day(3),
        priority: "Low",
        done: false,
      },
    ],
    viewings: [
      {
        id: "v1",
        contactId: "c3",
        propertyId: "p2",
        agentId: "u3",
        start: day(0, 14),
        end: day(0, 15),
        status: "Confirmed",
        notes: "",
      },
      {
        id: "v2",
        contactId: "c2",
        propertyId: "p1",
        agentId: "u2",
        start: day(2, 11),
        end: day(2, 12),
        status: "Scheduled",
        notes: "",
      },
    ],
    deals: [
      {
        id: "d1",
        title: "Northgate — package offer",
        contactId: "c4",
        leadId: "l4",
        propertyIds: ["p3"],
        agentId: "u2",
        stage: "Offer Prepared",
        amount: 420000,
        currency: "USD",
        expectedClose: day(30),
      },
    ],
    activity: [
      {
        id: "a1",
        at: day(-1, 9),
        userId: "u3",
        kind: "lead",
        text: "New website enquiry from Amira Haddad",
        ref: { kind: "lead", id: "l1" },
      },
    ],
    readNotes: [],
    storageFiles: [
      {
        id: "media-seed-1",
        bucket: "public-marketing",
        path: "properties/villa-bosphorus-01.webp",
        original_filename: "villa-bosphorus-01.webp",
        mime_type: "image/webp",
        file_size: 450 * 1024,
        folder: "properties",
        created_at: day(-5),
      },
      {
        id: "media-seed-2",
        bucket: "public-marketing",
        path: "properties/penthouse-terrace.jpg",
        original_filename: "penthouse-terrace.jpg",
        mime_type: "image/jpeg",
        file_size: 820 * 1024,
        folder: "properties",
        created_at: day(-4),
      },
      {
        id: "media-seed-3",
        bucket: "public-marketing",
        path: "hero/main-skyline.jpg",
        original_filename: "main-skyline.jpg",
        mime_type: "image/jpeg",
        file_size: 1.2 * 1024 * 1024,
        folder: "marketing",
        created_at: day(-3),
      },
      {
        id: "media-seed-4",
        bucket: "public-marketing",
        path: "brand/avrasya-logo-white.svg",
        original_filename: "avrasya-logo-white.svg",
        mime_type: "image/svg+xml",
        file_size: 15 * 1024,
        folder: "brand",
        created_at: day(-10),
      },
      {
        id: "media-seed-5",
        bucket: "public-marketing",
        path: "brochures/avrasya-investment-catalog-2026.pdf",
        original_filename: "avrasya-investment-catalog-2026.pdf",
        mime_type: "application/pdf",
        file_size: 3.4 * 1024 * 1024,
        folder: "brochures",
        created_at: day(-2),
      },
    ],
  };
}

const serverSnapshot: DB = {
  properties: [],
  deletedPropertyIds: [],
  contacts: [],
  leads: [],
  tasks: [],
  viewings: [],
  deals: [],
  inquiries: [],
  siteSettings: { ...DEFAULT_SITE_SETTINGS },
  activity: [],
  readNotes: [],
  storageFiles: [],
};
let db: DB | null = null;
let committed: DB | null = null;
const listeners = new Set<() => void>();
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
if (typeof window !== "undefined")
  window.addEventListener("storage", (event) => {
    if (event.key === KEY) {
      db = null;
      committed = null;
      listeners.forEach((l) => l());
    }
    if (event.key === SKEY) {
      session = undefined;
      listeners.forEach((l) => l());
    }
  });

export function load(): DB {
  if (typeof window === "undefined") return serverSnapshot;
  if (db) return db;
  const raw = localStorage.getItem(KEY);
  if (raw) {
    // Preserve existing business data; never rewrite legal identity or reset corrupt storage silently.
    const parsed = JSON.parse(raw) as DB;
    if (!parsed || !Array.isArray(parsed.properties))
      throw new Error("Stored workspace is invalid. Export it before restoring a valid backup.");
    if (!parsed.storageFiles) parsed.storageFiles = [];
    if (!Array.isArray(parsed.deletedPropertyIds)) parsed.deletedPropertyIds = [];
    db = parsed;
  } else {
    db = seed();
    localStorage.setItem(KEY, JSON.stringify(db));
  }
  committed = copy(db);
  return db!;
}
export function getDB(): DB {
  return load();
}
function edit(): DB {
  if (typeof window === "undefined")
    throw new Error("The demo workspace cannot be mutated during server rendering.");
  db = copy(load());
  return db;
}
function save() {
  try {
    const encoded = JSON.stringify(db);
    localStorage.setItem(KEY, encoded);
    // useSyncExternalStore requires a new snapshot identity after a mutation.
    db = JSON.parse(encoded) as DB;
    committed = copy(db);
  } catch {
    db = committed ? copy(committed) : null;
    throw new Error(
      "The browser could not save these changes. Free storage or export your workspace and try again.",
    );
  }
  window.dispatchEvent(new CustomEvent("site-settings-updated", { detail: db?.siteSettings }));
  listeners.forEach((l) => l());
  websiteChanged();
}
export function useDB(): DB {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    load,
    () => serverSnapshot,
  );
}

// ---------- session & permissions (DEMO ONLY, not security) ----------
let session: User | null | undefined;
export function getSession(): User | null {
  if (typeof window === "undefined" || !DEMO_ENABLED) return null;
  if (session === undefined) {
    const id = localStorage.getItem(SKEY);
    session = USERS.find((u) => u.id === id) ?? null;
  }
  return session;
}
export function useSession() {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    getSession,
    () => null,
  );
}
export function login(email: string, pw: string): User | null {
  if (!DEMO_ENABLED)
    throw new Error(
      "Demo login is disabled. The production authentication backend has not been connected.",
    );
  const u = USERS.find((x) => x.email === email.trim().toLowerCase());
  if (!u || pw !== DEMO_PASSWORD) return null;
  localStorage.setItem(SKEY, u.id);
  session = u;
  listeners.forEach((l) => l());
  return u;
}
export function logout() {
  localStorage.removeItem(SKEY);
  session = null;
  listeners.forEach((l) => l());
}

export type Action = "edit-inventory" | "delete-inventory" | "publish" | "edit-crm" | "admin";
export function can(u: User | null, action: Action, ownerId?: string): boolean {
  if (!u) return false;
  if (u.role === "admin") return true;
  if (u.role === "viewer") return false;
  if (u.role === "manager") return action !== "admin";
  return action === "edit-crm" && (ownerId == null || ownerId === u.id);
}
function guard(action: Action, ownerId?: string) {
  if (!can(getSession(), action, ownerId))
    throw new Error("Your demo role does not permit this action.");
}

// ---------- mutations ----------
function log(kind: string, text: string, ref?: Activity["ref"]) {
  load().activity.unshift({
    id: uid(),
    at: new Date().toISOString(),
    userId: getSession()?.id ?? "",
    kind,
    text,
    ref,
  } as Activity);
}
type Coll = "properties" | "contacts" | "leads" | "tasks" | "viewings" | "deals" | "inquiries";
const perm: Record<Coll, Action> = {
  properties: "edit-inventory",
  contacts: "edit-crm",
  leads: "edit-crm",
  tasks: "edit-crm",
  viewings: "edit-crm",
  deals: "edit-crm",
  inquiries: "edit-crm",
};
function ownerOf(coll: Coll, item: Record<string, unknown>): string | undefined {
  const owner = coll === "tasks" ? item["assigneeId"] : item["agentId"];
  return typeof owner === "string" ? owner : undefined;
}
function assertAccess(coll: Coll, item: Record<string, unknown>) {
  const owner = ownerOf(coll, item);
  const user = getSession();
  guard(perm[coll], owner);
  if (user?.role === "agent" && (!owner || owner !== user.id))
    throw new Error("Only your assigned records can be changed.");
}
export function upsert<T extends { id: string }>(
  coll: Coll,
  item: Record<string, unknown> & { id?: string },
  _ownerId?: string,
): T {
  const current = item.id
    ? (load()[coll] as unknown as Record<string, unknown>[]).find((x) => x["id"] === item.id)
    : undefined;
  if (item.id && !current) throw new Error("Record not found.");
  const candidate = { ...current, ...item };
  assertAccess(coll, current ?? candidate);
  assertAccess(coll, candidate);
  if (coll === "properties") {
    if (candidate["publication"] !== current?.["publication"]) guard("publish");
    const p = candidate as unknown as Property;
    if (p.publication === "Published") {
      const issues = publishIssues(p, load().properties);
      if (issues.length) throw new Error(issues.join(". "));
    }
    for (const k of ["amount", "bathrooms", "grossM2", "netM2", "areaM2"])
      requireAmount(candidate[k], k);
    requireEnum(p.availability, AVAIL, "availability");
    requireEnum(p.publication, PUBL, "publication");
    if (load().properties.some((x) => x.id !== item.id && (x.ref === p.ref || x.slug === p.slug)))
      throw new Error("Property reference and slug must be unique.");
  }
  if (coll === "contacts") {
    const contact = candidate as unknown as Contact;
    requireText(contact.name, "Contact name", 200);
    requireEnum(contact.kind, ["person", "company"], "contact type");
    if (contact.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email))
      throw new Error("Enter a valid email.");
    if (!Array.isArray(contact.roles) || contact.roles.some((value) => typeof value !== "string"))
      throw new Error("Invalid contact roles.");
  }
  if (coll === "leads") {
    const l = candidate as unknown as Lead;
    if (!load().contacts.some((x) => x.id === l.contactId)) throw new Error("Contact not found.");
    requireEnum(l.stage, LEAD_STAGES, "lead stage");
    requireAmount(l.budgetMin, "Minimum budget");
    requireAmount(l.budgetMax, "Maximum budget");
    if (l.budgetMin !== null && l.budgetMax !== null && l.budgetMin > l.budgetMax)
      throw new Error("Minimum budget exceeds maximum.");
    if (l.stage === "Lost") requireText(l.lossReason, "Loss reason");
    if (
      l.stage === "Converted" &&
      (!l.dealId || !load().deals.some((d) => d.id === l.dealId && d.leadId === l.id))
    )
      throw new Error("Use Convert to deal to link the actual opportunity.");
    if (l.nextFollowUp !== null) requireDate(l.nextFollowUp, "Follow-up");
    if (
      !Array.isArray(l.shortlist) ||
      l.shortlist.some((id) => !load().properties.some((p) => p.id === id))
    )
      throw new Error("Shortlists must contain property IDs.");
  }
  if (coll === "tasks") {
    requireText(candidate["title"], "Task title");
    requireDate(candidate["due"], "task date");
    requireEnum(candidate["priority"], ["Low", "Normal", "High"], "task priority");
    if (typeof candidate["done"] !== "boolean") throw new Error("Invalid task completion.");
  }
  if (coll === "viewings") {
    const v = candidate as unknown as Viewing;
    requireEnum(
      v.status,
      ["Scheduled", "Confirmed", "Completed", "Cancelled", "No-show"],
      "viewing status",
    );
    requireDate(v.start, "viewing start");
    requireDate(v.end, "viewing end");
    if (Date.parse(v.end) <= Date.parse(v.start))
      throw new Error("Viewing end must follow its start.");
    if (
      !load().contacts.some((c) => c.id === v.contactId) ||
      !load().properties.some((p) => p.id === v.propertyId)
    )
      throw new Error("Select a valid contact and property.");
  }
  if (coll === "deals") {
    const x = candidate as unknown as Deal;
    if (current && x.stage !== current["stage"])
      throw new Error("Use the deal transition action to change its stage.");
    if (
      current &&
      ["Reserved", "Due Diligence", "Contract", "Won", "Lost"].includes(String(current["stage"]))
    )
      throw new Error(
        "Active reservations and closed deals cannot be edited. Review the transaction first.",
      );
    requireText(x.title, "Deal title", 200);
    requireEnum(x.stage, DEAL_STAGES, "deal stage");
    requireEnum(x.currency, ["USD", "EUR", "TRY", "GBP"], "deal currency");
    requireAmount(x.amount, "Deal amount");
    if (!load().contacts.some((c) => c.id === x.contactId)) throw new Error("Contact not found.");
    if (x.expectedClose !== null) requireDate(x.expectedClose, "Expected close date");
    if (
      !Array.isArray(x.propertyIds) ||
      new Set(x.propertyIds).size !== x.propertyIds.length ||
      x.propertyIds.some((id) => !load().properties.some((p) => p.id === id))
    )
      throw new Error("Select valid, distinct property IDs.");
    if (!current && x.stage !== "Opportunity") throw new Error("New deals start as opportunities.");
  }
  if (coll === "inquiries") {
    const q = candidate as unknown as Inquiry;
    requireText(q.name, "Client name", 200);
    requireText(q.topic, "Topic", 200);
    requireEnum(
      q.status,
      ["New", "Contacted", "In Progress", "Completed", "Archived", "Qualified"],
      "inquiry status",
    );
  }
  const d = edit();
  const list = d[coll] as unknown as T[];
  const created = { ...candidate, id: item.id ?? coll[0] + uid() } as T;
  if (coll === "properties") (created as unknown as Property).updatedAt = new Date().toISOString();
  const index = list.findIndex((x) => x.id === created.id);
  if (index >= 0) list[index] = created;
  else list.unshift(created);
  log(coll, `${current ? "Updated" : "Created"} ${coll} record`, { kind: coll, id: created.id });
  save();
  return copy(created);
}
export function bulkPublication(ids: string[], publication: Property["publication"]) {
  guard("edit-inventory");
  guard("publish");
  requireEnum(publication, PUBL, "publication");
  const current = ids.map((id) => {
    const property = load().properties.find((p) => p.id === id);
    if (!property) throw new Error("A selected property no longer exists.");
    if (publication === "Published") {
      const issues = publishIssues(property, load().properties);
      if (issues.length) throw new Error(property.ref + ": " + issues.join(". "));
    }
    return property;
  });
  const d = edit();
  for (const property of current) {
    const record = d.properties.find((p) => p.id === property.id)!;
    record.publication = publication;
    record.updatedAt = new Date().toISOString();
    log("properties", "Publication changed to " + publication, {
      kind: "properties",
      id: record.id,
    });
  }
  save();
}
export function remove(coll: Coll, id: string) {
  const current = (load()[coll] as unknown as Record<string, unknown>[]).find(
    (x) => x["id"] === id,
  );
  if (!current) throw new Error("Record not found.");
  if (coll === "properties") guard("delete-inventory", ownerOf(coll, current));
  else assertAccess(coll, current);
  if (coll === "properties") {
    const d = edit();
    d.properties = d.properties.filter((x) => x.id !== id);
    d.deletedPropertyIds = [...new Set([...(d.deletedPropertyIds ?? []), id])];
    log("properties", `Deleted property ${String(current["ref"] || id)}`, {
      kind: "properties",
      id,
    });
    save();
    return;
  }
  if (coll !== "inquiries")
    throw new Error("Archive related business records rather than deleting them.");
  upsert<Inquiry>("inquiries", { id, status: "Archived" });
}
export function addActivity(kind: string, text: string, ref?: Activity["ref"]) {
  const u = getSession();
  guard("edit-crm");
  if (u?.role === "agent") {
    const parent = ref
      ? (load().leads.find((x) => x.id === ref.id) ?? load().tasks.find((x) => x.id === ref.id))
      : undefined;
    const assigned = parent
      ? "agentId" in parent
        ? parent.agentId
        : parent.assigneeId
      : undefined;
    if (assigned !== u.id) throw new Error("You cannot add activity to an unassigned record.");
  }
  requireText(text, "Activity text", 4000);
  edit();
  log(kind, text, ref);
  save();
}
export function markRead(ids: string[], read: boolean) {
  if (!getSession()) throw new Error("Sign in first.");
  const d = edit();
  d.readNotes = read
    ? [...new Set([...d.readNotes, ...ids])]
    : d.readNotes.filter((x) => !ids.includes(x));
  save();
}
export function resetData() {
  guard("admin");
  edit();
  db = seed();
  save();
}

export function useSiteSettings(): SiteSettings {
  const db = useDB();
  return db.siteSettings || DEFAULT_SITE_SETTINGS;
}

export function updateSiteSettings(patch: Partial<SiteSettings>) {
  guard("publish");
  const next = validateSettings({ ...load().siteSettings, ...patch });
  const d = edit();
  d.siteSettings = next;
  log("settings", `Updated settings: ${Object.keys(patch).join(", ")}`);
  save();
}

export function createInquiry(
  item: Omit<Inquiry, "id" | "createdAt" | "status"> & { id?: string; status?: Inquiry["status"] },
): Inquiry {
  // Staff manual entry only. Public WhatsApp drafts must not write to a visitor's local inbox.
  guard("edit-crm");
  const user = getSession()!;
  const name = requireText(item.name, "Client name", 200);
  requireText(item.topic, "Topic", 200);
  requireText(item.message, "Message", 4000);
  const d = edit();
  const created: Inquiry = {
    ...item,
    id: "inq-" + uid(),
    name,
    createdAt: new Date().toISOString(),
    status: "New",
    agentId: user.id,
  };
  d.inquiries.unshift(created);
  log("inquiry", `Recorded inquiry from ${created.name}`, { kind: "inquiries", id: created.id });
  save();
  return copy(created);
}

export type PublicEnquiryInput = {
  name: string;
  email: string;
  phone: string;
  topic?: string | undefined;
  budget?: string | undefined;
  message: string;
  source?: Inquiry["source"] | undefined;
  propertySlug?: string | undefined;
  shortlist?: string[] | undefined;
  consent?: boolean;
  idempotencyKey?: string;
  website?: string;
};

export function recordPublicEnquiry(input: PublicEnquiryInput): {
  inquiry: Inquiry;
  lead?: Lead;
  receipt: string;
} {
  const name = (input.name || "Website Client").trim().slice(0, 200);
  const email = (input.email || "").trim().slice(0, 200);
  const phone = (input.phone || "").trim().slice(0, 100);
  const topic = (input.topic || "General Consultation").trim().slice(0, 200);
  const budget = (input.budget || "").trim().slice(0, 100);
  const message = (input.message || "Consultation request").trim().slice(0, 4000);
  const source = (input.source || "Website Consultation") as Inquiry["source"];
  const propertySlug = input.propertySlug || input.shortlist?.[0] || undefined;

  const inqId = "inq-" + uid();
  const contactId = "c" + uid();
  const leadId = "lead-" + uid();

  const d = edit();

  let contact = d.contacts.find(
    (c) => (email && c.email.toLowerCase() === email.toLowerCase()) || (phone && c.phone === phone),
  );
  if (!contact) {
    contact = {
      id: contactId,
      name,
      email,
      phone,
      kind: "person",
      roles: ["buyer"],
      language: "en",
      agentId: "",
      notes: `Captured via ${source}. Topic: ${topic}. Original budget: ${budget || "Not stated"}`,
    };
    d.contacts.unshift(contact);
  }

  const matchedProp = propertySlug
    ? d.properties.find((p) => p.slug === propertySlug || p.id === propertySlug)
    : undefined;

  const lead: Lead = {
    id: leadId,
    contactId: contact.id,
    source,
    agentId: contact.agentId || "",
    districts: "",
    layout: "",
    budgetMin: null,
    budgetMax: null,
    currency: "USD",
    stage: "New",
    shortlist: matchedProp ? [matchedProp.id] : propertySlug ? [propertySlug] : [],
    nextFollowUp: new Date(Date.now() + 86400000).toISOString(),
  };
  d.leads.unshift(lead);

  const created: Inquiry = {
    id: inqId,
    name,
    email,
    phone,
    topic,
    budget,
    message,
    source,
    ...(propertySlug ? { propertySlug } : {}),
    status: "New",
    createdAt: new Date().toISOString(),
    leadId: lead.id,
    notes: `Public website brief submitted directly to Advisory Desk.`,
  };
  d.inquiries.unshift(created);

  log("inquiry", `Recorded website inquiry from ${created.name}`, {
    kind: "inquiries",
    id: created.id,
  });
  save();

  const receipt = `AVR-${Math.floor(100000 + Math.random() * 900000)}`;
  return { inquiry: copy(created), lead: copy(lead), receipt };
}
export function convertInquiryToLead(inquiryId: string): Lead {
  const current = load().inquiries.find((x) => x.id === inquiryId);
  if (!current) throw new Error("Inquiry not found.");
  assertAccess("inquiries", current as unknown as Record<string, unknown>);
  if (current.status === "Archived") throw new Error("Restore the inquiry before conversion.");
  if (current.leadId) {
    const existing = load().leads.find((l) => l.id === current.leadId);
    if (!existing) throw new Error("Linked lead is missing; review this inquiry.");
    return copy(existing);
  }
  const matches = load().contacts.filter((c) => contactMatch(c, current));
  if (matches.length > 1)
    throw new Error("Multiple matching contacts need duplicate review before conversion.");
  const user = getSession()!;
  if (matches[0] && user.role === "agent" && matches[0].agentId !== user.id)
    throw new Error("Matching contact is assigned to another advisor.");
  const d = edit();
  const inq = d.inquiries.find((x) => x.id === inquiryId)!;
  let contact = matches[0] ? d.contacts.find((c) => c.id === matches[0]!.id) : undefined;
  if (!contact) {
    contact = {
      id: "c" + uid(),
      name: inq.name,
      email: inq.email,
      phone: inq.phone,
      kind: "person",
      roles: ["buyer"],
      language: "",
      agentId: inq.agentId ?? user.id,
      notes: `Source: ${inq.source}; topic: ${inq.topic}; original budget: ${inq.budget || "unspecified"}`,
    };
    d.contacts.unshift(contact);
  }
  const budget = exactBudget(inq.budget);
  const property = inq.propertySlug
    ? d.properties.find((p) => p.slug === inq.propertySlug)
    : undefined;
  const lead: Lead = {
    id: "l" + uid(),
    contactId: contact.id,
    source: inq.source,
    agentId: contact.agentId,
    districts: "",
    layout: "",
    budgetMin: null,
    budgetMax: budget?.amount ?? null,
    currency: budget?.currency ?? "USD",
    stage: "New",
    nextFollowUp: day(1),
    shortlist: property ? [property.id] : [],
  };
  d.leads.unshift(lead);
  inq.leadId = lead.id;
  log("inquiry", `Inquiry linked to lead for ${inq.name}`, { kind: "lead", id: lead.id });
  save();
  return copy(lead);
}
export function exportBackup(): string {
  guard("admin");
  return JSON.stringify(
    {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      data: load(),
      externalFilesIncluded: false,
      embeddedCoversIncluded: true,
    },
    null,
    2,
  );
}
export function importBackup(jsonString: string): boolean {
  guard("admin");
  if (jsonString.length > 10_000_000) throw new Error("Backup exceeds the 10 MB demo limit.");
  const validated = validateWorkspace(JSON.parse(jsonString));
  edit();
  db = copy(validated);
  save();
  return true;
}

export function publishIssues(p: Property, all: Property[]): string[] {
  const out: string[] = [];
  if (!p.title.trim()) out.push("Add a title");
  if (!/^[a-z0-9-]+$/.test(p.slug)) out.push("Slug must be lowercase letters, numbers and hyphens");
  if (all.some((x) => x.id !== p.id && x.slug === p.slug))
    out.push("Slug is already used by another listing");
  if (!p.district.trim()) out.push("Add a location / district");
  if (!p.cover) out.push("Upload and select a cover image");
  if (
    p.priceType !== "on-request" &&
    (p.amount == null || !Number.isFinite(p.amount) || p.amount <= 0 || !p.currency)
  )
    out.push("Enter price and currency, or mark price on request");
  return out;
}
export function setStage(leadId: string, stage: Lead["stage"], lossReason?: string) {
  const l = load().leads.find((x) => x.id === leadId);
  if (!l) throw new Error("Lead not found.");
  const before = l.stage;
  if (stage === "Converted" && !l.dealId) throw new Error("Use Convert to deal first.");
  upsert<Lead>("leads", { id: leadId, stage, ...(lossReason ? { lossReason } : {}) }, l.agentId);
  addActivity(
    "lead",
    `Stage changed from ${before} to ${stage}${lossReason ? " (" + lossReason + ")" : ""}`,
    { kind: "lead", id: leadId },
  );
}
export function convertLead(leadId: string): Deal {
  const current = load().leads.find((x) => x.id === leadId);
  if (!current) throw new Error("Lead not found.");
  assertAccess("leads", current as unknown as Record<string, unknown>);
  if (current.dealId) {
    const existing = load().deals.find((x) => x.id === current.dealId);
    if (!existing) throw new Error("Linked deal is missing.");
    return copy(existing);
  }
  const d = edit();
  const l = d.leads.find((x) => x.id === leadId)!;
  const c = d.contacts.find((x) => x.id === l.contactId);
  if (!c) throw new Error("Contact not found.");
  // A shortlist is not an agreement to purchase every listed property.
  const deal: Deal = {
    id: "d" + uid(),
    title: c.name + " — deal",
    contactId: l.contactId,
    leadId,
    propertyIds: [],
    agentId: l.agentId,
    stage: "Opportunity",
    amount: null,
    currency: l.currency,
    expectedClose: null,
  };
  d.deals.unshift(deal);
  l.stage = "Converted";
  l.dealId = deal.id;
  log("deal", "Created deal from lead", { kind: "lead", id: leadId });
  save();
  return copy(deal);
}
export function setDealStage(dealId: string, stage: Deal["stage"]) {
  const current = load().deals.find((x) => x.id === dealId);
  if (!current) throw new Error("Deal not found.");
  assertAccess("deals", current as unknown as Record<string, unknown>);
  requireEnum(stage, DEAL_STAGES, "deal stage");
  if (current.stage === stage) return;
  const steps = [
    "Opportunity",
    "Offer Prepared",
    "Offer Accepted",
    "Reserved",
    "Due Diligence",
    "Contract",
    "Won",
  ];
  if (["Won", "Lost"].includes(current.stage))
    throw new Error("Closed deals require a reviewed reversal; they cannot be reopened silently.");
  if (stage !== "Lost" && steps.indexOf(stage) !== steps.indexOf(current.stage) + 1)
    throw new Error("Advance to the next deal stage, or mark the opportunity lost.");
  const selected = ["Reserved", "Due Diligence", "Contract", "Won"].includes(stage)
    ? validateDealSelection(current, load().properties, load().deals)
    : [];
  const d = edit();
  const deal = d.deals.find((x) => x.id === dealId)!;
  const before = deal.stage;
  deal.stage = stage;
  if (stage === "Won")
    selected.forEach((x) => {
      const p = d.properties.find((p) => p.id === x.id)!;
      p.availability = deal.stage === "Won" && p.mode === "rent" ? "Rented" : "Sold";
      p.updatedAt = new Date().toISOString();
    });
  else if (stage === "Reserved")
    selected.forEach((x) => {
      const p = d.properties.find((p) => p.id === x.id)!;
      p.availability = "Reserved";
      p.updatedAt = new Date().toISOString();
    });
  else if (stage === "Lost" && ["Reserved", "Due Diligence", "Contract"].includes(before))
    deal.propertyIds.forEach((id) => {
      const p = d.properties.find((p) => p.id === id);
      if (p?.availability === "Reserved") {
        p.availability = "Available";
        p.updatedAt = new Date().toISOString();
      }
    });
  log("deal", `Deal stage changed from ${before} to ${stage}`, { kind: "deals", id: dealId });
  save();
}
export function winDeal(dealId: string) {
  setDealStage(dealId, "Won");
}

export const userName = (id: string) => USERS.find((u) => u.id === id)?.name ?? "—";
export const fmtMoney = (n: number | null, c: string | null) =>
  n == null || !c
    ? "—"
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: c,
        maximumFractionDigits: 0,
      }).format(n);
export const fmtDate = (s: string | null, time = false) =>
  !s
    ? "—"
    : new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Istanbul",
        day: "2-digit",
        month: "short",
        ...(time ? { hour: "2-digit", minute: "2-digit" } : {}),
      }).format(new Date(s));
export const normPhone = (s: string) => s.replace(/\D/g, "");
