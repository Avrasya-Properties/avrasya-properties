import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import {
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_SITE_SETTINGS,
  parsePipeSeparatedAnnouncements,
  resolveAnnouncementsList,
  serializeAnnouncementsToText,
} from "@/admin/demo";
import { decodeSettings, encodeSettings } from "@/admin/mappers";
import { AnnouncementTicker } from "@/components/site/AnnouncementTicker";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, className, ...rest }: any) => (
    <a href={typeof to === "string" ? to : "#"} className={className} {...rest}>
      {children}
    </a>
  ),
}));

describe("Announcement Ticker & Pipe Parser", () => {
  const originalMatchMedia = window.matchMedia;

  const mockReducedMotion = (reduced: boolean) => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: reduced && query.includes("prefers-reduced-motion: reduce"),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  };

  beforeEach(() => {
    mockReducedMotion(false);
  });

  afterEach(() => {
    cleanup();
    window.matchMedia = originalMatchMedia;
  });

  it("splits pipe-separated announcements, trims spaces, deduplicates, and preserves tier clauses", () => {
    const parsed = parsePipeSeparatedAnnouncements(
      "  New residence permit options available | Explore our latest Istanbul properties | Book a private consultation | Explore our latest Istanbul properties |   ",
    );
    expect(parsed).toEqual([
      "New residence permit options available",
      "Explore our latest Istanbul properties",
      "Book a private consultation",
    ]);

    const defaultsParsed = parsePipeSeparatedAnnouncements(
      serializeAnnouncementsToText(DEFAULT_ANNOUNCEMENTS),
    );
    expect(defaultsParsed).toHaveLength(4);
    expect(defaultsParsed[0]).toBe(
      "NEW RESIDENCE PERMIT OPTIONS — $150,000 FOR 3 YEARS | $200,000 FOR 5 YEARS",
    );
  });

  it("renders all 4 default announcements in a continuous scrolling ticker and pauses on hover", () => {
    const { container } = render(<AnnouncementTicker settings={DEFAULT_SITE_SETTINGS} />);

    const bar = container.querySelector("[data-announcement-bar]");
    const track = container.querySelector("[data-ticker-track]") as HTMLElement | null;
    expect(bar).not.toBeNull();
    expect(track).not.toBeNull();

    for (const item of DEFAULT_ANNOUNCEMENTS) {
      expect(screen.getAllByText(item.text).length).toBeGreaterThan(0);
    }

    // Check clickable links assigned on defaults
    const propertyLinks = screen.getAllByRole("link", {
      name: /EXPLORE OUR LATEST PROPERTY OPPORTUNITIES IN ISTANBUL/i,
    });
    expect(propertyLinks[0]).toHaveAttribute("href", "/properties");

    // Pauses on desktop mouse hover
    expect(track?.getAttribute("data-paused")).toBe("false");
    fireEvent.mouseEnter(bar!);
    expect(track?.getAttribute("data-paused")).toBe("true");
    fireEvent.mouseLeave(bar!);
    expect(track?.getAttribute("data-paused")).toBe("false");
  });

  it("hides ticker when announcementActive is false and respects disabled individual items", () => {
    const disabled = render(
      <AnnouncementTicker settings={{ ...DEFAULT_SITE_SETTINGS, announcementActive: false }} />,
    );
    expect(disabled.container.querySelector("[data-announcement-bar]")).toBeNull();
    disabled.unmount();

    const customItems = [
      { id: "a1", text: "Visible announcement", href: "/properties", enabled: true, order: 1 },
      { id: "a2", text: "Hidden announcement", enabled: false, order: 2 },
    ];
    render(
      <AnnouncementTicker
        settings={{
          ...DEFAULT_SITE_SETTINGS,
          announcementActive: true,
          announcementText: serializeAnnouncementsToText(customItems),
          websiteDesign: {
            ...DEFAULT_SITE_SETTINGS.websiteDesign,
            announcements: JSON.stringify(customItems),
          },
        }}
      />,
    );

    expect(screen.getAllByText("Visible announcement").length).toBeGreaterThan(0);
    expect(screen.queryByText("Hidden announcement")).toBeNull();
  });

  it("renders static accessible announcements without track animation when prefers-reduced-motion is enabled", () => {
    mockReducedMotion(true);
    const { container } = render(<AnnouncementTicker settings={DEFAULT_SITE_SETTINGS} />);

    expect(container.querySelector("[data-announcement-bar]")).not.toBeNull();
    expect(container.querySelector("[data-ticker-track]")).toBeNull();
    expect(
      screen.getByText(
        "NEW RESIDENCE PERMIT OPTIONS — $150,000 FOR 3 YEARS | $200,000 FOR 5 YEARS",
      ),
    ).toBeInTheDocument();
  });

  it("round-trips structured announcements cleanly through database settings mappers", () => {
    const encoded = encodeSettings(DEFAULT_SITE_SETTINGS);
    const decoded = decodeSettings(encoded);
    expect(decoded).toEqual(DEFAULT_SITE_SETTINGS);
    expect(resolveAnnouncementsList(decoded)).toHaveLength(4);
  });
});
