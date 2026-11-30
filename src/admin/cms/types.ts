export type PageSlug =
  | "home"
  | "about"
  | "services"
  | "citizenship"
  | "locations"
  | "properties"
  | "why-turkiye"
  | "investment-in-turkiye"
  | "investment-catalog"
  | "contact"
  | "privacy-policy"
  | "terms"
  | "cookie-policy"
  | "investment-disclaimer";

export type PublishedStatus = "Draft" | "In Review" | "Published" | "Archived";

export interface CmsPage {
  id: string;
  slug: string;
  title: string;
  meta_description?: string | undefined;
  published_status: PublishedStatus;
}

export type RepeatableCardType = "metric" | "testimonial" | "feature";

export interface RepeatableCardItem {
  id: string;
  type: RepeatableCardType;
  label?: string | undefined;
  value?: string | undefined;
  description?: string | undefined;
  quote?: string | undefined;
  author?: string | undefined;
  title?: string | undefined;
  avatar?: string | undefined;
  icon?: string | undefined;
}

export interface CmsSectionContent {
  title?: string | undefined;
  subtitle?: string | undefined;
  kicker?: string | undefined;
  paragraphs?: string[] | undefined;
  cta_label?: string | undefined;
  cta_link?: string | undefined;
  cta_style?: ("primary" | "secondary") | undefined;
  background_image?: string | undefined;
  background_overlay?: ("none" | "dark" | "light") | undefined;
  enquiry?: boolean | undefined;
  is_visible?: boolean | undefined;
  repeatable_items?: RepeatableCardItem[] | undefined;
  [key: string]: unknown;
}

export interface CmsSection {
  id: string;
  page_id: string;
  section_key: string;
  title: string;
  sort_order: number;
  is_visible: boolean;
  content_json: CmsSectionContent;
  created_at?: string | undefined;
  updated_at?: string | undefined;
}

export interface PublicPageMeta {
  slug: PageSlug;
  title: string;
  path: string;
  locationDescription: string;
  defaultSections: string[];
}

export const PUBLIC_PAGES: PublicPageMeta[] = [
  {
    slug: "home",
    title: "Homepage",
    path: "/",
    locationDescription:
      "Main landing page (/) — controls custom CMS sections plus the 8-section homepage layout order.",
    defaultSections: [
      "hero",
      "about-preview",
      "highlights",
      "services-preview",
      "testimonials",
      "contact-cta",
    ],
  },
  {
    slug: "about",
    title: "About Us",
    path: "/about",
    locationDescription:
      "Public About page (/about) — displays company story, heritage, leadership, and advisory values.",
    defaultSections: ["hero", "heritage", "leadership", "values"],
  },
  {
    slug: "services",
    title: "Advisory Services",
    path: "/services",
    locationDescription:
      "Public Services page (/services) — presents buyer advisory, legal due diligence, and step-by-step process.",
    defaultSections: ["hero", "portfolio-services", "legal-desk", "process-timeline"],
  },
  {
    slug: "citizenship",
    title: "Citizenship by Investment",
    path: "/citizenship",
    locationDescription:
      "Public Citizenship page (/citizenship) — explains the $400k+ Turkish citizenship program, eligibility, and timeline.",
    defaultSections: ["hero", "overview", "statutory-criteria", "process", "faq-preview"],
  },
  {
    slug: "locations",
    title: "Locations & Districts",
    path: "/locations",
    locationDescription:
      "Public Locations page (/locations) — showcases cities, Istanbul districts, and regional investment highlights.",
    defaultSections: ["hero", "districts-overview", "highlights"],
  },
  {
    slug: "properties",
    title: "Properties Catalogue",
    path: "/properties",
    locationDescription:
      "Public Properties page (/properties) — adds editorial intro or advisory banners around the live property listings catalogue.",
    defaultSections: ["hero", "highlights", "contact-cta"],
  },
  {
    slug: "why-turkiye",
    title: "Why Türkiye",
    path: "/why-turkiye",
    locationDescription:
      "Public Why Türkiye page (/why-turkiye) — highlights lifestyle, market fundamentals, and macro growth drivers.",
    defaultSections: ["hero", "lifestyle", "macro-fundamentals", "districts-overview"],
  },
  {
    slug: "investment-in-turkiye",
    title: "Investment in Türkiye",
    path: "/investment-in-turkiye",
    locationDescription:
      "Public Investment Guide (/investment-in-turkiye) — details Turkish real estate yield, tax rules, and acquisition strategy.",
    defaultSections: ["hero", "overview", "metrics", "contact-cta"],
  },
  {
    slug: "investment-catalog",
    title: "Investment Catalog",
    path: "/investment-catalog",
    locationDescription:
      "Public Investment Catalog page (/investment-catalog) — presents curated investment brochures and downloadable editions.",
    defaultSections: ["hero", "highlights", "contact-cta"],
  },
  {
    slug: "contact",
    title: "Contact & Advisory",
    path: "/contact",
    locationDescription:
      "Public Contact page (/contact) — shows office addresses, consultation hours, and direct inquiry channels.",
    defaultSections: ["hero", "consultation", "offices", "direct-channels"],
  },
  {
    slug: "privacy-policy",
    title: "Privacy Policy",
    path: "/privacy-policy",
    locationDescription:
      "Public Legal page (/privacy-policy) — renders privacy disclosures and data protection terms.",
    defaultSections: ["hero", "story"],
  },
  {
    slug: "terms",
    title: "Terms & Conditions",
    path: "/terms",
    locationDescription:
      "Public Legal page (/terms) — renders advisory terms of service and brokerage conditions.",
    defaultSections: ["hero", "story"],
  },
  {
    slug: "cookie-policy",
    title: "Cookie Policy",
    path: "/cookie-policy",
    locationDescription:
      "Public Legal page (/cookie-policy) — explains essential and analytical cookies used on the website.",
    defaultSections: ["hero", "story"],
  },
  {
    slug: "investment-disclaimer",
    title: "Investment Disclaimer",
    path: "/investment-disclaimer",
    locationDescription:
      "Public Legal page (/investment-disclaimer) — outlines statutory disclaimers and independent legal counsel notices.",
    defaultSections: ["hero", "story"],
  },
];

