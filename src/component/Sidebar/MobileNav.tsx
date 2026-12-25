"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { NAV_ITEMS, type NavItem } from "@/static/navigation";

/** Shown in the bar itself; everything else lives in the "More" sheet. */
const BAR_ITEMS = ["Home", "Projects", "Experience", "My Socials"];

function isItemActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href.startsWith("/#") || href.startsWith("http")) return false;
  return pathname.startsWith(href);
}

function shortLabel(item: NavItem) {
  return item.name === "My Socials" ? "Links" : item.name;
}

/**
 * Bottom navigation for viewports below md, where the icon dock is hidden.
 * Four common pages sit in the bar; "More" opens a sheet with every page.
 * The sheet closes on Escape, on a backdrop tap and after navigation, and
 * gives focus back to the button that opened it.
 */
export function MobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const sheetId = useId();
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  const barItems = BAR_ITEMS.map((name) =>
    NAV_ITEMS.find((item) => item.name === name),
  ).filter((item): item is NavItem => Boolean(item));

  // Close after a route change.
  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname is the trigger
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    firstLinkRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        moreButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  const linkProps = (item: NavItem) => {
    const external = item.href.startsWith("http");
    const active = isItemActive(pathname, item.href);
    return {
      href: item.href,
      target: external ? "_blank" : undefined,
      rel: external ? "noopener noreferrer" : undefined,
      "aria-current": active ? ("page" as const) : undefined,
      active,
    };
  };

  return (
    <div className="md:hidden">
      {open && (
        <div className="fixed inset-0 z-[60]">
          <button
            type="button"
            aria-label="Close menu"
            tabIndex={-1}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <nav
            id={sheetId}
            aria-label="All pages"
            className="absolute inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] max-h-[calc(100dvh-5.5rem-env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain rounded-2xl border border-[#2f2923] bg-[#120f0d]/97 p-3 shadow-[0_20px_60px_rgba(0,0,0,0.9)]"
          >
            <ul className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.map((item, index) => {
                const { active, ...props } = linkProps(item);
                const Icon = item.icon;
                return (
                  <li key={item.name}>
                    <Link
                      {...props}
                      ref={index === 0 ? firstLinkRef : undefined}
                      onClick={() => setOpen(false)}
                      className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm transition-colors ${
                        active
                          ? "border-[#2f2923] bg-[#1e1a16] text-[#d9a55b]"
                          : "border-transparent text-[#b9ae9d] hover:bg-[#1a1613] hover:text-[#f3ebdd]"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      )}

      <nav
        aria-label="Main navigation"
        className="fixed inset-x-0 bottom-0 z-[70] border-t border-[#2f2923] bg-[#120f0d]/96 pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="grid h-16 grid-cols-5">
          {barItems.map((item) => {
            const { active, ...props } = linkProps(item);
            const Icon = item.icon;
            return (
              <li key={item.name}>
                <Link
                  {...props}
                  className={`flex h-full flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                    active
                      ? "text-[#d9a55b]"
                      : "text-[#8e8374] hover:text-[#f3ebdd]"
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{shortLabel(item)}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button
              ref={moreButtonRef}
              type="button"
              aria-expanded={open}
              aria-controls={sheetId}
              onClick={() => setOpen((value) => !value)}
              className={`flex h-full w-full flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors cursor-pointer ${
                open ? "text-[#d9a55b]" : "text-[#8e8374] hover:text-[#f3ebdd]"
              }`}
            >
              {open ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
              <span>{open ? "Close" : "More"}</span>
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
