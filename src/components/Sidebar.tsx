import { useState } from "react";
import { motion } from "../motion/react";
import { SPRING_PILL } from "../motion/presets";
import {
  useLibraryStore,
  type LibraryTab,
  type NavSection,
} from "../store/useLibraryStore";
import { Icon, type IconName } from "./Icon";

export interface NavItem {
  id: string;
  label: string;
  icon: IconName;
  nav: NavSection;
  tab?: LibraryTab;
}

export const SIDEBAR_NAV_ITEMS: NavItem[] = [
  { id: "home", label: "Home", icon: "home", nav: "home" },
  { id: "songs", label: "Tracks", icon: "library", nav: "library", tab: "songs" },
  { id: "albums", label: "Albums", icon: "album", nav: "library", tab: "albums" },
  { id: "artists", label: "Artists", icon: "artist", nav: "library", tab: "artists" },
  { id: "playlists", label: "Playlists", icon: "playlist", nav: "library", tab: "playlists" },
  { id: "liked", label: "Liked songs", icon: "liked", nav: "liked" },
  { id: "folders", label: "Folders", icon: "folder", nav: "library", tab: "folders" },
];

const SIDEBAR_COLLAPSED_KEY = "umi_sidebar_collapsed";

function getInitialCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "true";
  } catch {
    return false;
  }
}

export function Sidebar() {
  const activeNav = useLibraryStore((s) => s.activeNav);
  const libraryTab = useLibraryStore((s) => s.libraryTab);
  const scanProgress = useLibraryStore((s) => s.scanProgress);
  const navigateTopLevel = useLibraryStore((s) => s.navigateTopLevel);

  const [collapsed, setCollapsed] = useState<boolean>(getInitialCollapsed);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleSelect = (item: NavItem) => {
    navigateTopLevel(item.nav, item.tab);
  };

  const isActiveItem = (item: NavItem) => {
    if (item.nav === "home") return activeNav === "home";
    if (item.nav === "liked") return activeNav === "liked";
    return activeNav === "library" && libraryTab === item.tab;
  };

  return (
    <aside
      className={`shrink-0 hidden md:flex flex-col h-full pb-28 overflow-y-auto overflow-x-hidden select-none transition-[width,padding] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        collapsed ? "w-[76px] px-2.5 pt-4" : "w-[196px] px-4 pt-4"
      }`}
      style={{ backgroundColor: "var(--surface-0)" }}
    >
      <div className="flex flex-col gap-2 flex-1">
        <div
          className={`flex items-center overflow-hidden transition-[padding] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            collapsed ? "justify-center px-0 py-1.5" : "justify-between px-3 py-1.5"
          }`}
        >
          <span
            className={`text-[11px] leading-[16px] font-medium uppercase tracking-[0.5px] whitespace-nowrap overflow-hidden transition-[max-width,opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              collapsed
                ? "max-w-0 opacity-0 -translate-x-2 pointer-events-none"
                : "max-w-[110px] opacity-100 translate-x-0"
            }`}
            style={{ color: "var(--text-primary)" }}
          >
            YOUR MUSIC
          </span>
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="m3-icon-btn w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
            style={{ color: "var(--text-secondary)" }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                collapsed ? "rotate-180" : ""
              }`}
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
        </div>

        <nav className="flex flex-col gap-2">
          {SIDEBAR_NAV_ITEMS.map((item) => {
            const active = isActiveItem(item);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item)}
                data-active={active ? "true" : "false"}
                title={collapsed ? item.label : undefined}
                aria-label={item.label}
                className={`m3-nav-item group relative overflow-hidden w-full flex items-center rounded-[18px] text-[14px] leading-[20px] font-medium cursor-pointer p-[14px] transition-[gap,padding] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  collapsed ? "justify-center gap-0" : "justify-start gap-3"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={SPRING_PILL}
                    className="absolute inset-0 rounded-[18px]"
                    style={{ backgroundColor: "var(--accent-container)" }}
                  />
                )}
                <Icon
                  name={item.icon}
                  size={24}
                  className="relative z-10 shrink-0 transition-transform duration-200 group-hover:scale-[1.08]"
                  style={{ color: "var(--accent)" }}
                />
                <span
                  className={`relative z-10 whitespace-nowrap overflow-hidden transition-[max-width,opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    collapsed
                      ? "max-w-0 opacity-0 -translate-x-2 pointer-events-none"
                      : "max-w-[120px] opacity-100 translate-x-0 group-hover:translate-x-[2px]"
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {scanProgress.scanning && !collapsed && (
          <div
            className="mt-2 p-3 rounded-[16px] text-xs"
            style={{
              backgroundColor: "var(--surface-1)",
              border: "1px solid var(--outline)",
            }}
          >
            <div className="font-medium">Reading tracks…</div>
            <div className="mt-0.5 truncate" style={{ color: "var(--text-secondary)" }}>
              {scanProgress.scanned} / {scanProgress.total || "?"}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}