import { ManagedPage } from "@/components/site/ManagedPage";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Fragment } from "react";
import { useTranslation } from "@/hooks/useLanguage";
import { type PropertyRecord } from "@/data/properties";
import { meta } from "@/components/site/TextPage";
import { useCatalogue, loadPublicSettings } from "@/data/live";
import { resolveHomepageSections, type SiteSettings } from "@/admin/demo";
import { useSiteSettings } from "@/admin/store";
import {
  allDistricts,
  publicRegions,
  regionForCity,
  sameCity,
  slugifyRegion,
  type Region,
} from "@/data/regions";
import { CaldrenHeroSection } from "@/components/site/CaldrenHeroSection";
import { BildoraAboutSection } from "@/components/site/BildoraAboutSection";
import { ServicesProcessTimeline } from "@/components/site/ServicesProcessTimeline";
import { BildoraProjectsShowcase } from "@/components/site/BildoraProjectsShowcase";
import { RegionShowcase } from "@/components/site/RegionShowcase";
import { PartnersSection } from "@/components/site/PartnersSection";
import { ResidencePermitOptionsSection } from "@/components/site/ResidencePermitOptionsSection";

type HomepageSectionConfig = {
  id: string;
  label?: string;
  visible?: boolean;
  order?: number;
};

function resolveHomepageSectionsSafe(
  settings?: Partial<SiteSettings> | null,
): HomepageSectionConfig[] {
  return resolveHomepageSections(settings);
}

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    try {
      const settings = await context.queryClient.ensureQueryData({
        queryKey: ["site-settings"],
        queryFn: loadPublicSettings,
        staleTime: 60000,
      });
      return { settings };
    } catch {
      return { settings: null };
    }
  },
  head: ({ loaderData }) => {
    const s = loaderData?.settings;
    const title =
      s?.siteTitle?.trim() ||
      "Avrasya Properties — Istanbul Luxury Real Estate & Investment Advisory";
    const desc =
      s?.metaDescription?.trim() ||
      "Istanbul property advisory for international buyers. Explore published property opportunities, independent legal review, and citizenship advisory services.";
    const canonical = s?.siteUrl?.trim() || "https://avrasyaproperties.com";
    const image =
      s?.ogImage?.trim() || "https://avrasyaproperties.com/images/properties/hero-main.jpg";
    const noindex = s?.indexingEnabled === false;
    return meta(title, desc, { canonical, image, noindex });
  },
  component: Home,
});

function Home() {
  const catalogue = useCatalogue();
  return (
    <HomeCollection
      properties={catalogue.properties}
      loading={catalogue.isPending}
      unavailable={catalogue.isError}
      retry={() => void catalogue.refetch()}
    />
  );
}

