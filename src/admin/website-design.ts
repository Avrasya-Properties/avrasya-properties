export const DESIGN_FIELDS = [
  {
    key: "logoDark",
    label: "Logo on light backgrounds",
    image: true,
    where: "Site Header (light theme) & Mobile Navigation",
    description: "Primary dark-ink brand logo displayed on light page headers and navigation drawers.",
  },
  {
    key: "logoLight",
    label: "Logo on dark backgrounds",
    image: true,
    where: "Site Header (dark theme), Preloader & Footer",
    description: "Inverted light brand logo displayed over dark hero headers, preloader, and the footer.",
  },
  {
    key: "heroMain",
    label: "Main homepage photo",
    image: true,
    where: "Homepage Hero Banner (Primary Visual)",
    description: "Main architectural photograph shown inside the homepage hero showcase.",
  },
  {
    key: "heroAlt",
    label: "Second homepage photo",
    image: true,
    where: "Homepage Hero Banner (Secondary Visual)",
    description: "Secondary lifestyle/skyline photograph paired with the homepage hero section.",
  },
  {
    key: "heroMainTitle",
    label: "Main photo title",
    where: "Homepage Hero Primary Photo Caption",
    description: "Caption label displayed alongside the main homepage hero photograph.",
  },
  {
    key: "heroAltTitle",
    label: "Second photo title",
    where: "Homepage Hero Secondary Photo Caption",
    description: "Caption label displayed alongside the secondary homepage hero photograph.",
  },
  {
    key: "homeCollectionTitle",
    label: "Property collection heading",
    where: "Homepage Featured Properties Section",
    description: "Section heading shown above the curated Istanbul property collection on the homepage.",
  },
  {
    key: "homeCollectionText",
    label: "Property collection description",
    where: "Homepage Featured Properties Section",
    description: "Introductory paragraph displayed beneath the featured property collection heading.",
  },
  {
    key: "homeJourneyTitle",
    label: "Buying journey heading",
    where: "Homepage Why Türkiye / Buying Journey Section",
    description: "Section heading for the international buyer & citizenship advisory journey block.",
  },
  {
    key: "footerImage",
    label: "Additional footer image",
    image: true,
    where: "Site Footer (Brand Accent Area)",
    description: "Optional supplementary visual or accreditation badge rendered in the website footer.",
  },
  {
    key: "footerNote",
    label: "Footer description",
    where: "Site Footer (Left Brand Column)",
    description: "Short positioning statement rendered beneath the brand logo in the website footer.",
  },
] as const;
export function validPublicImage(value: string) {
  return value === "" || (value.length <= 2048 && /^(https:\/\/|\/images\/)[^\s]+$/.test(value));
}
