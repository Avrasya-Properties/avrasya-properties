import { ManagedPage } from "@/components/site/ManagedPage";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useFaqs } from "@/data/live";
import { useTranslation } from "@/hooks/useLanguage";
import {
  ArrowRight,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Coins,
  DollarSign,
  FileCheck2,
  Globe2,
  HelpCircle,
  Landmark,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Margin, PageIntro } from "@/components/site/Chrome";
import { ResidencePermitOptionsSection } from "@/components/site/ResidencePermitOptionsSection";
import { LazyPassportCanvas } from "@/components/3d";
import { meta } from "@/components/site/TextPage";

export const Route = createFileRoute("/citizenship")({
  head: () =>
    meta(
      "Turkish Citizenship by Investment ($400,000) · Avrasya Properties",
      "Clear, comprehensive guide and interactive cost calculator for obtaining Turkish citizenship through qualifying Istanbul real estate. Step-by-step roadmap and cost breakdowns.",
      "/citizenship",
    ),
  component: () => (
    <ManagedPage slug="citizenship">
      <CitizenshipPage />
    </ManagedPage>
  ),
});

export function CitizenshipPage() {
  const { t, locale } = useTranslation();
  // Calculator state
  const [propertyPrice, setPropertyPrice] = useState(450000);
  const [hasSpouse, setHasSpouse] = useState(true);
  const [childrenCount, setChildrenCount] = useState(2);
  const [vatExempt, setVatExempt] = useState(true);

  // Fee calculations
  const totalApplicants = 1 + (hasSpouse ? 1 : 0) + childrenCount;
  const tapuTransferFee = propertyPrice * 0.04; // 4% standard title deed fee (often 2% buyer / 2% developer)
  const spkAppraisalFee = 1200; // SPK certified valuation report
  const dabAndNotary = 1500; // Foreign exchange certificate (DAB) & sworn legal translations
  const legalRepresentation = 6500; // Complete bar-certified CBI attorney representation for family
  const govtFilingPerPerson = 850;
  const totalGovtFiling = totalApplicants * govtFilingPerPerson;
  const estimatedTotal =
    propertyPrice +
    tapuTransferFee +
    spkAppraisalFee +
    dabAndNotary +
    legalRepresentation +
    totalGovtFiling;

  const benefits = [
    { title: t.citizenship.req1Title, desc: t.citizenship.req1Desc },
    { title: t.citizenship.req2Title, desc: t.citizenship.req2Desc },
    { title: t.citizenship.req3Title, desc: t.citizenship.req3Desc },
    { title: t.citizenship.req4Title, desc: t.citizenship.req4Desc },
  ];

  const faqQuery = useFaqs();
  const liveCitizenshipFaqs = (faqQuery.data ?? [])
    .filter((f) => {
      if (!f.question || !f.answer) return false;
      const cat = (f.category ?? "").toLowerCase();
      return (
        !cat ||
        cat.includes("citizen") ||
        cat.includes("cbi") ||
        cat.includes("residen") ||
        cat.includes("legal")
      );
    })
    .map((f) => [f.question, f.answer] as [string, string]);

  const faqs =
    locale === "en" && liveCitizenshipFaqs.length > 0
      ? liveCitizenshipFaqs
      : t.services.faqs.map((f) => [f.q, f.a] as [string, string]);

  const steps = [
    {
      num: "01",
      title: t.citizenship.step1Title,
      duration: t.citizenship.step1Duration,
      desc: t.citizenship.step1Desc,
      icon: Building2,
    },
    {
      num: "02",
      title: t.citizenship.step2Title,
      duration: t.citizenship.step2Duration,
      desc: t.citizenship.step2Desc,
      icon: Landmark,
    },
    {
      num: "03",
      title: t.citizenship.step3Title,
      duration: t.citizenship.step3Duration,
      desc: t.citizenship.step3Desc,
      icon: FileCheck2,
    },
    {
      num: "04",
      title: t.citizenship.step4Title,
      duration: t.citizenship.step4Duration,
      desc: t.citizenship.step4Desc,
      icon: ShieldCheck,
    },
    {
      num: "05",
      title: t.citizenship.step5Title,
      duration: t.citizenship.step5Duration,
      desc: t.citizenship.step5Desc,
      icon: Users,
    },
  ];

  return (
    <>
      <PageIntro
        eyebrow={t.citizenship.eyebrow}
        title={
          <>
            {t.citizenship.title} <em>{t.citizenship.titleEm}</em>
          </>
        }
      >
        <p>{t.citizenship.description}</p>
      </PageIntro>

      {/* Highlights Strip */}
      <section className="border-b bg-card py-6">
        <div className="container-site grid grid-cols-2 gap-6 md:grid-cols-4">
          <div className="border-l-2 border-brass pl-4">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              {t.home.cbiEyebrow.split("·")[0] || "CBI"}
            </p>
            <p className="font-display text-2xl font-bold text-foreground">$400,000 USD</p>
            <p className="text-xs text-muted-foreground">{t.home.cbiPillar3Title}</p>
          </div>
          <div className="border-l-2 border-brass pl-4">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              {t.citizenship.stepsEyebrow}
            </p>
            <p className="font-display text-2xl font-bold text-foreground">
              {t.citizenship.step5Duration}
            </p>
            <p className="text-xs text-muted-foreground">{t.citizenship.step5Title}</p>
          </div>
          <div className="border-l-2 border-brass pl-4">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              {t.home.cbiPillar1Title}
            </p>
            <p className="font-display text-2xl font-bold text-foreground">
              {t.home.cbiPillar1Title}
            </p>
            <p className="text-xs text-muted-foreground">{t.home.cbiPillar1Desc}</p>
          </div>
          <div className="border-l-2 border-brass pl-4">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              {t.home.cbiPillar3Title}
            </p>
            <p className="font-display text-2xl font-bold text-foreground">
              {t.citizenship.req4Title}
            </p>
            <p className="text-xs text-muted-foreground">{t.home.cbiPillar3Desc}</p>
          </div>
        </div>
      </section>

      {/* 3D Sovereign Turkish Passport Experience Banner */}
      <section className="border-b bg-[#163038] text-on-dark py-12 relative overflow-hidden">
        <div className="container-site grid gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7">
            <span className="font-mono text-xs uppercase tracking-widest text-brass">
              {t.calculatorExtra.turkishCbiProgram} · {t.calculatorExtra.law5901}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-on-dark mt-2">
              {t.citizenship.title} {t.citizenship.titleEm}
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-on-dark-muted max-w-xl">
              {t.citizenship.description}
            </p>
            <div className="mt-6 flex flex-wrap gap-4 text-xs font-mono">
              <div className="rounded-xs border border-brass/30 bg-brass/10 px-3 py-1.5 text-brass">
                ✓ {t.home.cbiPillar1Title}
              </div>
              <div className="rounded-xs border border-white/20 bg-white/5 px-3 py-1.5 text-on-dark-muted">
                ✓ {t.home.cbiPillar2Title}
              </div>
            </div>
          </div>
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-full max-w-[340px] h-[340px] sm:h-[380px]">
              <LazyPassportCanvas className="w-full h-full" interactive={true} />
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Financial Calculator */}
      <section className="container-site py-16">
        <div className="mb-8">
          <p className="eyebrow">{t.citizenship.calcEyebrow}</p>
          <h2 className="font-display text-3xl font-semibold text-foreground md:text-4xl">
            {t.citizenship.calcTitle}
          </h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">{t.citizenship.calcSubtitle}</p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Controls Panel */}
          <div className="card-elevate space-y-6 rounded-xs border border-border/80 bg-card p-6 lg:col-span-6 md:p-8 shadow-xs">
            <h3 className="text-lg font-semibold text-foreground">{t.citizenship.calcTitle}</h3>

            {/* Slider */}
            <div>
              <div className="flex justify-between items-center text-sm">
                <label className="font-medium text-foreground">
                  {t.citizenship.propertyPriceLabel}
                </label>
                <span className="font-mono text-lg font-bold text-brass">
                  ${new Intl.NumberFormat("en-US").format(propertyPrice)} USD
                </span>
              </div>
              <input
                type="range"
                min="400000"
                max="2000000"
                step="25000"
                value={propertyPrice}
                onChange={(e) => setPropertyPrice(Number(e.target.value))}
                className="range-luxury my-3"
              />
              <div className="mt-1 flex justify-between text-[11px] text-muted-foreground">
                <span>$400,000 ({t.calculatorExtra.minCbiBtn})</span>
                <span>$1,000,000</span>
                <span>$2,000,000+</span>
              </div>
            </div>

            {/* Family composition */}
            <div className="space-y-4 pt-4 border-t">
              <label className="text-sm font-medium text-foreground block">
                {t.home.cbiPillar1Title}
              </label>

              <div className="flex items-center justify-between rounded-lg border bg-background p-3">
                <span className="text-sm">{t.citizenship.includeSpouse}</span>
                <input
                  type="checkbox"
                  checked={hasSpouse}
                  onChange={(e) => setHasSpouse(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-brass focus:ring-brass"
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border bg-background p-3">
                <span className="text-sm">
                  {t.citizenship.childrenCountLabel} ({childrenCount})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setChildrenCount(Math.max(0, childrenCount - 1))}
                    className="h-7 w-7 rounded border bg-card text-sm font-bold hover:bg-muted"
                  >
                    -
                  </button>
                  <span className="w-5 text-center font-mono text-sm font-medium">
                    {childrenCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setChildrenCount(Math.min(6, childrenCount + 1))}
                    className="h-7 w-7 rounded border bg-card text-sm font-bold hover:bg-muted"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border bg-background p-3">
                <div>
                  <span className="text-sm block">{t.citizenship.vatExemptLabel}</span>
                  <span className="text-[11px] text-muted-foreground">
                    {t.citizenship.vatExemptNote}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={vatExempt}
                  onChange={(e) => setVatExempt(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-brass focus:ring-brass"
                />
              </div>
            </div>
          </div>

          {/* Breakdown Summary Panel */}
          <div className="card-elevate rounded-xs border border-border/80 bg-card p-6 lg:col-span-6 md:p-8 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b pb-4">
                <h3 className="text-lg font-semibold text-foreground">
                  {t.citizenship.breakdownTitle}
                </h3>
                <span className="rounded bg-brass/10 px-3 py-1 text-xs font-semibold text-brass">
                  {totalApplicants} {t.calculatorExtra.applicantsSuffix}
                </span>
              </div>

              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between py-1">
                  <dt className="text-muted-foreground">{t.citizenship.breakdownPropertyPrice}</dt>
                  <dd className="font-mono font-medium text-foreground">
                    ${new Intl.NumberFormat("en-US").format(propertyPrice)}
                  </dd>
                </div>
                <div className="flex justify-between py-1">
                  <dt className="text-muted-foreground">{t.citizenship.breakdownTapuFee}</dt>
                  <dd className="font-mono font-medium text-foreground">
                    ${new Intl.NumberFormat("en-US").format(tapuTransferFee)}
                  </dd>
                </div>
                <div className="flex justify-between py-1">
                  <dt className="text-muted-foreground">{t.citizenship.breakdownSpk}</dt>
                  <dd className="font-mono font-medium text-foreground">
                    ${new Intl.NumberFormat("en-US").format(spkAppraisalFee)}
                  </dd>
                </div>
                <div className="flex justify-between py-1">
                  <dt className="text-muted-foreground">{t.citizenship.breakdownDabNotary}</dt>
                  <dd className="font-mono font-medium text-foreground">
                    ${new Intl.NumberFormat("en-US").format(dabAndNotary)}
                  </dd>
                </div>
                <div className="flex justify-between py-1">
                  <dt className="text-muted-foreground">{t.citizenship.breakdownLegal}</dt>
                  <dd className="font-mono font-medium text-foreground">
                    ${new Intl.NumberFormat("en-US").format(legalRepresentation)}
                  </dd>
                </div>
                <div className="flex justify-between py-1 border-b pb-3">
                  <dt className="text-muted-foreground">{t.citizenship.breakdownGovtFiling}</dt>
                  <dd className="font-mono font-medium text-foreground">
                    ${new Intl.NumberFormat("en-US").format(totalGovtFiling)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 pt-4 border-t">
              <div className="flex items-baseline justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    {t.citizenship.totalEstimatedOutlay}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {t.citizenship.calcSubtitle}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display text-3xl font-bold text-brass tabular-nums">
                    ${new Intl.NumberFormat("en-US").format(estimatedTotal)}
                  </p>
                  <p className="text-[11px] text-muted-foreground font-mono">
                    {t.calculatorExtra.netUsdNote}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/properties"
                  search={{ cbiOnly: true }}
                  className="btn btn-primary flex-1 justify-center btn-shimmer"
                >
                  {t.citizenship.cbiQualifiedTag}
                </Link>
                <Link
                  to="/contact"
                  className="btn btn-outline flex-1 justify-center hover:border-brass/70 hover:text-brass transition-colors"
                >
                  {t.citizenship.startCbiConsultation}
                </Link>
              </div>
              <div className="mt-3 text-center">
                <Link
                  to="/calculator"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brass hover:underline"
                >
                  <span>Open Full Investment Calculator</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Distinct Section: Other Investment-Based Residence Permit Options ($150,000 / 3-Year & $200,000 / 5-Year) */}
      <div id="residence-permit-options">
        <ResidencePermitOptionsSection variant="citizenship" />
      </div>

      {/* Six-Stage Legal Process Roadmap */}
      <section className="border-t bg-ink text-on-dark py-20">
        <div className="container-site">
          <div className="max-w-2xl">
            <p className="eyebrow text-brass">{t.citizenship.stepsEyebrow}</p>
            <h2 className="font-display text-3xl font-semibold md:text-4xl text-on-dark">
              {t.citizenship.stepsTitle}
            </h2>
            <p className="mt-3 text-on-dark-muted">{t.citizenship.description}</p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {steps.map((s) => (
              <div
                key={s.num}
                className="card-elevate group relative rounded-xs border border-white/10 bg-white/5 p-6 transition-all hover:border-brass/50 hover:bg-white/[0.08]"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-2xl font-bold text-brass">{s.num}</span>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-on-dark-muted">
                    {s.duration}
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <s.icon className="h-5 w-5 text-brass" />
                  <h3 className="font-display text-lg font-semibold text-on-dark">{s.title}</h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-on-dark-muted">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Grid */}
      <section className="container-site py-20">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="eyebrow">{t.citizenship.keyRequirementsEyebrow}</p>
          <h2 className="font-display text-3xl font-semibold md:text-4xl">
            {t.citizenship.keyRequirementsTitle}
          </h2>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((b) => (
            <div
              key={b.title}
              className="card-elevate rounded-xs border border-border/80 bg-card p-6 shadow-xs transition-all hover:border-brass/70 hover:shadow-lg hover:-translate-y-1"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xs bg-brass/10 text-brass mb-4">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <h3 className="font-display text-xl font-semibold text-foreground">{b.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{b.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Questions & Legal Clarification */}
      <Margin label={t.services.faqEyebrow}>
        <div className="space-y-6">
          {faqs.map(([q, a]) => (
            <div key={q} className="rounded-lg border bg-card p-6">
              <h3 className="font-display text-lg font-semibold text-foreground">{q}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a}</p>
            </div>
          ))}
        </div>
      </Margin>

      {/* Strict Compliance Disclaimer */}
      <Margin label={t.servicesUi.importantNotice}>
        <div className="rounded-xl border-l-4 border-brass bg-card p-6 text-sm leading-relaxed text-muted-foreground space-y-2">
          <p className="font-semibold text-foreground">{t.servicesUi.legalRepHeading}</p>
          <p>{t.servicesUi.regulatoryNotice}</p>
          <p className="text-xs text-muted-foreground">
            Eligibility, investment requirements, residence permit duration, and citizenship or residency approval are subject to applicable Turkish laws and regulations. Requirements may change, and approval is not guaranteed.
          </p>
        </div>
      </Margin>
    </>
  );
}