export interface SectionPreset {
  key: string;
  label: string;
  defaultTitle: string;
  description: string;
}

export const SECTION_PRESETS: SectionPreset[] = [
  {
    key: "hero",
    label: "Hero Banner",
    defaultTitle: "Hero Banner",
    description: "Large opening banner at the top of the page with headline, subtitle, and button.",
  },
  {
    key: "story",
    label: "Rich Text Story",
    defaultTitle: "Our Story & Approach",
    description: "Editorial text block with kicker, headline, and readable paragraphs.",
  },
  {
    key: "metrics",
    label: "Key Numbers & Metrics",
    defaultTitle: "Key Numbers & Metrics",
    description: "Row of highlighted statistics, figures, and performance milestones.",
  },
  {
    key: "highlights",
    label: "Feature Highlights",
    defaultTitle: "Feature Highlights",
    description: "Structured grid of key benefits, services, or property highlights.",
  },
  {
    key: "testimonials",
    label: "Client Testimonials",
    defaultTitle: "Client Testimonials",
    description: "Verified buyer quotes and client feedback cards.",
  },
  {
    key: "cta",
    label: "Call to Action Banner",
    defaultTitle: "Schedule a Private Consultation",
    description: "Closing banner prompting visitors to contact an advisor or open a page.",
  },
];

