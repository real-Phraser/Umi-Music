import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useState } from "react";
import { isTauriRuntime } from "../api/tauri";

export function WindowControls() {
  const [open, setOpen] = useState(false);
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    const win = getCurrentWindow();
    let cancelled = false;
    let unlisten: (() => void) | undefined;

    void win.isMaximized().then((m) => {
      if (!cancelled) setMaximized(m);
    });
    void win
      .onResized(() => {
        void win.isMaximized().then((m) => {
          if (!cancelled) setMaximized(m);
        });
      })
      .then((fn) => {
        if (cancelled) fn();
        else unlisten = fn;
      });

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, []);

  if (!isTauriRuntime()) {
    return null;
  }

  const win = getCurrentWindow();

  return (
    <div
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
      className="h-10 rounded-full flex items-center overflow-hidden transition-[background-color,border-color,padding,box-shadow] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)]"
      style={{
        backgroundColor: open ? "var(--surface-2)" : "var(--accent-container)",
        border: open
          ? "1px solid var(--outline-strong)"
          : "1px solid transparent",
        color: open ? "var(--text-primary)" : "var(--on-accent-container)",
        paddingLeft: open ? 4 : 0,
        paddingRight: open ? 4 : 0,
      }}
    >
      {/* Smoothly expanding window action buttons */}
      <div
        className={`flex items-center overflow-hidden transition-[max-width,opacity,transform] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          open
            ? "max-w-[120px] opacity-100 translate-x-0 gap-1"
            : "max-w-0 opacity-0 translate-x-1.5 pointer-events-none"
        }`}
      >
        <button
          type="button"
          onClick={() => void win.minimize()}
          aria-label="Minimize window"
          title="Minimize"
          className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors duration-200 hover:bg-[var(--surface-variant)] shrink-0"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M3 8h10" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => void win.toggleMaximize()}
          aria-label={maximized ? "Restore window" : "Maximize window"}
          title={maximized ? "Restore" : "Maximize"}
          className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors duration-200 hover:bg-[var(--surface-variant)] shrink-0"
        >
          {maximized ? (
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
              <rect x="3" y="5" width="8" height="8" rx="1.5" />
              <path d="M5.5 5V3.5A1.5 1.5 0 0 1 7 2h5.5A1.5 1.5 0 0 1 14 3.5V9a1.5 1.5 0 0 1-1.5 1.5H11" />
            </svg>
          ) : (
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
              <rect x="3" y="3" width="10" height="10" rx="1.8" />
            </svg>
          )}
        </button>

        <button
          type="button"
          onClick={() => void win.close()}
          aria-label="Close window"
          title="Close"
          className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors duration-200 hover:bg-red-500/85 hover:text-white shrink-0"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      </div>

      {/* Collapsed custom icon: rounded square with X inside + flat bar underneath */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Window controls"
        title="Window controls"
        className={`h-10 flex items-center justify-center cursor-pointer shrink-0 transition-[width,opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          open
            ? "w-0 opacity-0 scale-90 overflow-hidden pointer-events-none"
            : "w-10 opacity-100 scale-100"
        }`}
      >
        <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor">
          <rect x="3.5" y="2.5" width="13" height="12.2" rx="1.8" strokeWidth="1.7" />
          <path d="M4.2 3.2L15.8 14M15.8 3.2L4.2 14" strokeWidth="1.45" strokeLinecap="round" />
          <rect x="4.6" y="16.4" width="10.8" height="1.8" rx="0.2" fill="currentColor" stroke="none" />
        </svg>
      </button>
    </div>
  );
}