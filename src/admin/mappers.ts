import { DEFAULT_SITE_SETTINGS, type DB, type SiteSettings } from "./demo";
import { allDistricts, normalizeRegions } from "@/data/regions";
export type Row = Record<string, unknown>;
export const TABLES = {
  properties: "marketing_offers",
  contacts: "contacts",
  leads: "leads",
  tasks: "tasks",
  viewings: "viewings",
  deals: "deals",
  inquiries: "enquiries",
} as const;
export type Collection = keyof typeof TABLES;
export const FIELDS: Record<Collection, Record<string, string>> = {
  properties: {
    highlights: "highlights",
    galleryImages: "gallery_images",
    galleryItems: "gallery_items",
    floorPlan: "floor_plan",
    floorPlans: "floor_plans",
    documents: "documents",
    id: "id",
    ref: "ref",
    slug: "slug",
    title: "marketing_title",
    shortDescription: "short_description",
    district: "district",
    neighborhood: "neighborhood",
    city: "city",
    type: "record_type",
    propertyCategory: "property_category",
    layout: "layout_label",
    bedrooms: "bedrooms",
    bathrooms: "bathrooms",
    livingRooms: "living_rooms",
    grossM2: "gross_m2",
    netM2: "net_m2",
    areaM2: "area_m2",
    amount: "amount",
    originalPrice: "original_price",
    discountedPrice: "discounted_price",
    rentalPrice: "rental_price",
    pricePerM2: "price_per_m2",
    priceVisibility: "price_visibility",
    lastPriceUpdate: "last_price_update",
    paymentPlan: "payment_plan",
    currency: "currency",
    mode: "mode",
    priceType: "price_type",
    priceBasis: "price_basis",
    availability: "availability",
    publication: "publication",
    featured: "featured",
    agentId: "assigned_agent_id",
    cover: "cover_image_path",
    description: "description",
    developer: "developer",
    address: "address",
    coordinates: "coordinates",
    specs: "specs",
    virtualTourUrl: "virtual_tour_url",
    videoUrl: "video_url",
    model3dUrl: "model_3d_url",
    translations: "translations",
    sourceNote: "source_note",
    side: "side",
    tapuStatus: "tapu_status",
    seo_title: "seo_title",
    seo_description: "seo_description",
    og_image_url: "og_image_url",
    createdAt: "created_at",
    updatedAt: "updated_at",
  },
  contacts: {
    id: "id",
    name: "name",
    kind: "kind",
    email: "email",
    phone: "phone",
    roles: "roles",
    language: "language",
    agentId: "assigned_agent_id",
    notes: "notes",
  },
  leads: {
    id: "id",
    contactId: "contact_id",
    source: "source",
    agentId: "assigned_agent_id",
    districts: "districts",
    layout: "layout",
    budgetMin: "budget_min",
    budgetMax: "budget_max",
    currency: "currency",
    stage: "stage",
    lossReason: "loss_reason",
    nextFollowUp: "next_follow_up",
    shortlist: "shortlist",
    dealId: "deal_id",
  },
  tasks: {
    id: "id",
    title: "title",
    assigneeId: "assignee_id",
    due: "due_date",
    priority: "priority",
    done: "is_done",
  },
  viewings: {
    id: "id",
    contactId: "contact_id",
    propertyId: "offer_id",
    agentId: "agent_id",
    start: "start_time",
    end: "end_time",
    status: "status",
    notes: "notes",
  },
  deals: {
    id: "id",
    title: "title",
    contactId: "contact_id",
    leadId: "lead_id",
    agentId: "assigned_agent_id",
    stage: "stage",
    amount: "total_amount",
    currency: "currency",
    expectedClose: "expected_close_date",
  },
  inquiries: {
    id: "id",
    name: "name",
    email: "email",
    phone: "phone",
    topic: "topic",
    budget: "budget",
    message: "message",
    source: "source",
    propertySlug: "property_slug",
    status: "status",
    createdAt: "created_at",
    notes: "notes",
    leadId: "lead_id",
    agentId: "assigned_agent_id",
  },
};
export const SETTINGS: Record<keyof SiteSettings, string> = {
  websiteDesign: "website_design",
  navigationItems: "navigation_items",
  footerSettings: "footer_settings",
  headerCta: "header_cta",
  partners: "partners",
  companyName: "company_name",
  registeredEntity: "registered_entity",
  taxOffice: "tax_office",
  licenseNo: "license_no",
  tagline: "tagline",
  email: "email",
  phone: "phone",
  whatsapp: "whatsapp",
  address: "address",
  advisoryHours: "advisory_hours",
  heroHeadline: "hero_headline",
  heroSubtitle: "hero_subtitle",
  eyebrowText: "eyebrow_text",
  cbiThresholdUsd: "cbi_threshold_usd",
  preloaderOpacity: "preloader_opacity",
  exchangeRateEur: "exchange_rate_eur",
  exchangeRateTry: "exchange_rate_try",
  exchangeRateGbp: "exchange_rate_gbp",
  enableFrankfurterSync: "enable_frankfurter_sync",
  announcementText: "announcement_text",
  announcementActive: "announcement_active",
  districts: "districts",
  regions: "regions",
  layouts: "layouts",
  propertyCategories: "property_categories",
  amenityCatalog: "amenity_catalog",
  budgetRanges: "budget_ranges",
  siteTitle: "site_title",
  metaDescription: "meta_description",
  siteUrl: "site_url",
  ogImage: "og_image",
  keywords: "keywords",
  googleVerification: "google_verification",
  indexingEnabled: "indexing_enabled",
};
export function decode<C extends Collection>(collection: C, row: Row): DB[C][number] {
  const value: Row = { revision: row["updated_at"] };
  for (const [key, column] of Object.entries(FIELDS[collection])) {
    const v = row[column];
    if (v !== null && v !== undefined) value[key] = v;
    else if (
      [
        "email",
        "phone",
        "notes",
        "description",
        "sourceNote",
        "agentId",
        "language",
        "districts",
        "layout",
        "tapuStatus",
      ].includes(key)
    )
      value[key] = "";
    else if (["leadId", "dealId", "propertySlug"].includes(key)) continue;
    else value[key] = null;
  }
  if (collection === "properties") {
    const details = ((row["source_record"] as Row | undefined)?.["details"] || {}) as Row;
    value["highlights"] = Array.isArray(row["highlights"])
      ? row["highlights"]
      : Array.isArray(details["highlights"])
        ? details["highlights"]
        : [];
    value["galleryImages"] = Array.isArray(row["gallery_images"])
      ? row["gallery_images"]
      : Array.isArray(details["gallery_images"])
        ? details["gallery_images"]
        : [];
    value["galleryItems"] = Array.isArray(row["gallery_items"])
      ? row["gallery_items"]
      : Array.isArray(details["gallery_items"])
        ? details["gallery_items"]
        : [];
    value["floorPlan"] =
      typeof row["floor_plan"] === "string"
        ? row["floor_plan"]
        : typeof details["floor_plan"] === "string"
          ? details["floor_plan"]
          : null;
    value["floorPlans"] = Array.isArray(row["floor_plans"])
      ? row["floor_plans"]
      : Array.isArray(details["floor_plans"])
        ? details["floor_plans"]
        : [];
    value["documents"] = Array.isArray(row["documents"])
      ? row["documents"]
      : Array.isArray(details["documents"])
        ? details["documents"]
        : [];
    value["specs"] =
      row["specs"] && typeof row["specs"] === "object"
        ? row["specs"]
        : details["specs"] && typeof details["specs"] === "object"
          ? details["specs"]
          : {};
    value["paymentPlan"] =
      row["payment_plan"] && typeof row["payment_plan"] === "object"
        ? row["payment_plan"]
        : details["payment_plan"] && typeof details["payment_plan"] === "object"
          ? details["payment_plan"]
          : {};
    value["translations"] =
      row["translations"] && typeof row["translations"] === "object"
        ? row["translations"]
        : details["translations"] && typeof details["translations"] === "object"
          ? details["translations"]
          : {};
    value["type"] = String(row["record_type"]).replaceAll("_", " ");
    value["project"] = row["project_name"] || "";
    value["cbiEligible"] = row["cbi_verified"] === true && row["cbi_eligible"] === true;
  }
  if (collection === "deals") value["propertyIds"] = row["property_ids"] || [];
  if (collection === "tasks" && row["link_id"])
    value["link"] = { kind: row["link_kind"], id: row["link_id"] };
  return value as DB[C][number];
}
export function encode(collection: Collection, item: Row): Row {
  const row: Row = {};
  for (const [key, column] of Object.entries(FIELDS[collection]))
    if (key in item && !["updatedAt", "createdAt"].includes(key)) {
      const v = item[key];
      row[column] =
        key === "type"
          ? String(v).replaceAll(" ", "_")
          : ["agentId", "propertyId"].includes(key) && v === ""
            ? null
            : v;
    }
  if (collection === "tasks" && item["link"]) {
    const link = item["link"] as { kind: string; id: string };
    row["link_kind"] = link.kind;
    row["link_id"] = link.id;
  }
  return row;
}
const SEO_DESIGN_KEYS = [
  "seo_site_title",
  "seo_meta_description",
  "seo_site_url",
  "seo_og_image",
  "seo_keywords",
  "seo_google_verification",
  "seo_indexing_enabled",
] as const;

