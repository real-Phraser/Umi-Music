import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useRef, useState } from "react";
import { isTauriRuntime } from "../api/tauri";

export function WindowControls() {
  const [open, setOpen] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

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
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  if (!isTauriRuntime()) {
    return null;
  }

  const win = getCurrentWindow();

  const cancelClose = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleMouseEnter = () => {
    cancelClose();
    setOpen(true);
  };

  const handleMouseLeave = () => {
    cancelClose();
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
    }, 160);
  };

  return (
    <div
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleMouseEnter}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          cancelClose();
          setOpen(false);
        }
      }}
      className="h-10 rounded-full inline-flex items-center p-1 transition-[background-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
      style={{
        backgroundColor: open ? "var(--surface-2)" : "var(--accent-container)",
        boxShadow: open ? "inset 0 0 0 1px var(--outline-strong)" : "none",
        color: open ? "var(--text-primary)" : "var(--on-accent-container)",
      }}
    >
      {/* Smooth jitter-free grid-cols expand (left to right: Minimize | Maximize | Close) */}
      <div
        className="grid transition-[grid-template-columns,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          gridTemplateColumns: open ? "1fr" : "0fr",
          opacity: open ? 1 : 0,
        }}
      >
        <div className={`overflow-hidden min-w-0 flex items-center transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${open ? "gap-0.5 pr-1" : "gap-0 pr-0"}`}>
          <button
            type="button"
            tabIndex={open ? 0 : -1}
            onClick={() => void win.minimize()}
            aria-label="Minimize window"
            title="Minimize"
            className="w-8 h-8 rounded-full grid place-items-center leading-none cursor-pointer transition-colors duration-150 hover:bg-[var(--surface-variant)] shrink-0"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="block">
              <path d="M3 8h10" />
            </svg>
          </button>

          <button
            type="button"
            tabIndex={open ? 0 : -1}
            onClick={() => void win.toggleMaximize()}
            aria-label={maximized ? "Restore window" : "Maximize window"}
            title={maximized ? "Restore" : "Maximize"}
            className="w-8 h-8 rounded-full grid place-items-center leading-none cursor-pointer transition-colors duration-150 hover:bg-[var(--surface-variant)] shrink-0"
          >
            {maximized ? (
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" className="block">
                <rect x="2.5" y="5.5" width="8" height="8" rx="1.5" />
                <path d="M5.5 5.5V4a1.5 1.5 0 0 1 1.5-1.5h5A1.5 1.5 0 0 1 13.5 4v5a1.5 1.5 0 0 1-1.5 1.5h-1.5" />
              </svg>
            ) : (
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" className="block">
                <rect x="3" y="3" width="10" height="10" rx="1.8" />
              </svg>
            )}
          </button>

          <button
            type="button"
            tabIndex={open ? 0 : -1}
            onClick={() => void win.close()}
            aria-label="Close window"
            title="Close"
            className="w-8 h-8 rounded-full grid place-items-center leading-none cursor-pointer transition-colors duration-150 hover:bg-red-500/85 hover:text-white shrink-0"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="block">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>
      </div>

      {/* Rightmost anchor button (never moves horizontally -> zero jitter!) */}
      <button
        type="button"
        onClick={() => {
          cancelClose();
          setOpen((v) => !v);
        }}
        aria-label={open ? "Collapse window controls" : "Window controls"}
        title={open ? "Collapse" : "Window controls"}
        className="relative w-8 h-8 rounded-full grid place-items-center leading-none cursor-pointer transition-colors duration-150 hover:bg-[var(--surface-variant)] shrink-0"
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          className={`absolute transition-[opacity,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            open ? "opacity-0 scale-75" : "opacity-100 scale-100"
          }`}
        >
          <rect x="3.5" y="2.5" width="13" height="12.2" rx="1.8" strokeWidth="1.7" />
          <path d="M4.2 3.2L15.8 14M15.8 3.2L4.2 14" strokeWidth="1.45" strokeLinecap="round" />
          <rect x="4.6" y="16.4" width="10.8" height="1.8" rx="0.2" fill="currentColor" stroke="none" />
        </svg>

        <svg
          width="15"
          height="15"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`absolute transition-[opacity,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            open ? "opacity-100 scale-100" : "opacity-0 scale-75"
          }`}
        >
          <path d="M6 3.5L10.5 8L6 12.5" />
        </svg>
      </button>
    </div>
  );
}