export function slugifySectionKey(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function describeSectionSlot(
  sectionKey: string,
  sortOrder: number,
  pageTitle?: string,
): string {
  const key = sectionKey.trim().toLowerCase();
  const pageLabel = pageTitle ? ` on ${pageTitle}` : "";
  if (key.includes("hero")) return `Top banner${pageLabel} (Position #${sortOrder})`;
  if (key.includes("cta") || key.includes("contact"))
    return `Action banner near the bottom${pageLabel} (Position #${sortOrder})`;
  if (key.includes("testimonial"))
    return `Client quotes & feedback block${pageLabel} (Position #${sortOrder})`;
  if (key.includes("metric") || key.includes("stat") || key.includes("number"))
    return `Key figures & metrics strip${pageLabel} (Position #${sortOrder})`;
  if (key.includes("highlight") || key.includes("feature"))
    return `Feature highlights grid${pageLabel} (Position #${sortOrder})`;
  if (key.includes("story") || key.includes("heritage") || key.includes("overview"))
    return `Editorial story block${pageLabel} (Position #${sortOrder})`;
  return `Content block #${sortOrder}${pageLabel}`;
}

export function normalizeSection(raw: Record<string, unknown>): CmsSection {
  const contentObj =
    typeof raw["content_json"] === "object" &&
    raw["content_json"] !== null &&
    !Array.isArray(raw["content_json"])
      ? (raw["content_json"] as Record<string, unknown>)
      : {};

  const paragraphs = Array.isArray(contentObj["paragraphs"])
    ? (contentObj["paragraphs"] as unknown[]).filter((p): p is string => typeof p === "string")
    : typeof raw["content_json"] === "string"
      ? (raw["content_json"] as string)
          .split(/\n\s*\n/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  const repeatableItems: RepeatableCardItem[] = Array.isArray(contentObj["repeatable_items"])
    ? (contentObj["repeatable_items"] as RepeatableCardItem[])
    : [];

  const isVisible = raw["is_visible"] !== false && contentObj["is_visible"] !== false;

  return {
    id: String(raw["id"] || `sec-${crypto.randomUUID()}`),
    page_id: String(raw["page_id"] || ""),
    section_key: String(raw["section_key"] || "section"),
    title: String(raw["title"] || contentObj["title"] || "Untitled Section"),
    sort_order: Number.isFinite(Number(raw["sort_order"])) ? Number(raw["sort_order"]) : 0,
    is_visible: isVisible,
    content_json: {
      ...contentObj,
      title: String(contentObj["title"] || raw["title"] || ""),
      subtitle: typeof contentObj["subtitle"] === "string" ? contentObj["subtitle"] : "",
      kicker: typeof contentObj["kicker"] === "string" ? contentObj["kicker"] : "",
      paragraphs,
      cta_label: typeof contentObj["cta_label"] === "string" ? contentObj["cta_label"] : "",
      cta_link: typeof contentObj["cta_link"] === "string" ? contentObj["cta_link"] : "",
      cta_style: contentObj["cta_style"] === "secondary" ? "secondary" : "primary",
      background_image:
        typeof contentObj["background_image"] === "string" ? contentObj["background_image"] : "",
      background_overlay: (contentObj["background_overlay"] as "none" | "dark" | "light") || "dark",
      enquiry: contentObj["enquiry"] === true,
      is_visible: isVisible,
      repeatable_items: repeatableItems,
    },
    created_at: typeof raw["created_at"] === "string" ? raw["created_at"] : undefined,
    updated_at: typeof raw["updated_at"] === "string" ? raw["updated_at"] : undefined,
  };
}

export function serializeSection(section: CmsSection): Record<string, unknown> {
  const content = {
    ...section.content_json,
    title: section.title,
    is_visible: section.is_visible,
  };

  return {
    id: section.id,
    page_id: section.page_id,
    section_key: section.section_key,
    title: section.title,
    sort_order: section.sort_order,
    is_visible: section.is_visible,
    content_json: content,
    _include_enquiry: section.content_json.enquiry === true,
  };
}

export function reorderSections(
  sections: CmsSection[],
  fromIndex: number,
  toIndex: number,
): CmsSection[] {
  if (fromIndex < 0 || fromIndex >= sections.length || toIndex < 0 || toIndex >= sections.length) {
    return sections;
  }
  const cloned = [...sections];
  const [moved] = cloned.splice(fromIndex, 1);
  if (!moved) return sections;
  cloned.splice(toIndex, 0, moved);

  return cloned.map((sec, idx) => ({
    ...sec,
    sort_order: idx + 1,
  }));
}

export function moveSectionUp(sections: CmsSection[], index: number): CmsSection[] {
  if (index <= 0) return sections;
  return reorderSections(sections, index, index - 1);
}

export function moveSectionDown(sections: CmsSection[], index: number): CmsSection[] {
  if (index >= sections.length - 1) return sections;
  return reorderSections(sections, index, index + 1);
}

export function toggleSectionVisibility(sections: CmsSection[], sectionId: string): CmsSection[] {
  return sections.map((sec) => {
    if (sec.id === sectionId) {
      const nextVisible = !sec.is_visible;
      return {
        ...sec,
        is_visible: nextVisible,
        content_json: {
          ...sec.content_json,
          is_visible: nextVisible,
        },
      };
    }
    return sec;
  });
}
