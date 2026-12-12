"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  type FocusEvent,
  type PointerEvent,
  useCallback,
  useState,
} from "react";
import { SidebarSearchButton } from "@/component/Search";
import { CDN_GO_SVG } from "@/static/cdn";
import { NAV_ITEMS, type NavItem } from "@/static/navigation";

interface Tooltip {
  label: string;
  top: number;
  left: number;
}

const ITEM_BASE =
  "group relative flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-150";
const ITEM_ACTIVE =
  "bg-[#1e1a16] text-[#d9a55b] border border-[#2f2923]/90 shadow-xs";
const ITEM_IDLE =
  "text-[#8e8374] hover:text-[#f3ebdd] hover:bg-[#1a1613] border border-transparent";

/**
 * Always-visible navigation dock on the left edge (desktop only; the wrapper
 * renders nothing on mobile).
 *
 * The icon list scrolls on short screens, and a scroll container clips CSS
 * ::after tooltips. So the label is drawn once, outside the dock, in a
 * fixed-position element placed next to whichever item is hovered or focused.
 */
export function Sidebar() {
  const pathname = usePathname();
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);

  const isItemActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href.startsWith("/#")) return false;
    if (href.startsWith("http")) return false;
    return pathname.startsWith(href);
  };

  const primaryItems = NAV_ITEMS.filter((item) => !item.secondary);
  const secondaryItems = NAV_ITEMS.filter((item) => item.secondary);

  const showTooltipFor = useCallback((target: EventTarget | null) => {
    const el =
      target instanceof Element
        ? target.closest<HTMLElement>("[data-tooltip]")
        : null;
    if (!el) {
      setTooltip(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    setTooltip({
      label: el.dataset.tooltip ?? "",
      top: rect.top + rect.height / 2,
      left: rect.right + 12,
    });
  }, []);

  const handlePointerOver = (e: PointerEvent<HTMLElement>) =>
    showTooltipFor(e.target);
  const handleFocus = (e: FocusEvent<HTMLElement>) => showTooltipFor(e.target);
  const hideTooltip = () => setTooltip(null);

  const renderItem = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = isItemActive(item.href);
    const isExternal = item.href.startsWith("http");
    return (
      <Link
        key={item.name}
        href={item.href}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
        className={`${ITEM_BASE} ${isActive ? ITEM_ACTIVE : ITEM_IDLE}`}
        data-tooltip={item.name}
        aria-label={item.name}
        aria-current={isActive ? "page" : undefined}
      >
        <Icon
          className="w-[18px] h-[18px] shrink-0 transition-colors"
          aria-hidden="true"
        />
      </Link>
    );
  };

  return (
    <>
      {/* Reserves the dock's width so page content never sits under it */}
      <div className="w-[76px] shrink-0" aria-hidden="true" />

      <nav
        aria-label="Main navigation"
        onPointerOver={handlePointerOver}
        onPointerLeave={hideTooltip}
        onFocus={handleFocus}
        onBlur={hideTooltip}
        className="dock fixed left-3 top-1/2 -translate-y-1/2 z-50 w-[58px] max-h-[calc(100vh-2.5rem)] bg-[#120f0d]/94 backdrop-blur-2xl border border-[#2f2923] rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.92),0_0_32px_rgba(217,165,91,0.08)] flex flex-col items-center py-2 px-1.5 select-none"
      >
        <div className="flex items-center justify-center shrink-0 mb-1">
          <Link
            href="/"
            className="group relative flex items-center justify-center p-1 rounded-lg transition-transform hover:scale-105"
            data-tooltip="Shardendu Sankritya Mishra"
            aria-label="Shardendu Sankritya Mishra Home"
          >
            <Image
              src={CDN_GO_SVG}
              alt="Golang Logo"
              width={32}
              height={32}
              unoptimized
              className="h-7 w-7 object-contain"
            />
          </Link>
        </div>

        <div className="w-6 border-t border-[#2f2923]/60 shrink-0 my-1" />

        <div
          className="flex-1 w-full flex flex-col items-center space-y-1 overflow-y-auto sidebar-scroll py-0.5"
          onScroll={hideTooltip}
        >
          <SidebarSearchButton />
          {primaryItems.map(renderItem)}
          <div className="w-6 border-t border-[#2f2923]/60 shrink-0 my-1.5" />
          {secondaryItems.map(renderItem)}
        </div>
      </nav>

      {tooltip && (
        <div
          role="tooltip"
          className="fixed z-[100] -translate-y-1/2 whitespace-nowrap rounded-md border border-[#2f2923] bg-[#181411] px-2.5 py-1.5 font-mono text-[11px] font-medium tracking-[0.02em] text-[#f3ebdd] shadow-[0_4px_16px_rgba(0,0,0,0.6)] pointer-events-none"
          style={{ top: tooltip.top, left: tooltip.left }}
        >
          {tooltip.label}
        </div>
      )}
    </>
  );
}