function HomeCollection({
  properties,
  loading,
  unavailable,
  retry,
}: {
  properties: PropertyRecord[];
  loading: boolean;
  unavailable: boolean;
  retry: () => void;
}) {
  const { t, locale } = useTranslation();
  const settings = useSiteSettings();
  const rawRegions = publicRegions(settings?.regions);
  const propertyCities = Array.from(new Set(properties.map((p) => p.city).filter(Boolean)));
  const extraRegions: Region[] = propertyCities
    .filter((cityName) => !regionForCity(cityName, rawRegions))
    .map((cityName) => ({
      slug: slugifyRegion(cityName),
      name: cityName,
      country: "Türkiye",
      summary: "",
      heroImage: "",
      districts: Array.from(
        new Set(
          properties
            .filter((p) => sameCity(p.city, cityName))
            .map((p) => p.location_label)
            .filter((x): x is string => Boolean(x)),
        ),
      ),
      hasSides: false,
      published: true,
      sortOrder: 99,
      seoTitle: "",
      seoDescription: "",
    }));
  const regions = [...rawRegions, ...extraRegions];
  const derived = Array.from(
    new Set(
      properties
        .map((r) => r.location_label)
        .filter((x): x is string => !!x && x !== "Location to confirm"),
    ),
  );
  const LOCATIONS = allDistricts(regions).length
    ? allDistricts(regions)
    : settings?.districts?.length
      ? settings.districts
      : derived;

  const featuredProperty =
    properties.find(
      (p) => (p as { featured?: boolean }).featured === true || p.details?.["featured"] === true,
    ) ?? properties[0];

  const design = settings?.websiteDesign;
  const rawCollectionTitle =
    (typeof design?.["homeCollectionTitle"] === "string" && design["homeCollectionTitle"].trim()) ||
    (typeof design?.["collectionHeading"] === "string" && design["collectionHeading"].trim()) ||
    "";
  const rawCollectionText =
    typeof design?.["homeCollectionText"] === "string" && design["homeCollectionText"].trim()
      ? design["homeCollectionText"].trim()
      : "";
  const rawJourneyTitle =
    typeof design?.["homeJourneyTitle"] === "string" && design["homeJourneyTitle"].trim()
      ? design["homeJourneyTitle"].trim()
      : "";

  const resolvedCollectionHeading =
    locale === "en" && rawCollectionTitle ? rawCollectionTitle : undefined;
  const resolvedCollectionSubtitle =
    locale === "en" && rawCollectionText ? rawCollectionText : undefined;
  const resolvedJourneyTitle =
    locale === "en" && rawJourneyTitle ? rawJourneyTitle : t.heroShowcase.highlightedServiceTitle;

  const orderedSections = resolveHomepageSectionsSafe(settings);
  const hasExplicitManaged = orderedSections.some(
    (s) => s.id === "managed" || s.id === "cms",
  );
  const sectionsToRender = hasExplicitManaged
    ? orderedSections
    : [...orderedSections, { id: "managed", visible: true, order: 999 }];

  const renderSection = (sectionId: string) => {
    switch (sectionId) {
      case "hero":
        return (
          <CaldrenHeroSection
            settings={settings}
            locale={locale}
            t={t}
            featuredProperty={featuredProperty}
          />
        );
      case "about":
        return (
          <BildoraAboutSection
            propertyCount={properties.length}
            districtCount={LOCATIONS.length}
          />
        );
      case "residency":
      case "residence_permit":
      case "residencePermit":
      case "why-turkiye":
        return <ResidencePermitOptionsSection variant="homepage" />;
      case "managed":
      case "cms":
        return (
          <ManagedPage slug="home" secondary>
            {null}
          </ManagedPage>
        );
      case "services":
      case "journey":
      case "process":
      case "timeline":
        return (
          <ServicesProcessTimeline
            sectionTitle={resolvedJourneyTitle}
            sectionSubtitle={t.services.subtitle}
            showActionButtons={true}
          />
        );
      case "locations":
      case "regions":
        return <RegionShowcase regions={regions} properties={properties} />;
      case "projects":
      case "collection":
      case "properties":
        return (
          <div data-home-collection>
            {loading ? (
              <div
                role="status"
                className="container-site py-8 text-center text-sm text-muted-foreground"
              >
                {t.common.loading}
              </div>
            ) : unavailable ? (
              <div role="alert" className="container-site py-8 text-center">
                <p className="text-sm text-foreground">{t.common.error}</p>
                <button onClick={retry} className="btn btn-outline mt-3 text-xs">
                  {t.common.retry}
                </button>
              </div>
            ) : properties.length === 0 ? (
              <div
                data-empty-collection
                className="container-site py-6 text-center text-xs text-muted-foreground"
              >
                {t.heroShowcase.emptyCollection}
              </div>
            ) : null}

            <BildoraProjectsShowcase
              properties={properties}
              collectionHeading={resolvedCollectionHeading}
              collectionSubtitle={resolvedCollectionSubtitle}
              settings={settings}
            />

            <Link to="/calculator" className="sr-only">
              {t.nav.calculator}
            </Link>
          </div>
        );
      case "partners":
        return <PartnersSection partners={settings?.partners} />;
      case "cta":
      default:
        return null;
    }
  };

  return (
    <div data-home-page>
      {sectionsToRender
        .filter((s) => s.visible !== false)
        .map((s) => (
          <Fragment key={s.id}>{renderSection(s.id)}</Fragment>
        ))}
    </div>
  );
}
