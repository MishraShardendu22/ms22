import { MobileNav } from "./MobileNav";
import { Sidebar } from "./Sidebar";

/**
 * Picks the navigation by viewport width, not by User-Agent: the icon dock
 * from md up, a bottom bar below it. A narrow desktop window or a tablet in
 * portrait gets the bottom bar too, so every page is reachable at any width.
 */
export function SidebarWrapper() {
  return (
    <>
      <div className="hidden md:contents">
        <Sidebar />
      </div>
      <MobileNav />
    </>
  );
}