function parseJsonValue<T>(value: unknown): T | undefined {
  if (typeof value !== "string") return undefined;
  try {
    return JSON.parse(value) as T;
  } catch {
    return undefined;
  }
}

export function decodeSettings(row: Row): SiteSettings {
  const rawDesign =
    row["website_design"] &&
    typeof row["website_design"] === "object" &&
    !Array.isArray(row["website_design"])
      ? { ...(row["website_design"] as Record<string, unknown>) }
      : {};

  const s = Object.fromEntries(
    Object.entries(SETTINGS).map(([key, column]) => [
      key,
      row[column] ?? DEFAULT_SITE_SETTINGS[key as keyof SiteSettings],
    ]),
  ) as unknown as SiteSettings;
  const array = <T>(value: unknown, fallback: T[]): T[] => {
    if (Array.isArray(value)) return value as T[];
    if (typeof value === "string") {
      try {
        const parsed: unknown = JSON.parse(value);
        if (Array.isArray(parsed)) return parsed as T[];
      } catch {
        /* intentionally ignored */
      }
    }
    return fallback;
  };
  s.districts = array(s.districts, DEFAULT_SITE_SETTINGS.districts);
  const rawRegions =
    row["regions"] ??
    (Array.isArray(row["districts"]) &&
    row["districts"].some((x: unknown) => typeof x === "object" && x !== null && "name" in x)
      ? row["districts"]
      : undefined);
  if (Array.isArray(s.districts) && s.districts.some((x: unknown) => typeof x === "object")) {
    s.districts = allDistricts(normalizeRegions(rawRegions));
  }
  s.regions = normalizeRegions(rawRegions, s.districts);
  s.layouts = array(s.layouts, DEFAULT_SITE_SETTINGS.layouts);
  s.propertyCategories = array(
    s.propertyCategories,
    DEFAULT_SITE_SETTINGS.propertyCategories ?? [],
  );
  s.amenityCatalog = array(s.amenityCatalog, DEFAULT_SITE_SETTINGS.amenityCatalog ?? []);
  s.budgetRanges = array(s.budgetRanges, DEFAULT_SITE_SETTINGS.budgetRanges);

  const colNav = row["navigation_items"];
  if (colNav !== undefined && colNav !== null) {
    const parsed = Array.isArray(colNav) ? colNav : parseJsonValue<unknown>(colNav);
    s.navigationItems = Array.isArray(parsed)
      ? (parsed as SiteSettings["navigationItems"])
      : DEFAULT_SITE_SETTINGS.navigationItems;
  } else {
    const designNav = parseJsonValue<unknown>(rawDesign["navigation"]);
    s.navigationItems = Array.isArray(designNav)
      ? (designNav as SiteSettings["navigationItems"])
      : DEFAULT_SITE_SETTINGS.navigationItems;
  }

  const colFooter = row["footer_settings"];
  if (colFooter !== undefined && colFooter !== null) {
    const parsed =
      typeof colFooter === "object" && !Array.isArray(colFooter)
        ? colFooter
        : parseJsonValue<unknown>(colFooter);
    s.footerSettings =
      parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as SiteSettings["footerSettings"])
        : DEFAULT_SITE_SETTINGS.footerSettings;
  } else {
    const designFooter = parseJsonValue<unknown>(rawDesign["footer"]);
    s.footerSettings =
      designFooter && typeof designFooter === "object" && !Array.isArray(designFooter)
        ? (designFooter as SiteSettings["footerSettings"])
        : DEFAULT_SITE_SETTINGS.footerSettings;
  }

  const colPartners = row["partners"];
  if (colPartners !== undefined && colPartners !== null) {
    const parsed = Array.isArray(colPartners) ? colPartners : parseJsonValue<unknown>(colPartners);
    s.partners = Array.isArray(parsed)
      ? (parsed as SiteSettings["partners"])
      : DEFAULT_SITE_SETTINGS.partners;
  } else {
    const designPartners = parseJsonValue<unknown>(rawDesign["partners"]);
    s.partners = Array.isArray(designPartners)
      ? (designPartners as SiteSettings["partners"])
      : DEFAULT_SITE_SETTINGS.partners;
  }

  const colHeaderCta = row["header_cta"];
  if (colHeaderCta !== undefined && colHeaderCta !== null) {
    const parsed =
      typeof colHeaderCta === "object" && !Array.isArray(colHeaderCta)
        ? colHeaderCta
        : parseJsonValue<unknown>(colHeaderCta);
    s.headerCta =
      parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as SiteSettings["headerCta"])
        : DEFAULT_SITE_SETTINGS.headerCta;
  } else {
    const designCta = parseJsonValue<unknown>(rawDesign["header_cta"]);
    s.headerCta =
      designCta && typeof designCta === "object" && !Array.isArray(designCta)
        ? (designCta as SiteSettings["headerCta"])
        : DEFAULT_SITE_SETTINGS.headerCta;
  }

  const decodeStringSetting = (col: string, designKey: string, fallback: string): string => {
    const colVal = row[col];
    if (colVal !== undefined && colVal !== null) return String(colVal);
    const designVal = rawDesign[designKey];
    if (typeof designVal === "string") return designVal;
    return fallback;
  };
  s.siteTitle = decodeStringSetting("site_title", "seo_site_title", DEFAULT_SITE_SETTINGS.siteTitle);
  s.metaDescription = decodeStringSetting(
    "meta_description",
    "seo_meta_description",
    DEFAULT_SITE_SETTINGS.metaDescription,
  );
  s.siteUrl = decodeStringSetting("site_url", "seo_site_url", DEFAULT_SITE_SETTINGS.siteUrl);
  s.ogImage = decodeStringSetting("og_image", "seo_og_image", DEFAULT_SITE_SETTINGS.ogImage);
  s.keywords = decodeStringSetting("keywords", "seo_keywords", DEFAULT_SITE_SETTINGS.keywords);
  s.googleVerification = decodeStringSetting(
    "google_verification",
    "seo_google_verification",
    DEFAULT_SITE_SETTINGS.googleVerification,
  );
  if (row["indexing_enabled"] !== undefined && row["indexing_enabled"] !== null) {
    s.indexingEnabled = Boolean(row["indexing_enabled"]);
  } else if (rawDesign["seo_indexing_enabled"] !== undefined) {
    s.indexingEnabled =
      rawDesign["seo_indexing_enabled"] === true || rawDesign["seo_indexing_enabled"] === "true";
  } else {
    s.indexingEnabled = DEFAULT_SITE_SETTINGS.indexingEnabled;
  }

  for (const key of SEO_DESIGN_KEYS) {
    delete rawDesign[key];
  }
  s.websiteDesign = rawDesign as Record<string, string>;
  return s;
}
export function encodeSettings(settings: Partial<SiteSettings>): Row {
  const row: Row = Object.fromEntries(
    Object.entries(settings)
      .filter(([key]) => key in SETTINGS)
      .map(([key, value]) => [SETTINGS[key as keyof SiteSettings], value]),
  );

  const existingDesign =
    typeof row["website_design"] === "object" &&
    row["website_design"] !== null &&
    !Array.isArray(row["website_design"])
      ? (row["website_design"] as Record<string, unknown>)
      : typeof settings.websiteDesign === "object" &&
          settings.websiteDesign !== null &&
          !Array.isArray(settings.websiteDesign)
        ? (settings.websiteDesign as Record<string, unknown>)
        : {};

  let designModified = false;
  const design: Record<string, unknown> = { ...existingDesign };

  if (settings.navigationItems !== undefined) {
    design["navigation"] = JSON.stringify(settings.navigationItems);
    designModified = true;
  }
  if (settings.footerSettings !== undefined) {
    design["footer"] = JSON.stringify(settings.footerSettings);
    designModified = true;
  }
  if (settings.headerCta !== undefined) {
    design["header_cta"] = JSON.stringify(settings.headerCta);
    designModified = true;
  }
  if (settings.partners !== undefined) {
    design["partners"] = JSON.stringify(settings.partners);
    designModified = true;
  }
  if (settings.siteTitle !== undefined) {
    design["seo_site_title"] = settings.siteTitle;
    designModified = true;
  }
  if (settings.metaDescription !== undefined) {
    design["seo_meta_description"] = settings.metaDescription;
    designModified = true;
  }
  if (settings.siteUrl !== undefined) {
    design["seo_site_url"] = settings.siteUrl;
    designModified = true;
  }
  if (settings.ogImage !== undefined) {
    design["seo_og_image"] = settings.ogImage;
    designModified = true;
  }
  if (settings.keywords !== undefined) {
    design["seo_keywords"] = settings.keywords;
    designModified = true;
  }
  if (settings.googleVerification !== undefined) {
    design["seo_google_verification"] = settings.googleVerification;
    designModified = true;
  }
  if (settings.indexingEnabled !== undefined) {
    design["seo_indexing_enabled"] = settings.indexingEnabled ? "true" : "false";
    designModified = true;
  }

  // Preserve test expectation: encodeSettings({ companyName: "New" }) only emits { company_name: "New" }
  if (designModified || "websiteDesign" in settings) {
    row["website_design"] = design;
  }

  return row;
}
