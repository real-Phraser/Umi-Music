import { LogicalSize } from "@tauri-apps/api/dpi";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { useEffect, useState } from "react";
import { api, isTauriRuntime, resolveArtworkUrl } from "../api/tauri";
import { BouncingText } from "../components/BouncingText";
import { Icon } from "../components/Icon";
import { usePlayerStore } from "../store/usePlayerStore";
import { useSettingsStore } from "../store/useSettingsStore";
import { ThemeProvider } from "../theme/ThemeProvider";
import { ArtistNames } from "../utils/libraryIndex";

export function MiniPlayer() {
  const initPlayer = usePlayerStore((s) => s.init);
  const initSettings = useSettingsStore((s) => s.init);

  const track = usePlayerStore((s) => s.playback.currentTrack);
  const isPlaying = usePlayerStore((s) => s.playback.status === "playing");
  const hasQueue = usePlayerStore((s) => s.queue.items.length > 0);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);

  const isLinux =
    typeof navigator !== "undefined" &&
    navigator.userAgent.toLowerCase().includes("linux");
  const [appeared, setAppeared] = useState(isLinux);

  useEffect(() => {
    document.documentElement.classList.add("mini-player-window");
    if (!isLinux) {
      document.documentElement.style.backgroundColor = "transparent";
      document.body.style.backgroundColor = "transparent";
      const rootEl = document.getElementById("root");
      if (rootEl) rootEl.style.backgroundColor = "transparent";
      const raf = requestAnimationFrame(() => setAppeared(true));
      if (isTauriRuntime()) {
        void getCurrentWebviewWindow()
          .setSize(new LogicalSize(448, 80))
          .catch(() => {});
      }
      return () => {
        cancelAnimationFrame(raf);
        document.documentElement.classList.remove("mini-player-window");
      };
    }
    if (isTauriRuntime()) {
      void getCurrentWebviewWindow()
        .setSize(new LogicalSize(448, 68))
        .catch(() => {});
    }
    return () => {
      document.documentElement.classList.remove("mini-player-window");
    };
  }, [isLinux]);

  useEffect(() => {
    void initSettings();
    let cleanup: (() => void) | undefined;
    let cleanupMini: (() => void) | undefined;
    void initPlayer().then((fn) => {
      cleanup = fn;
    });
    void api.onMiniPlayerState((open) => {
      if (open) {
        void initSettings();
        if (!isLinux) {
          setAppeared(false);
          requestAnimationFrame(() => setAppeared(true));
        }
      }
    }).then((fn) => {
      cleanupMini = fn;
    });
    return () => {
      cleanup?.();
      cleanupMini?.();
    };
  }, [initPlayer, initSettings, isLinux]);

  const hasPrev = hasQueue;
  const hasNext = hasQueue;
  const coverUrl = resolveArtworkUrl(track?.artworkPath);
  const artistText = track ? ArtistNames.format(track.artist, track.artist) : "";

  return (
    <ThemeProvider>
      <div
        data-slot="mini-player-shell"
        className={`h-screen w-screen overflow-hidden flex items-center justify-center select-none ${
          isLinux ? "p-0" : "p-[6px] bg-transparent"
        }`}
        style={{
          backgroundColor: isLinux ? "var(--surface-2)" : "transparent",
          opacity: appeared ? 1 : 0,
          transform:
            isLinux || appeared ? "translateY(0) scale(1)" : "translateY(10px) scale(0.96)",
          transition: isLinux
            ? undefined
            : "opacity 200ms cubic-bezier(0.22, 1, 0.36, 1), transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <div
          data-tauri-drag-region
          onMouseDown={(e) => {
            if (e.button !== 0 || !isTauriRuntime()) return;
            const target = e.target as HTMLElement | null;
            if (target?.closest("button")) return;
            void getCurrentWebviewWindow().startDragging().catch(() => {});
          }}
          className={`w-full h-full px-3 flex items-center gap-[10px] overflow-hidden adaptive-transition cursor-grab active:cursor-grabbing ${
            isLinux ? "rounded-none" : "rounded-full"
          }`}
          style={{
            backgroundColor: isLinux ? "var(--surface-2)" : "var(--player-bar-bg)",
            backdropFilter: isLinux ? undefined : "blur(18px)",
            WebkitBackdropFilter: isLinux ? undefined : "blur(18px)",
            border: isLinux
              ? "1px solid var(--outline)"
              : "1px solid color-mix(in srgb, var(--outline) 50%, transparent)",
            color: "var(--bar-content)",
          }}
        >
          <div
            data-tauri-drag-region
            className="flex-1 min-w-0 flex items-center gap-[10px]"
            title="Drag mini player"
          >
            <div
              data-tauri-drag-region
              className="w-11 h-11 shrink-0 rounded-[11px] overflow-hidden flex items-center justify-center pointer-events-none"
              style={{
                backgroundColor: track
                  ? "rgba(var(--accent-rgb), 0.18)"
                  : "var(--surface-3)",
              }}
            >
              {coverUrl ? (
                <img
                  src={coverUrl}
                  alt={track?.title ?? "Mini Player"}
                  className="w-full h-full object-cover"
                  draggable={false}
                />
              ) : (
                <Icon
                  name="music"
                  size={24}
                  style={{
                    color: track ? "var(--accent)" : "var(--text-secondary)",
                  }}
                />
              )}
            </div>

            <div
              data-tauri-drag-region
              className="min-w-0 flex-1 flex flex-col gap-0.5 pointer-events-none"
            >
              <BouncingText
                text={track?.title ?? "Nothing playing"}
                className="text-sm leading-5 font-semibold"
              />
              {artistText && (
                <BouncingText
                  text={artistText}
                  className="text-[11px] leading-4 font-normal"
                  style={{ color: "var(--text-secondary)" }}
                />
              )}
            </div>
          </div>

          <div className="flex items-center gap-[2px] shrink-0">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={() => void prevTrack()}
              className="m3-icon-btn w-9 h-9 rounded-full flex items-center justify-center disabled:opacity-38 cursor-pointer"
              title="Previous track"
              aria-label="Previous track"
            >
              <Icon name="previous" size={22} className="relative z-10" />
            </button>

            <button
              type="button"
              disabled={!track}
              onClick={() => void togglePlayPause()}
              className="relative overflow-hidden w-10 h-10 rounded-full flex items-center justify-center disabled:opacity-38 cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95"
              style={{
                backgroundColor: "var(--accent)",
                color: "var(--on-accent)",
              }}
              title={isPlaying ? "Pause" : "Play"}
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              <Icon name={isPlaying ? "pause" : "play"} size={24} className="relative z-10" />
            </button>

            <button
              type="button"
              disabled={!hasNext}
              onClick={() => void nextTrack()}
              className="m3-icon-btn w-9 h-9 rounded-full flex items-center justify-center disabled:opacity-38 cursor-pointer"
              title="Next track"
              aria-label="Next track"
            >
              <Icon name="next" size={22} className="relative z-10" />
            </button>

            <button
              type="button"
              onClick={() => void api.toggleMiniPlayer(false)}
              className="m3-icon-btn w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
              title="Restore player bar"
              aria-label="Restore player bar"
            >
              <Icon name="restore" size={22} className="relative z-10" />
            </button>
          </div>
        </div>
      </div>
    </ThemeProvider>
  );
}