import { LogicalSize } from "@tauri-apps/api/dpi";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { useEffect, useState, type CSSProperties } from "react";
import { api, isTauriRuntime, resolveArtworkUrl } from "../api/tauri";
import { BouncingText } from "../components/BouncingText";
import { Icon } from "../components/Icon";
import {
  M3CircularWavyProgress,
  M3PlayPauseButton,
} from "../components/material/M3ExpressiveProgress";
import { usePlayerStore } from "../store/usePlayerStore";
import { useSettingsStore } from "../store/useSettingsStore";
import { ThemeProvider } from "../theme/ThemeProvider";
import { useUiStyle } from "../theme/uiStyle";
import { ArtistNames } from "../utils/libraryIndex";

export function MiniPlayer() {
  const initPlayer = usePlayerStore((s) => s.init);
  const initSettings = useSettingsStore((s) => s.init);

  const track = usePlayerStore((s) => s.playback.currentTrack);
  const status = usePlayerStore((s) => s.playback.status);
  const positionMs = usePlayerStore((s) => s.playback.positionMs);
  const playbackDurationMs = usePlayerStore((s) => s.playback.durationMs);
  const isPlaying = status === "playing";
  const hasQueue = usePlayerStore((s) => s.queue.items.length > 0);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);

  const uiStyle = useUiStyle();
  const isMaterial = uiStyle === "material";
  const isNeoClassic = uiStyle === "neoclassic";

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
  const duration = playbackDurationMs || track?.durationMs || 0;
  const progress = duration > 0 ? Math.max(0, Math.min(1, positionMs / duration)) : 0;

  const pillRadiusClass = isLinux
    ? "rounded-none"
    : isNeoClassic
      ? "rounded-[12px]"
      : isMaterial
        ? "rounded-[24px]"
        : "rounded-full";

  const pillStyle: CSSProperties = isNeoClassic
    ? {
        backgroundColor: "var(--surface-1)",
        border: "1px solid var(--outline-strong)",
        boxShadow:
          "inset 0 0 0 2px var(--surface-0), inset 0 0 0 3px color-mix(in srgb, var(--accent) 45%, transparent), 0 8px 20px rgba(0, 0, 0, 0.32)",
        color: "var(--text-primary)",
      }
    : isMaterial
      ? {
          backgroundColor: "var(--surface-1)",
          border: "1px solid color-mix(in srgb, var(--outline) 65%, transparent)",
          boxShadow: "0 8px 22px rgba(0, 0, 0, 0.24)",
          color: "var(--text-primary)",
        }
      : {
          backgroundColor: isLinux ? "var(--surface-2)" : "var(--player-bar-bg)",
          backdropFilter: isLinux ? undefined : "blur(18px)",
          WebkitBackdropFilter: isLinux ? undefined : "blur(18px)",
          border: "1px solid color-mix(in srgb, var(--outline) 50%, transparent)",
          boxShadow: "0 8px 22px rgba(0, 0, 0, 0.26)",
          color: "var(--bar-content)",
        };

  return (
    <ThemeProvider>
      <div
        data-slot="mini-player-shell"
        data-style={uiStyle}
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
          className={`w-full h-full px-3 flex items-center gap-[10px] overflow-hidden adaptive-transition cursor-grab active:cursor-grabbing ${pillRadiusClass}`}
          style={pillStyle}
        >
          {/* Draggable Track Info */}
          <div
            data-tauri-drag-region
            className="flex-1 min-w-0 flex items-center gap-[10px]"
            title="Drag mini player"
          >
            {isMaterial ? (
              <div data-tauri-drag-region className="shrink-0 pointer-events-none">
                <M3CircularWavyProgress
                  value={progress}
                  size={48}
                  thickness={3}
                  amplitude={1.4}
                  wavelength={14}
                  playing={isPlaying}
                >
                  <div
                    className="w-9 h-9 rounded-full overflow-hidden flex items-center justify-center"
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
                        size={18}
                        style={{
                          color: track ? "var(--accent)" : "var(--text-secondary)",
                        }}
                      />
                    )}
                  </div>
                </M3CircularWavyProgress>
              </div>
            ) : (
              <div
                data-tauri-drag-region
                className={`w-11 h-11 shrink-0 overflow-hidden flex items-center justify-center pointer-events-none ${
                  isNeoClassic ? "rounded-[6px]" : "rounded-[11px]"
                }`}
                style={{
                  backgroundColor: track
                    ? "rgba(var(--accent-rgb), 0.18)"
                    : "var(--surface-3)",
                  border: isNeoClassic ? "1px solid var(--outline-strong)" : undefined,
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
            )}

            <div
              data-tauri-drag-region
              className="min-w-0 flex-1 flex flex-col gap-0.5 pointer-events-none"
            >
              <BouncingText
                text={track?.title ?? "Nothing playing"}
                className={`text-sm leading-5 font-semibold ${
                  isNeoClassic ? "neo-serif-title" : ""
                }`}
              />
              {artistText && (
                <BouncingText
                  text={artistText}
                  className={`text-[11px] leading-4 font-normal ${
                    isNeoClassic ? "neo-serif-italic" : ""
                  }`}
                  style={{ color: "var(--text-secondary)" }}
                />
              )}
            </div>
          </div>

          {/* Transport + Restore */}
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

            {isMaterial ? (
              <M3PlayPauseButton
                isPlaying={isPlaying}
                disabled={!track}
                onClick={() => void togglePlayPause()}
                size={40}
                iconSize={22}
              />
            ) : (
              <button
                type="button"
                disabled={!track}
                onClick={() => void togglePlayPause()}
                className={`relative overflow-hidden w-10 h-10 flex items-center justify-center disabled:opacity-38 cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95 ${
                  isNeoClassic ? "rounded-[8px]" : "rounded-full"
                }`}
                style={{
                  backgroundColor: "var(--accent)",
                  color: "var(--on-accent)",
                }}
                title={isPlaying ? "Pause" : "Play"}
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                <Icon name={isPlaying ? "pause" : "play"} size={24} className="relative z-10" />
              </button>
            )}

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