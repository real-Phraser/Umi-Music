import { useLibraryStore } from "../../store/useLibraryStore";
import { SIDEBAR_NAV_ITEMS, type NavItem } from "../Sidebar";
import { Icon } from "../Icon";

export function M3NavigationBar() {
  const activeNav = useLibraryStore((s) => s.activeNav);
  const libraryTab = useLibraryStore((s) => s.libraryTab);
  const navigateTopLevel = useLibraryStore((s) => s.navigateTopLevel);

  const isActiveItem = (item: NavItem) => {
    if (item.nav === "home") return activeNav === "home";
    if (item.nav === "liked") return activeNav === "liked";
    return activeNav === "library" && libraryTab === item.tab;
  };

  return (
    <nav
      data-slot="navigation-bar"
      data-layout="horizontal"
      aria-label="Main navigation"
      className="shrink-0 w-full flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2.5 select-none"
    >
      {SIDEBAR_NAV_ITEMS.map((item) => {
        const active = isActiveItem(item);
        return (
          <button
            key={item.id}
            type="button"
            data-slot="navigation-bar-item"
            data-active={active ? "true" : undefined}
            aria-current={active ? "page" : undefined}
            onClick={() => navigateTopLevel(item.nav, item.tab)}
            className="group relative isolate h-10 shrink-0 inline-flex items-center gap-1.5 px-4 rounded-full cursor-pointer outline-none select-none transition-colors duration-150"
            style={{
              color: active ? "var(--on-accent-container)" : "var(--text-secondary)",
            }}
          >
            {/* Expanding M3 Expressive center-out active pill */}
            <span
              aria-hidden="true"
              className={`absolute inset-0 -z-10 rounded-full transition-[transform,opacity] duration-250 ease-[cubic-bezier(0.38,1.21,0.22,1)] ${
                active ? "scale-x-100 opacity-100" : "scale-x-[0.32] opacity-0"
              }`}
              style={{ backgroundColor: "var(--accent-container)" }}
            />
            {/* Hover state layer */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 rounded-full opacity-0 transition-opacity duration-150 group-hover:opacity-100"
              style={{
                backgroundColor: active
                  ? "color-mix(in srgb, var(--on-accent-container) 6%, transparent)"
                  : "color-mix(in srgb, var(--text-primary) 8%, transparent)",
              }}
            />
            <Icon
              name={item.icon}
              size={20}
              className="shrink-0 transition-transform duration-200 group-hover:scale-105"
              style={{ color: active ? "var(--accent)" : "currentColor" }}
            />
            <span
              className={`text-[13px] leading-[18px] whitespace-nowrap ${
                active ? "font-semibold" : "font-medium"
              }`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}