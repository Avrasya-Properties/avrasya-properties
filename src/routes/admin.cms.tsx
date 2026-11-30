import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  LayoutTemplate,
  Save,
  ExternalLink,
  Globe,
  MapPin,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
} from "lucide-react";
import { btnGhost, btnPrimary } from "@/admin/Shell";
import {
  DEFAULT_HOMEPAGE_SECTIONS,
  can,
  resolveHomepageSections,
  settingsRevision,
  updateSiteSettings,
  useDB,
  useSession,
  type HomepageSectionConfig,
} from "@/admin/store";
import { managedRows, saveManaged, deleteManaged } from "@/admin/management";
import { websiteChanged } from "@/lib/website-sync";
import {
  PUBLIC_PAGES,
  type CmsPage,
  type CmsSection,
  type PageSlug,
  moveSectionDown,
  moveSectionUp,
  normalizeSection,
  serializeSection,
  toggleSectionVisibility,
} from "@/admin/cms/types";
import { CmsSectionTree } from "@/admin/cms/CmsSectionTree";
import { CmsSectionEditor } from "@/admin/cms/CmsSectionEditor";
import { CmsLivePreview } from "@/admin/cms/CmsLivePreview";
import { UnsavedChangesDialog } from "@/admin/cms/UnsavedChangesGuard";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/admin/cms")({
  component: AdminCmsPage,
});

