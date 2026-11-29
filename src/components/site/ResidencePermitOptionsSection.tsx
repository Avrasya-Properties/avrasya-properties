import React from "react";
import { Link } from "@tanstack/react-router";
import { Building2, Landmark, ShieldCheck, ArrowRight, CheckCircle2, Info } from "lucide-react";

export const RESIDENCE_PERMIT_ANNOUNCEMENT =
  "Residence Permit Investment Options: $150,000 for 3 Years | $200,000 for 5 Years — Real Estate or Eligible Bank Deposit Investment (Subject to Applicable Requirements).";

export const RESIDENCE_PERMIT_DISCLAIMER_FULL =
  "Eligibility, investment requirements, residence permit duration, and approval are subject to applicable Turkish laws and regulations. Requirements may change, and approval is not guaranteed.";

export const RESIDENCE_PERMIT_DISCLAIMER_SHORT =
  "Eligibility and approval are subject to Turkish laws and regulations.";

export interface ResidencePermitTier {
  id: "3-year" | "5-year";
  amountUsd: number;
  amountFormatted: string;
  durationYears: number;
  durationLabel: string;
  title: string;
  subtitle: string;
  realEstateSummary: string;
  bankDepositSummary: string;
  highlights: string[];
}

export const RESIDENCE_PERMIT_TIERS: ResidencePermitTier[] = [
  {
    id: "3-year",
    amountUsd: 150000,
    amountFormatted: "$150,000 USD",
    durationYears: 3,
    durationLabel: "3-Year Residence Permit Option",
    title: "$150,000 Investment",
    subtitle: "3-Year Residence Permit Option",
    realEstateSummary:
      "Purchase qualifying residential or commercial property in Türkiye valued at $150,000 USD or more.",
    bankDepositSummary:
      "Alternative option: place $150,000 USD in an eligible Turkish bank deposit, subject to regulatory requirements.",
    highlights: [
      "Minimum qualifying investment of $150,000 USD",
      "Eligible for a 3-year residence permit application",
      "Primary route: Qualifying real estate purchase in Türkiye",
      "Secondary route: Eligible bank deposit investment",
    ],
  },
  {
    id: "5-year",
    amountUsd: 200000,
    amountFormatted: "$200,000 USD",
    durationYears: 5,
    durationLabel: "5-Year Residence Permit Option",
    title: "$200,000 Investment",
    subtitle: "5-Year Residence Permit Option",
    realEstateSummary:
      "Purchase qualifying residential or commercial property in Türkiye valued at $200,000 USD or more.",
    bankDepositSummary:
      "Alternative option: place $200,000 USD in an eligible Turkish bank deposit, subject to regulatory requirements.",
    highlights: [
      "Minimum qualifying investment of $200,000 USD",
      "Eligible for a 5-year residence permit application",
      "Primary route: Qualifying real estate purchase in Türkiye",
      "Secondary route: Eligible bank deposit investment",
    ],
  },
];

export interface ResidencePermitOptionsSectionProps {
  variant?: "homepage" | "citizenship" | "compact";
  className?: string;
}

