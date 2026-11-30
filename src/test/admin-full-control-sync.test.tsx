import { randomUUID } from "node:crypto";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as store from "@/admin/demo";
import { decodeSettings, encodeSettings } from "@/admin/mappers";
import { PUBLIC_PAGES, serializeSection, type CmsSection } from "@/admin/cms/types";
import { saveManaged, managedRows } from "@/admin/management";
import { loadCatalogue, loadPublicSettings, getPublishedServices } from "@/data/live";
import { LanguageProvider } from "@/hooks/useLanguage";
import { ThemeProvider } from "@/hooks/useTheme";
import { ManagedPage } from "@/components/site/ManagedPage";
import { CaldrenHeroSection } from "@/components/site/CaldrenHeroSection";
import * as AdminSettingsModule from "@/routes/admin.settings";

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useRouterState: ({ select }: { select?: (s: any) => any } = {}) => {
    const state = { location: { pathname: "/", search: {} } };
    return select ? select(state) : state;
  },
  useNavigate: () => vi.fn(),
  Link: ({ to, children, ...props }: { to: string; children?: React.ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

// Columns that actually exist on public.site_settings in Postgres migrations
const REAL_POSTGRES_SITE_SETTINGS_COLUMNS = new Set([
  "company_name",
  "registered_entity",
  "tax_office",
  "license_no",
  "tagline",
  "email",
  "phone",
  "whatsapp",
  "address",
  "advisory_hours",
  "hero_headline",
  "hero_subtitle",
  "eyebrow_text",
  "cbi_threshold_usd",
  "preloader_opacity",
  "exchange_rate_eur",
  "exchange_rate_try",
  "exchange_rate_gbp",
  "enable_frankfurter_sync",
  "announcement_text",
  "announcement_active",
  "districts",
  "regions",
  "layouts",
  "property_categories",
  "amenity_catalog",
  "budget_ranges",
  "website_design",
]);

function stripToPostgresColumns(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (REAL_POSTGRES_SITE_SETTINGS_COLUMNS.has(k)) {
      out[k] = v;
    }
  }
  return out;
}

describe("Admin Panel Full Control & Live Website Sync (TDD Suite)", () => {
  beforeEach(() => {
    vi.stubGlobal("crypto", { randomUUID });
    vi.stubEnv("VITE_ENABLE_ADMIN_DEMO", "true");
    store.login("admin@avrasya.test", store.DEMO_PASSWORD);
    store.resetData();
    localStorage.removeItem("avrasya_admin_manage_demo_v2");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  describe("1. Settings Mapper Postgres-Safe Persistence", () => {
    it("round-trips partners, headerCta, navigation, footer, and all 7 SEO fields even when unknown Postgres columns are stripped", () => {
      const customPartners = [
        {
          id: "partner-custom-1",
          name: "Bosphorus Capital Advisory",
          logo: "/images/partners/bosphorus.png",
          website: "https://bosphorus.example",
          sortOrder: 1,
          is_visible: true,
        },
      ];
      const customHeaderCta = {
        label: "Schedule Private Tour",
        href: "/contact?source=header",
        is_visible: true,
      };
      const customNav = [
        { label: "Residences", href: "/properties", order: 1, is_visible: true },
        { label: "Destinations", href: "/locations", order: 2, is_visible: true },
      ];
      const customFooter = {
        columns: [
          {
            title: "Advisory",
            links: [{ label: "Citizenship", href: "/citizenship" }],
          },
        ],
        note: "Custom licensed advisory note.",
        copyrightText: "© 2026 Custom Avrasya",
      };

      const customSettings: store.SiteSettings = {
        ...store.DEFAULT_SITE_SETTINGS,
        partners: customPartners,
        headerCta: customHeaderCta,
        navigationItems: customNav,
        footerSettings: customFooter,
        siteTitle: "Custom SEO Site Title | Avrasya",
        metaDescription: "Custom meta description for international buyers.",
        siteUrl: "https://custom.avrasyaproperties.com",
        ogImage: "https://custom.avrasyaproperties.com/images/og.jpg",
        keywords: "istanbul luxury, bosphorus villa, citizenship",
        googleVerification: "google-site-verification-abc123",
        indexingEnabled: false,
      };

      const encoded = encodeSettings(customSettings);
      const postgresRow = stripToPostgresColumns(encoded);
      const decoded = decodeSettings(postgresRow);

      expect(decoded.partners).toEqual(customPartners);
      expect(decoded.headerCta).toEqual(customHeaderCta);
      expect(decoded.navigationItems).toEqual(customNav);
      expect(decoded.footerSettings).toEqual(customFooter);
      expect(decoded.siteTitle).toBe("Custom SEO Site Title | Avrasya");
      expect(decoded.metaDescription).toBe("Custom meta description for international buyers.");
      expect(decoded.siteUrl).toBe("https://custom.avrasyaproperties.com");
      expect(decoded.ogImage).toBe("https://custom.avrasyaproperties.com/images/og.jpg");
      expect(decoded.keywords).toBe("istanbul luxury, bosphorus villa, citizenship");
      expect(decoded.googleVerification).toBe("google-site-verification-abc123");
      expect(decoded.indexingEnabled).toBe(false);
    });

    it("keeps partial updates minimal without injecting website_design when unrelated fields change", () => {
      expect(encodeSettings({ companyName: "New" })).toEqual({ company_name: "New" });
    });
  });

  describe("2. CMS Metadata, Plain Names, Website Locations & Postgres-Safe Section Visibility", () => {
    it("covers locations, properties, and all major public pages with plain website paths and location descriptions", () => {
      const slugs = PUBLIC_PAGES.map((p) => p.slug as string);
      for (const requiredSlug of [
        "home",
        "about",
        "services",
        "citizenship",
        "locations",
        "properties",
        "contact",
        "why-turkiye",
        "investment-in-turkiye",
        "investment-catalog",
        "privacy-policy",
        "terms",
        "cookie-policy",
        "investment-disclaimer",
      ]) {
        expect(slugs).toContain(requiredSlug);
      }

      for (const page of PUBLIC_PAGES as Array<
        (typeof PUBLIC_PAGES)[number] & { path?: string; locationDescription?: string }
      >) {
        expect(typeof page.path).toBe("string");
        expect(page.path?.startsWith("/")).toBe(true);
        expect(typeof page.locationDescription).toBe("string");
        expect((page.locationDescription ?? "").trim().length).toBeGreaterThan(10);
      }
    });

    it("stores section visibility inside content_json.is_visible without emitting a top-level DB column on persistence", async () => {
      const section: CmsSection = {
        id: "cs-test",
        page_id: "cp-about",
        section_key: "story",
        title: "Our Story",
        sort_order: 2,
        is_visible: false,
        content_json: {
          title: "Our Story",
          paragraphs: ["Paragraph one."],
          is_visible: false,
        },
      };
      const serialized = serializeSection(section);
      const contentJson = serialized["content_json"] as Record<string, unknown>;
      expect(contentJson["is_visible"]).toBe(false);

      await saveManaged("content_sections", serialized, null);
      const rawDemo = JSON.parse(localStorage.getItem("avrasya_admin_manage_demo_v2")!) as {
        content_sections: Array<Record<string, unknown>>;
      };
      const persisted = rawDemo.content_sections.find((r) => r["section_key"] === "story");
      expect(persisted).toBeDefined();
      expect((persisted?.["content_json"] as Record<string, unknown>)["is_visible"]).toBe(false);
      expect("is_visible" in persisted!).toBe(false);
    });
  });

  describe("3. Demo Mode Persistence, Deletion & Sort Order Sync", () => {
    it("does NOT resurrect deleted seeded properties in loadCatalogue()", async () => {
      const before = await loadCatalogue();
      expect(before.length).toBeGreaterThan(0);
      const firstId = before[0]!.id!;
      expect(firstId).toBeTruthy();

      store.remove("properties", firstId);

      const after = await loadCatalogue();
      expect(after.some((p) => p.id === firstId)).toBe(false);
      expect(after.length).toBe(before.length - 1);
    });

    it("sorts managed services by sort_order ascending and excludes unpublished items in demo mode", async () => {
      await saveManaged(
        "services",
        {
          title: "Second Service",
          category: "Advisory",
          description: "Runs second",
          process_steps: "Step A",
          sort_order: 20,
          is_published: true,
        },
        null,
      );
      await saveManaged(
        "services",
        {
          title: "First Service",
          category: "Advisory",
          description: "Runs first",
          process_steps: "Step 1",
          sort_order: 1,
          is_published: true,
        },
        null,
      );
      await saveManaged(
        "services",
        {
          title: "Draft Hidden Service",
          category: "Advisory",
          description: "Not published",
          process_steps: "Hidden step",
          sort_order: 0,
          is_published: false,
        },
        null,
      );

      const services = await getPublishedServices();
      const firstIdx = services.findIndex((s) => s.title === "First Service");
      const secondIdx = services.findIndex((s) => s.title === "Second Service");
      expect(firstIdx).toBeGreaterThanOrEqual(0);
      expect(secondIdx).toBeGreaterThanOrEqual(0);
      expect(firstIdx).toBeLessThan(secondIdx);
      expect(services.some((s) => s.title === "Draft Hidden Service")).toBe(false);
    });

    it("reflects updated siteSettings immediately via loadPublicSettings() in demo mode", async () => {
      store.updateSiteSettings({
        eyebrowText: "Private Bosphorus Desk",
        companyName: "Avrasya Bespoke Realty",
      });
      const loaded = await loadPublicSettings();
      expect(loaded.eyebrowText).toBe("Private Bosphorus Desk");
      expect(loaded.companyName).toBe("Avrasya Bespoke Realty");
    });

    it("records public enquiries cleanly with property reference and no invalid agentId", () => {
      store.recordPublicEnquiry({
        name: "Layla Al-Mansoor",
        email: "layla@example.com",
        phone: "+971501234567",
        message: "Interested in Bosphorus villa",
        shortlist: ["yali-mansions"],
        source: "Website Consultation",
      });
      const db = store.getDB();
      const latest = db.inquiries[0];
      expect(latest).toBeDefined();
      expect(latest?.email).toBe("layla@example.com");
      expect(latest?.propertySlug).toBe("yali-mansions");
      expect(latest?.agentId).not.toBe("unassigned");
    });
  });

  describe("4. Live Website Component Rendering & Ordering", () => {
    it("ManagedPage renders sections sorted by sort_order, hides invisible sections, renders background_image, avatar, icon, cta_style, and uses settings.companyName in document.title", async () => {
      const pages = await managedRows("content_pages");
      const aboutPage = pages.find((p) => p["slug"] === "about");
      expect(aboutPage).toBeDefined();
      const pageId = aboutPage!["id"] as string;

      store.updateSiteSettings({ companyName: "Avrasya Custom Brand" });

      await saveManaged(
        "content_sections",
        {
          page_id: pageId,
          section_key: "z-second",
          title: "Second Ordered Block",
          sort_order: 20,
          is_visible: true,
          content_json: {
            title: "Second Ordered Block",
            paragraphs: ["Appears second."],
            background_image: "/images/custom-bg.jpg",
            background_overlay: "dark",
            cta_label: "Explore Now",
            cta_link: "/properties",
            cta_style: "secondary",
            repeatable_items: [
              {
                id: "card-1",
                type: "testimonial",
                quote: "Outstanding advisory.",
                author: "Elena K.",
                avatar: "/images/elena.jpg",
              },
            ],
            is_visible: true,
          },
        },
        null,
      );

      await saveManaged(
        "content_sections",
        {
          page_id: pageId,
          section_key: "a-first",
          title: "First Ordered Block",
          sort_order: 1,
          is_visible: true,
          content_json: {
            title: "First Ordered Block",
            paragraphs: ["Appears first."],
            is_visible: true,
          },
        },
        null,
      );

      await saveManaged(
        "content_sections",
        {
          page_id: pageId,
          section_key: "hidden-block",
          title: "Hidden Secret Block",
          sort_order: 2,
          is_visible: false,
          content_json: {
            title: "Hidden Secret Block",
            paragraphs: ["Must not appear."],
            is_visible: false,
          },
        },
        null,
      );

      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });

      render(
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <LanguageProvider>
              <ManagedPage slug="about">
                <div>Base page</div>
              </ManagedPage>
            </LanguageProvider>
          </ThemeProvider>
        </QueryClientProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText("First Ordered Block")).toBeTruthy();
        expect(screen.getByText("Second Ordered Block")).toBeTruthy();
      });

      expect(screen.queryByText("Hidden Secret Block")).toBeNull();

      const firstEl = screen.getByText("First Ordered Block");
      const secondEl = screen.getByText("Second Ordered Block");
      expect(
        Boolean(firstEl.compareDocumentPosition(secondEl) & Node.DOCUMENT_POSITION_FOLLOWING),
      ).toBe(true);

      const avatarImg = document.querySelector('img[src="/images/elena.jpg"]');
      expect(avatarImg).toBeTruthy();
      const bgNode = document.querySelector('[data-cms-bg="/images/custom-bg.jpg"]');
      expect(bgNode).toBeTruthy();

      expect(document.title).toContain("Avrasya Custom Brand");
    });

    it("CaldrenHeroSection renders custom eyebrowText from Admin SiteSettings", () => {
      store.updateSiteSettings({
        eyebrowText: "Bosphorus Private Office · 2026",
      });
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });

      render(
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <LanguageProvider>
              <CaldrenHeroSection />
            </LanguageProvider>
          </ThemeProvider>
        </QueryClientProvider>,
      );

      expect(screen.getByText(/Bosphorus Private Office · 2026/i)).toBeTruthy();
    });
  });

  describe("5. Homepage Section Ordering Control & Simplified Admin Settings", () => {
    it("exposes DEFAULT_HOMEPAGE_SECTIONS and resolveHomepageSections and round-trips through websiteDesign", () => {
      const storeRecord = store as unknown as {
        DEFAULT_HOMEPAGE_SECTIONS?: Array<{ id: string; label: string; visible: boolean; order: number }>;
        resolveHomepageSections?: (
          s?: Partial<store.SiteSettings> | null,
        ) => Array<{ id: string; label: string; visible: boolean; order: number }>;
      };
      expect(Array.isArray(storeRecord.DEFAULT_HOMEPAGE_SECTIONS)).toBe(true);
      expect(typeof storeRecord.resolveHomepageSections).toBe("function");

      const customOrder = [
        { id: "hero", label: "Hero Banner", description: "Main intro banner", visible: true, order: 1 },
        { id: "projects", label: "Featured Properties", description: "Signature homes", visible: true, order: 2 },
        { id: "locations", label: "Explore Locations", description: "City & coast", visible: false, order: 3 },
      ];
      store.updateSiteSettings({
        websiteDesign: {
          ...store.DEFAULT_SITE_SETTINGS.websiteDesign,
          homepageSections: JSON.stringify(customOrder),
        },
      });
      const encoded = encodeSettings(store.getDB().siteSettings);
      const decoded = decodeSettings(stripToPostgresColumns(encoded));
      const resolved = storeRecord.resolveHomepageSections!(decoded);
      expect(resolved[0]!.id).toBe("hero");
      expect(resolved[1]!.id).toBe("projects");
      expect(resolved.find((s) => s.id === "locations")?.visible).toBe(false);
    });

    it("consolidates Admin Settings into <= 7 tabs without duplicate Regions tab", () => {
      const tabs = (AdminSettingsModule as unknown as { ADMIN_SETTINGS_TABS?: readonly string[] })
        .ADMIN_SETTINGS_TABS;
      expect(Array.isArray(tabs)).toBe(true);
      expect(tabs!.length).toBeLessThanOrEqual(7);
      expect(tabs!.some((t) => t.toLowerCase() === "regions")).toBe(false);
    });
  });
});