export function AdminCmsPage() {
  const db = useDB();
  const user = useSession();
  const editable = can(user, "publish");

  // CMS Pages & Sections State
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [allSections, setAllSections] = useState<CmsSection[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<PageSlug>("home");
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"split" | "editor" | "preview">("split");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [pendingSlugSwitch, setPendingSlugSwitch] = useState<PageSlug | null>(null);

  // Homepage 8-section layout order state
  const [homeLayout, setHomeLayout] = useState<HomepageSectionConfig[]>(() =>
    resolveHomepageSections(db.siteSettings),
  );
  const [homeLayoutDirty, setHomeLayoutDirty] = useState(false);
  const [savingHomeLayout, setSavingHomeLayout] = useState(false);
  const [homeLayoutExpanded, setHomeLayoutExpanded] = useState(true);

  useEffect(() => {
    if (!homeLayoutDirty) {
      setHomeLayout(resolveHomepageSections(db.siteSettings));
    }
  }, [db.siteSettings, homeLayoutDirty]);

  // Load pages and sections from DB / demo store
  const loadData = async (preferredSectionKey?: string) => {
    setLoading(true);
    try {
      const [rawPages, rawSections] = await Promise.all([
        managedRows("content_pages"),
        managedRows("content_sections"),
      ]);

      const parsedPages: CmsPage[] = rawPages.map((p) => ({
        id: String(p["id"]),
        slug: String(p["slug"]),
        title: String(p["title"] || p["slug"]),
        ...(typeof p["meta_description"] === "string"
          ? { meta_description: p["meta_description"] }
          : {}),
        published_status: (p["published_status"] as CmsPage["published_status"]) || "Published",
      }));

      // Ensure all 14 public pages exist in selector state
      PUBLIC_PAGES.forEach((pub) => {
        if (!parsedPages.some((p) => p.slug === pub.slug)) {
          parsedPages.push({
            id: `cp-${pub.slug}`,
            slug: pub.slug,
            title: pub.title,
            published_status: "Published",
          });
        }
      });

      const parsedSections: CmsSection[] = rawSections.map(normalizeSection);

      setPages(parsedPages);
      setAllSections(parsedSections);
      setIsDirty(false);

      if (preferredSectionKey) {
        const targetPage = parsedPages.find((p) => p.slug === selectedSlug);
        if (targetPage) {
          const matching = parsedSections.find(
            (s) => s.page_id === targetPage.id && s.section_key === preferredSectionKey,
          );
          if (matching) {
            setActiveSectionId(matching.id);
          }
        }
      }
    } catch (err) {
      console.error("Failed to load CMS data:", err);
      toast.error("Could not load CMS pages.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const activePublicPage = useMemo(() => {
    return PUBLIC_PAGES.find((p) => p.slug === selectedSlug) ?? PUBLIC_PAGES[0]!;
  }, [selectedSlug]);

  // Active page record
  const activePage = useMemo(() => {
    return (
      pages.find((p) => p.slug === selectedSlug) || {
        id: `cp-${selectedSlug}`,
        slug: selectedSlug,
        title: activePublicPage.title,
        published_status: "Published" as const,
      }
    );
  }, [pages, selectedSlug, activePublicPage.title]);

  // Active page's sections
  const currentSections = useMemo(() => {
    return allSections
      .filter((s) => s.page_id === activePage.id || s.page_id === `cp-${selectedSlug}`)
      .sort((a, b) => a.sort_order - b.sort_order);
  }, [allSections, activePage.id, selectedSlug]);

  // Set initial active section when page changes
  useEffect(() => {
    if (currentSections.length > 0) {
      if (!activeSectionId || !currentSections.some((s) => s.id === activeSectionId)) {
        setActiveSectionId(currentSections[0]!.id);
      }
    } else {
      setActiveSectionId(null);
    }
  }, [selectedSlug, currentSections, activeSectionId]);

  const activeSectionIndex = useMemo(() => {
    return currentSections.findIndex((s) => s.id === activeSectionId);
  }, [currentSections, activeSectionId]);

  const activeSection = useMemo(() => {
    return activeSectionIndex >= 0 ? (currentSections[activeSectionIndex] ?? null) : null;
  }, [currentSections, activeSectionIndex]);

  // Handlers for page switching with unsaved guard
  const requestPageSwitch = (slug: PageSlug) => {
    if (slug === selectedSlug) return;
    if (isDirty) {
      setPendingSlugSwitch(slug);
      return;
    }
    setSelectedSlug(slug);
  };

  const confirmDiscardAndSwitchPage = () => {
    if (!pendingSlugSwitch) return;
    const nextSlug = pendingSlugSwitch;
    setPendingSlugSwitch(null);
    setSelectedSlug(nextSlug);
    void loadData();
  };

  // Handlers for section changes
  const handleSectionUpdate = (updated: CmsSection) => {
    setIsDirty(true);
    setAllSections((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleSectionsReorder = (reordered: CmsSection[]) => {
    setIsDirty(true);
    const reorderedIds = new Set(reordered.map((r) => r.id));
    setAllSections((prev) => [...prev.filter((s) => !reorderedIds.has(s.id)), ...reordered]);
  };

  const handleToggleVisibility = (sectionId: string) => {
    setIsDirty(true);
    setAllSections((prev) => toggleSectionVisibility(prev, sectionId));
  };

  const handleAddSection = (key: string, title: string) => {
    setIsDirty(true);
    const nextOrder = currentSections.length + 1;
    const newSection: CmsSection = {
      id: `cs-${Date.now()}`,
      page_id: activePage.id,
      section_key: key,
      title,
      sort_order: nextOrder,
      is_visible: true,
      content_json: {
        title,
        kicker: activePublicPage.title,
        subtitle: "",
        paragraphs: [],
        cta_label: "",
        cta_link: "",
        cta_style: "primary",
        background_image: "",
        background_overlay: "dark",
        is_visible: true,
        enquiry: false,
        repeatable_items: [],
      },
    };
    setAllSections((prev) => [...prev, newSection]);
    setActiveSectionId(newSection.id);
  };

  const handleDeleteSection = (sectionId: string) => {
    if (!confirm("Are you sure you want to delete this section?")) return;
    setIsDirty(true);
    setAllSections((prev) => prev.filter((s) => s.id !== sectionId));
    if (activeSectionId === sectionId) {
      const remaining = currentSections.filter((s) => s.id !== sectionId);
      setActiveSectionId(remaining[0]?.id || null);
    }
  };

  // Save page sections handler — reloads DB rows afterward so real DB IDs replace synthetic IDs
  const handleSaveAll = async () => {
    setSaving(true);
    const activeKeyBeforeSave = activeSection?.section_key;
    try {
      // 1. Ensure page exists in content_pages and resolve its real DB id
      let allPagesRows = await managedRows("content_pages");
      let existingPage = allPagesRows.find((p) => p["slug"] === activePage.slug);
      if (!existingPage) {
        await saveManaged(
          "content_pages",
          {
            slug: activePage.slug,
            title: activePublicPage.title,
            published_status: activePage.published_status,
          },
          null,
        );
        allPagesRows = await managedRows("content_pages");
        existingPage = allPagesRows.find((p) => p["slug"] === activePage.slug);
      }

      const realPageId = String(existingPage?.["id"] ?? activePage.id);

      // 2. Load current persisted sections for this page
      const currentDbSections = await managedRows("content_sections");
      const currentDbForPage = currentDbSections.filter(
        (s) => s["page_id"] === realPageId || s["page_id"] === `cp-${activePage.slug}`,
      );

      // 3. Save updated / new sections bound to realPageId
      for (const sec of currentSections) {
        const original = currentDbForPage.find((dbSec) => dbSec["id"] === sec.id) || null;
        const serialized = serializeSection({ ...sec, page_id: realPageId });
        await saveManaged("content_sections", serialized, original);
      }

      // 4. Delete sections that were removed in UI
      const currentIds = new Set(currentSections.map((s) => s.id));
      for (const dbSec of currentDbForPage) {
        if (!currentIds.has(String(dbSec["id"]))) {
          await deleteManaged("content_sections", dbSec);
        }
      }

      websiteChanged();
      await loadData(activeKeyBeforeSave);
      toast.success(`Saved and published ${activePublicPage.title} sections.`);
    } catch (err) {
      console.error("Save error:", err);
      toast.error((err as Error).message || "Failed to save sections.");
    } finally {
      setSaving(false);
    }
  };

  // Homepage 8-section layout handlers
  const handleMoveHomeSection = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= homeLayout.length) return;
    const cloned = [...homeLayout];
    const [moved] = cloned.splice(index, 1);
    if (!moved) return;
    cloned.splice(target, 0, moved);
    setHomeLayout(cloned.map((item, idx) => ({ ...item, order: idx + 1 })));
    setHomeLayoutDirty(true);
  };

  const handleToggleHomeSection = (id: string) => {
    setHomeLayout((prev) =>
      prev.map((item) => (item.id === id ? { ...item, visible: !item.visible } : item)),
    );
    setHomeLayoutDirty(true);
  };

  const handleResetHomeLayout = () => {
    setHomeLayout(DEFAULT_HOMEPAGE_SECTIONS.map((item, idx) => ({ ...item, order: idx + 1 })));
    setHomeLayoutDirty(true);
  };

  const handleSaveHomeLayout = async () => {
    if (!editable) return;
    setSavingHomeLayout(true);
    try {
      const normalized = homeLayout.map((item, idx) => ({
        ...item,
        order: idx + 1,
      }));
      await updateSiteSettings(
        {
          websiteDesign: {
            ...db.siteSettings.websiteDesign,
            homepageSections: JSON.stringify(normalized),
          },
        },
        settingsRevision(),
      );
      websiteChanged();
      setHomeLayoutDirty(false);
      toast.success("Homepage section layout & order saved to live website.");
    } catch (err) {
      toast.error((err as Error).message || "Could not save homepage layout.");
    } finally {
      setSavingHomeLayout(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-60px)] -m-4 md:-m-6 flex-col bg-background">
      {/* Top Action Bar */}
      <div className="border-b bg-card px-6 py-3 shrink-0 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <div className="flex items-center gap-2">
              <LayoutTemplate className="size-5 text-brass" />
              <h1 className="text-base font-bold text-foreground">Page Builder</h1>
            </div>

            {/* Plain-English Page Selector Dropdown + Quick Badges */}
            <label className="flex items-center gap-2 text-xs">
              <span className="sr-only">Select website page</span>
              <select
                aria-label="Select website page"
                value={selectedSlug}
                onChange={(e) => requestPageSwitch(e.target.value as PageSlug)}
                className="h-8 rounded-md border border-input bg-background px-2.5 text-xs font-semibold text-foreground focus:border-brass focus:outline-none"
              >
                {PUBLIC_PAGES.map((page) => (
                  <option key={page.slug} value={page.slug}>
                    {page.title} ({page.path})
                  </option>
                ))}
              </select>
            </label>

            {isDirty && (
              <span className="flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
                <span>Unsaved Edits</span>
              </span>
            )}
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2">
            {/* View Mode Switcher */}
            <div className="hidden sm:flex items-center rounded-lg border bg-muted/30 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("split")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewMode === "split"
                    ? "bg-background text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Split View
              </button>
              <button
                type="button"
                onClick={() => setViewMode("editor")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewMode === "editor"
                    ? "bg-background text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Editor Only
              </button>
              <button
                type="button"
                onClick={() => setViewMode("preview")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewMode === "preview"
                    ? "bg-background text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Preview Only
              </button>
            </div>

            <a
              href={activePublicPage.path}
              target="_blank"
              rel="noreferrer"
              className={btnGhost + " !min-h-9 !py-1.5 text-xs"}
            >
              <Globe className="size-3.5 text-brass" />
              <span>View Live Page</span>
              <ExternalLink className="size-3 text-muted-foreground" />
            </a>

            <button
              type="button"
              disabled={!editable || !isDirty || saving}
              onClick={handleSaveAll}
              className={btnPrimary + " !min-h-9 !py-1.5 text-xs"}
            >
              <Save className="size-3.5" />
              <span>{saving ? "Saving..." : "Save & Publish"}</span>
            </button>
          </div>
        </div>

        {/* Live Website Location Strip + Quick Page Pills */}
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between border-t pt-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-brass/15 px-2.5 py-0.5 font-semibold text-brass">
              <MapPin className="size-3" />
              <span>{activePublicPage.title}</span>
            </span>
            <code className="rounded bg-muted px-2 py-0.5 font-mono text-[11px] text-foreground">
              {activePublicPage.path}
            </code>
            <span className="text-muted-foreground">{activePublicPage.locationDescription}</span>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {PUBLIC_PAGES.slice(0, 6).map((page) => (
              <button
                key={page.slug}
                type="button"
                onClick={() => requestPageSwitch(page.slug)}
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  selectedSlug === page.slug
                    ? "bg-[#163038] text-white"
                    : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {page.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Dedicated Homepage Section Layout & Order Card when Homepage is selected */}
      {selectedSlug === "home" && (
        <div className="border-b bg-muted/20 px-6 py-3 shrink-0">
          <div className="rounded-xl border bg-card shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
              <button
                type="button"
                onClick={() => setHomeLayoutExpanded((v) => !v)}
                className="flex items-center gap-2 text-left"
              >
                {homeLayoutExpanded ? (
                  <ChevronUp className="size-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="size-4 text-muted-foreground" />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-brass">
                      Homepage Section Layout &amp; Order
                    </h2>
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
                      {homeLayout.filter((s) => s.visible).length}/{homeLayout.length} visible
                    </span>
                    {homeLayoutDirty && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                        Layout modified
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Reorder or show/hide the 8 built-in sections on the live Homepage (/).
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!editable}
                  onClick={handleResetHomeLayout}
                  className="inline-flex items-center gap-1 rounded border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
                >
                  <RotateCcw className="size-3" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  disabled={!editable || !homeLayoutDirty || savingHomeLayout}
                  onClick={handleSaveHomeLayout}
                  className="inline-flex items-center gap-1.5 rounded bg-[#163038] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#163038]/90 disabled:opacity-40"
                >
                  <Save className="size-3 text-[#C5A059]" />
                  <span>{savingHomeLayout ? "Saving..." : "Save Homepage Layout"}</span>
                </button>
              </div>
            </div>

            {homeLayoutExpanded && (
              <div className="grid gap-2 border-t p-3 sm:grid-cols-2 lg:grid-cols-4">
                {homeLayout.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 transition-colors ${
                      item.visible
                        ? "border-border bg-background"
                        : "border-border/60 bg-muted/40 opacity-65"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="flex size-5 shrink-0 items-center justify-center rounded bg-muted text-[10px] font-mono font-bold text-muted-foreground">
                          #{idx + 1}
                        </span>
                        <span className="truncate text-xs font-semibold text-foreground">
                          {item.label}
                        </span>
                      </div>
                      {item.description && (
                        <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={!editable}
                        onClick={() => handleToggleHomeSection(item.id)}
                        className={`rounded p-1 hover:bg-muted disabled:opacity-30 ${
                          item.visible ? "text-emerald-600" : "text-amber-500"
                        }`}
                        title={item.visible ? "Hide from homepage" : "Show on homepage"}
                      >
                        {item.visible ? (
                          <Eye className="size-3.5" />
                        ) : (
                          <EyeOff className="size-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={!editable || idx === 0}
                        onClick={() => handleMoveHomeSection(idx, -1)}
                        className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-25"
                        title="Move up"
                      >
                        <ArrowUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={!editable || idx === homeLayout.length - 1}
                        onClick={() => handleMoveHomeSection(idx, 1)}
                        className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-25"
                        title="Move down"
                      >
                        <ArrowDown className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Workspace: 3 Columns (Tree, Editor, Preview) */}
      <div className="flex flex-1 overflow-hidden min-h-0">
        {/* Column 1: Section Tree */}
        {viewMode !== "preview" && (
          <div className="w-72 shrink-0 h-full overflow-hidden">
            <CmsSectionTree
              sections={currentSections}
              activeSectionId={activeSectionId}
              pageTitle={activePublicPage.title}
              onSelectSection={setActiveSectionId}
              onReorder={handleSectionsReorder}
              onToggleVisibility={handleToggleVisibility}
              onAddSection={handleAddSection}
              onDeleteSection={handleDeleteSection}
              disabled={!editable || loading}
            />
          </div>
        )}

        {/* Column 2: Section Editor */}
        {viewMode !== "preview" && (
          <div
            className={`flex-1 h-full overflow-hidden border-r ${viewMode === "split" ? "max-w-[45%]" : "max-w-full"}`}
          >
            {activeSection ? (
              <CmsSectionEditor
                section={activeSection}
                pageTitle={activePublicPage.title}
                onChange={handleSectionUpdate}
                onDelete={handleDeleteSection}
                onMoveUp={() =>
                  handleSectionsReorder(moveSectionUp(currentSections, activeSectionIndex))
                }
                onMoveDown={() =>
                  handleSectionsReorder(moveSectionDown(currentSections, activeSectionIndex))
                }
                canMoveUp={activeSectionIndex > 0}
                canMoveDown={
                  activeSectionIndex >= 0 && activeSectionIndex < currentSections.length - 1
                }
                disabled={!editable}
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-8 text-center text-muted-foreground">
                <LayoutTemplate className="size-12 opacity-30 mb-3" />
                <h3 className="text-sm font-semibold text-foreground">
                  {loading ? "Loading page sections..." : "No Section Selected"}
                </h3>
                <p className="mt-1 text-xs max-w-sm">
                  {loading
                    ? "Fetching content blocks from the workspace."
                    : "Select a section from the hierarchy tree on the left or click \"Add\" to build your page."}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Column 3: Live Layout Preview */}
        {(viewMode === "split" || viewMode === "preview") && (
          <div className="flex-1 h-full overflow-hidden">
            <CmsLivePreview
              page={activePage}
              sections={currentSections}
              pagePath={activePublicPage.path}
              activeSectionId={activeSectionId}
              onSelectSection={setActiveSectionId}
            />
          </div>
        )}
      </div>

      {/* Confirm Page Switch Modal when unsaved changes exist */}
      <AlertDialog
        open={pendingSlugSwitch !== null}
        onOpenChange={(open) => {
          if (!open) setPendingSlugSwitch(null);
        }}
      >
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-500">
              <AlertTriangle className="size-5 shrink-0" />
              <AlertDialogTitle className="text-base font-semibold">
                Unsaved Page Edits
              </AlertDialogTitle>
            </div>
            <AlertDialogDescription className="text-xs leading-relaxed text-muted-foreground pt-1">
              You have unsaved changes on <strong>{activePublicPage.title}</strong>. Switching
              pages now will discard your unpublished edits.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs">Stay on {activePublicPage.title}</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDiscardAndSwitchPage}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 text-xs"
            >
              Discard &amp; Switch Page
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Unsaved Changes Guard Dialog for route navigation */}
      <UnsavedChangesDialog
        isDirty={isDirty || homeLayoutDirty}
        title="Unsaved CMS Changes"
        description="You have unsaved section or layout modifications. Navigating to another route will discard all unpublished edits."
      />
    </div>
  );
}