export const ResidencePermitOptionsSection: React.FC<ResidencePermitOptionsSectionProps> = ({
  variant = "homepage",
  className = "",
}) => {
  const isCitizenshipPage = variant === "citizenship";

  return (
    <section
      data-residence-permit-options
      data-variant={variant}
      className={`relative overflow-hidden border-y border-[#163038]/10 bg-[#F9F8F5] py-14 sm:py-20 ${className}`}
    >
      <div className="container-site">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C5A059]/35 bg-[#C5A059]/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9A7432]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#C5A059]" />
              <span>
                {isCitizenshipPage
                  ? "Separate from Turkish Citizenship ($400,000)"
                  : "Residence Permit Investment Options"}
              </span>
            </div>

            <h2 className="headline mt-4 text-3xl text-[#163038] sm:text-4xl">
              {isCitizenshipPage
                ? "Other Investment-Based Residence Permit Options"
                : "Invest in Türkiye and Apply for a 3-Year or 5-Year Residence Permit."}
            </h2>

            <p className="mt-3 text-base leading-relaxed text-[#163038]/75">
              {isCitizenshipPage
                ? "If you are looking for multi-year legal residency in Türkiye without committing to the $400,000 citizenship threshold, two investment-based residence permit options are available. Note that residence permits are distinct from Turkish citizenship and do not automatically grant a passport."
                : "International buyers can qualify to apply for a multi-year Turkish residence permit starting from $150,000 USD. Qualifying real estate in Türkiye is our primary focus, with an eligible bank deposit available as a secondary route."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/properties"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#163038] px-6 text-xs font-semibold uppercase tracking-wider text-white no-underline shadow-sm transition-colors hover:bg-[#0E2228]"
            >
              <span>Explore Qualifying Properties</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex h-11 items-center justify-center rounded-full border border-[#163038]/25 bg-white px-5 text-xs font-semibold uppercase tracking-wider text-[#163038] no-underline transition-colors hover:border-[#163038] hover:bg-[#163038]/5"
            >
              Ask Our Legal Team
            </Link>
          </div>
        </div>

        {/* Two Main Investment Option Cards: $150,000 (3-Year) & $200,000 (5-Year) */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {RESIDENCE_PERMIT_TIERS.map((tier, idx) => (
            <div
              key={tier.id}
              data-residence-tier={tier.id}
              className="flex flex-col justify-between rounded-2xl border border-[#163038]/12 bg-white p-6 shadow-xs transition-all hover:border-[#C5A059]/60 hover:shadow-md sm:p-8"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#163038]/10 pb-5">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9A7432]">
                      Option 0{idx + 1} · {tier.durationYears} Years
                    </span>
                    <h3 className="mt-1 font-display text-2xl font-bold text-[#163038] sm:text-3xl">
                      {tier.amountFormatted}
                    </h3>
                  </div>
                  <span className="inline-flex items-center rounded-full bg-[#163038] px-4 py-1.5 text-xs font-semibold text-[#EAD59B]">
                    {tier.durationLabel}
                  </span>
                </div>

                {/* Primary Method: Real Estate Investment (Visually Prominent) */}
                <div className="mt-5 rounded-xl border border-[#C5A059]/35 bg-[#F9F8F5] p-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#163038] text-[#C5A059]">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#163038]">
                          1. Qualifying Real Estate Investment
                        </span>
                        <span className="rounded-full bg-[#C5A059]/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#8A6421]">
                          Primary Focus
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#163038]/80">
                        {tier.realEstateSummary}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Secondary Method: Eligible Bank Deposit (Subtle Alternative) */}
                <div className="mt-3 rounded-xl border border-[#163038]/10 bg-white p-3.5">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#163038]/8 text-[#163038]/70">
                      <Landmark className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-[#163038]/85">
                          2. Eligible Bank Deposit Investment
                        </span>
                        <span className="text-[10px] font-medium uppercase tracking-wider text-[#163038]/55">
                          Alternative Route
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#163038]/65">
                        {tier.bankDepositSummary}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Key Highlights */}
                <ul className="mt-5 space-y-2">
                  {tier.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-[#163038]/80"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C5A059]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#163038]/10 pt-4">
                <Link
                  to="/properties"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#163038] no-underline hover:text-[#9A7432]"
                >
                  <span>Browse Properties From {tier.amountFormatted}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#163038]/8 px-3.5 py-1.5 text-xs font-semibold text-[#163038] no-underline transition-colors hover:bg-[#163038] hover:text-white"
                >
                  Request {tier.durationYears}-Year Option Info
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Clear Program Comparison & Legal Disclaimer Bar */}
        <div className="mt-8 grid grid-cols-1 gap-4 rounded-xl border border-[#163038]/12 bg-white p-5 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#163038]">
              How Residence Permit Options Differ From Turkish Citizenship ($400,000)
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#163038]/75">
              The <strong>$150,000 (3-Year)</strong> and <strong>$200,000 (5-Year)</strong> options
              are for <strong>residence permits</strong> in Türkiye. Full{" "}
              <strong>Turkish Citizenship by Investment</strong> requires a minimum{" "}
              <strong>$400,000 USD</strong> qualifying investment held for 3 years. Not every
              property automatically qualifies; our legal team verifies eligibility before purchase.
            </p>
          </div>
          <div className="border-t border-[#163038]/10 pt-3 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
            <div className="flex items-start gap-2.5 text-[11.5px] leading-relaxed text-[#163038]/70">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A059]" />
              <p className="m-0">{RESIDENCE_PERMIT_DISCLAIMER_FULL}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ResidencePermitOptionsSection;
