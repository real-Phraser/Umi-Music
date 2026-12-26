import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/tauri";
import { SPRING_ICON } from "../motion/presets";
import { motion } from "../motion/react";
import { useLibraryStore } from "../store/useLibraryStore";
import { usePlayerStore } from "../store/usePlayerStore";
import { useSettingsStore } from "../store/useSettingsStore";
import { formatDuration } from "../utils/format";
import { ArtistNames, LibraryIndex } from "../utils/libraryIndex";
import { Artwork } from "./Artwork";
import { BouncingText } from "./BouncingText";
import { Icon } from "./Icon";

function CompactProgress({
  value,
  enabled,
  label,
  className = "",
  formatTooltip,
  onPreview,
  onCommit,
}: {
  value: number;
  enabled: boolean;
  label: string;
  className?: string;
  formatTooltip?: (fraction: number) => string;
  onPreview?: (fraction: number | null) => void;
  onCommit: (fraction: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [hoverFraction, setHoverFraction] = useState<number | null>(null);
  const [localFraction, setLocalFraction] = useState(0);

  const computeFraction = useCallback((clientX: number) => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const pad = 8;
    const usable = Math.max(1, rect.width - pad * 2);
    return Math.max(0, Math.min(1, (clientX - rect.left - pad) / usable));
  }, []);

  const fraction = Math.max(0, Math.min(1, dragging ? localFraction : value));
  const pct = fraction * 100;
  const expanded = enabled && (dragging || hovered);
  const trackHeight = expanded ? 8 : 3;
  const tooltipFraction = dragging ? fraction : hoverFraction;
  const tooltipText =
    formatTooltip && expanded && tooltipFraction !== null
      ? formatTooltip(tooltipFraction)
      : null;

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={enabled ? 0 : -1}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(fraction * 100)}
      onPointerEnter={(e) => {
        if (!enabled) return;
        setHovered(true);
        setHoverFraction(computeFraction(e.clientX));
      }}
      onPointerLeave={() => {
        if (dragging) return;
        setHovered(false);
        setHoverFraction(null);
      }}
      onPointerDown={(e) => {
        if (!enabled) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        const f = computeFraction(e.clientX);
        setDragging(true);
        setHovered(true);
        setLocalFraction(f);
        setHoverFraction(f);
        onPreview?.(f);
      }}
      onPointerMove={(e) => {
        if (!enabled) return;
        const f = computeFraction(e.clientX);
        setHovered(true);
        setHoverFraction(f);
        if (!dragging) return;
        setLocalFraction(f);
        onPreview?.(f);
      }}
      onPointerUp={(e) => {
        if (!dragging) return;
        const f = computeFraction(e.clientX);
        setDragging(false);
        setLocalFraction(f);
        onPreview?.(null);
        onCommit(f);
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      }}
      onPointerCancel={() => {
        setDragging(false);
        setHovered(false);
        setHoverFraction(null);
        onPreview?.(null);
      }}
      onKeyDown={(e) => {
        if (!enabled) return;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          onCommit(Math.max(0, value - 0.01));
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          onCommit(Math.min(1, value + 0.01));
        } else if (e.key === "Home") {
          e.preventDefault();
          onCommit(0);
        } else if (e.key === "End") {
          e.preventDefault();
          onCommit(1);
        }
      }}
      className={`relative h-6 px-2 flex items-center select-none outline-none touch-none ${
        enabled ? "cursor-pointer" : "opacity-35 cursor-default"
      } ${className}`}
    >
      <div
        className="relative w-full rounded-full"
        style={{
          height: trackHeight,
          backgroundColor: "color-mix(in srgb, var(--bar-secondary) 22%, transparent)",
          transition: "height 160ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <div
          className="h-full rounded-full"
          style={{
            width: `${pct}%`,
            backgroundColor: "var(--accent)",
          }}
        />
        <div
          className="absolute top-1/2 rounded-full shadow-sm pointer-events-none"
          style={{
            left: `${pct}%`,
            width: 14,
            height: 14,
            backgroundColor: "var(--accent)",
            transform: `translate(-50%, -50%) scale(${expanded ? 1 : 0})`,
            transition: "transform 160ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
        {tooltipText && tooltipFraction !== null && (
          <div
            className="absolute bottom-full mb-2.5 px-2 py-0.5 rounded-md text-[11px] font-semibold tabular-nums whitespace-nowrap pointer-events-none shadow-lg z-40"
            style={{
              left: `${(Math.min(0.94, Math.max(0.06, tooltipFraction)) * 100).toFixed(2)}%`,
              transform: "translateX(-50%)",
              backgroundColor: "var(--surface-3)",
              color: "var(--text-primary)",
              border: "1px solid var(--outline)",
            }}
          >
            {tooltipText}
          </div>
        )}
      </div>
    </div>
  );
}

function formatSleepRemaining(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function computeSmoothPositionMs(
  lastPosMs: number,
  elapsedMs: number,
  playbackRate: number,
  durationMs: number,
  isPlaying: boolean
): number {
  const base = Math.max(0, lastPosMs);
  if (!isPlaying || elapsedMs <= 0) {
    return durationMs > 0 ? Math.min(durationMs, base) : base;
  }
  const safeRate = Math.min(4, Math.max(0.25, playbackRate || 1));
  const next = base + Math.min(elapsedMs, 2000) * safeRate;
  return durationMs > 0 ? Math.min(durationMs, next) : next;
}

function PlayerBarProgress({
  duration,
  hasTrack,
}: {
  duration: number;
  hasTrack: boolean;
}) {
  const positionMs = usePlayerStore((s) => s.playback.positionMs);
  const status = usePlayerStore((s) => s.playback.status);
  const playbackRate = useSettingsStore((s) => s.playbackRate);
  const seek = usePlayerStore((s) => s.seek);
  const [seekPreview, setSeekPreview] = useState<number | null>(null);
  const [smoothMs, setSmoothMs] = useState(positionMs);

  const anchorPosRef = useRef(positionMs);
  const anchorTsRef = useRef(0);
  const rateRef = useRef(playbackRate);
  rateRef.current = playbackRate;
  const durationRef = useRef(duration);
  durationRef.current = duration;

  useEffect(() => {
    anchorPosRef.current = positionMs;
    anchorTsRef.current = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (status !== "playing") {
      setSmoothMs(positionMs);
      return;
    }
    setSmoothMs((prev) => (Math.abs(prev - positionMs) > 350 ? positionMs : prev));
  }, [positionMs, status]);

  useEffect(() => {
    if (status !== "playing" || !hasTrack) return;
    let rafId = 0;
    const tick = (now: number) => {
      const next = computeSmoothPositionMs(
        anchorPosRef.current,
        now - anchorTsRef.current,
        rateRef.current,
        durationRef.current,
        true
      );
      setSmoothMs(next);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [status, hasTrack]);

  const effectiveMs = seekPreview !== null ? Math.round(seekPreview * duration) : smoothMs;
  const progress =
    duration > 0 ? Math.max(0, Math.min(1, effectiveMs / duration)) : 0;

  return (
    <div className="w-full flex items-center gap-2">
      <span className="text-[11px] leading-[16px] tabular-nums w-[38px] text-right shrink-0">
        {formatDuration(effectiveMs)}
      </span>
      <CompactProgress
        value={progress}
        enabled={hasTrack && duration > 0}
        label="Playback position"
        className="flex-1 !h-4"
        formatTooltip={(f) => formatDuration(Math.round(f * duration))}
        onPreview={setSeekPreview}
        onCommit={(f) => {
          const target = Math.round(f * duration);
          anchorPosRef.current = target;
          anchorTsRef.current = typeof performance !== "undefined" ? performance.now() : Date.now();
          setSmoothMs(target);
          void seek(target);
        }}
      />
      <span className="text-[11px] leading-[16px] tabular-nums w-[38px] shrink-0">
        {formatDuration(duration)}
      </span>
    </div>
  );
}

export function PlayerBar() {
  const track = usePlayerStore((s) => s.playback.currentTrack);
  const status = usePlayerStore((s) => s.playback.status);
  const playbackDurationMs = usePlayerStore((s) => s.playback.durationMs);
  const volume = usePlayerStore((s) => s.playback.volume);
  const muted = usePlayerStore((s) => s.playback.muted);
  const shuffle = usePlayerStore((s) => s.playback.shuffle);
  const repeat = usePlayerStore((s) => s.playback.repeat);
  const sleepTimerRemainingMs = usePlayerStore(
    (s) => s.playback.sleepTimerRemainingMs
  );
  const queueDrawerOpen = usePlayerStore((s) => s.queueDrawerOpen);
  const fullPlayerOpen = usePlayerStore((s) => s.fullPlayerOpen);
  const miniPlayerOpen = usePlayerStore((s) => s.miniPlayerOpen);
  const playbackError = usePlayerStore((s) => s.playbackError);
  const clearPlaybackError = usePlayerStore((s) => s.clearPlaybackError);

  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const setQueueDrawerOpen = usePlayerStore((s) => s.setQueueDrawerOpen);
  const setFullPlayerOpen = usePlayerStore((s) => s.setFullPlayerOpen);
  const setFullPlayerTab = usePlayerStore((s) => s.setFullPlayerTab);

  const toggleLike = useLibraryStore((s) => s.toggleLike);
  const openDialog = useLibraryStore((s) => s.openDialog);
  const openPlaylistPicker = useLibraryStore((s) => s.openPlaylistPicker);
  const drillInto = useLibraryStore((s) => s.drillInto);
  const setSearchQuery = useLibraryStore((s) => s.setSearchQuery);

  const [volumePreview, setVolumePreview] = useState<number | null>(null);

  const isPlaying = status === "playing";
  const duration = playbackDurationMs || track?.durationMs || 0;

  const effectiveVolume = muted ? 0 : volume;
  const displayedVolumePct = Math.round(
    (volumePreview !== null ? volumePreview : effectiveVolume) * 100
  );
  const sleepActive =
    sleepTimerRemainingMs !== null && sleepTimerRemainingMs > 0;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-30 px-4 pb-2.5 pt-1 pointer-events-none"
      style={{
        opacity: miniPlayerOpen ? 0 : 1,
        transform: miniPlayerOpen ? "translateY(24px)" : "translateY(0)",
        transition:
          "opacity 160ms cubic-bezier(0.4, 0, 0.2, 1), transform 180ms cubic-bezier(0.4, 0, 0.2, 1)",
      }}
      aria-hidden={miniPlayerOpen}
    >
      {playbackError && (
        <div
          className="pointer-events-auto mx-auto max-w-[1440px] mb-2 px-4 py-1.5 rounded-2xl flex items-center justify-between gap-3 text-xs shadow-lg"
          style={{
            backgroundColor: "color-mix(in srgb, var(--danger-container) 88%, var(--surface-2) 12%)",
            backdropFilter: "blur(18px)",
            WebkitBackdropFilter: "blur(18px)",
            color: "var(--danger)",
            border: "1px solid color-mix(in srgb, var(--danger) 35%, transparent)",
          }}
        >
          <span className="truncate">{playbackError}</span>
          <button
            type="button"
            onClick={clearPlaybackError}
            className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/15 cursor-pointer shrink-0"
            aria-label="Dismiss error"
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      )}

      <footer
        className={`mx-auto max-w-[1440px] rounded-full px-5 py-1 adaptive-transition select-none ${
          miniPlayerOpen ? "pointer-events-none" : "pointer-events-auto"
        }`}
        style={{
          backgroundColor: "var(--player-bar-bg)",
          backdropFilter: "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
          border: "1px solid color-mix(in srgb, var(--outline) 45%, transparent)",
          boxShadow: "0 10px 28px rgba(0, 0, 0, 0.24)",
          color: "var(--bar-content)",
        }}
      >
        <div className="h-[64px] w-full flex items-center gap-3.5">
          {/* Left: Artwork + Title + Artist · Album */}
          <div className="flex-1 min-w-0 flex items-center gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1 text-left">
              <button
                type="button"
                onClick={() => {
                  if (!track) return;
                  setFullPlayerTab("artwork");
                  setFullPlayerOpen(true);
                }}
                disabled={!track}
                className="shrink-0 cursor-pointer disabled:cursor-default"
                aria-label="Open full player"
              >
                <Artwork
                  artworkPath={track?.artworkPath}
                  accentColor={track?.accentColor}
                  alt={track?.title ?? "No track"}
                  size="md"
                  active={Boolean(track)}
                  rounded="rounded-[14px]"
                  className="!w-12 !h-12"
                />
              </button>
              <div className="min-w-0 flex-1 flex flex-col gap-[2px]">
                <BouncingText
                  text={track?.title ?? "Pick something to play"}
                  enabled={Boolean(track)}
                  onClick={() => {
                    if (!track) return;
                    setFullPlayerTab("artwork");
                    setFullPlayerOpen(true);
                  }}
                  className="text-[14px] leading-[20px] font-semibold"
                />
                <div
                  className="text-[11px] leading-[16px] font-normal flex items-center min-w-0"
                  style={{ color: "var(--bar-secondary)" }}
                >
                  {track ? (
                    <>
                      <div className={track.album ? "min-w-0 max-w-[calc(50%-10px)]" : "min-w-0 flex-1"}>
                        <BouncingText
                          text={ArtistNames.format(track.artist, "Unknown artist")}
                          enabled={Boolean(track.artist)}
                          onClick={() => {
                            const firstArtist =
                              ArtistNames.split(track.artist)[0] ?? track.artist;
                            setSearchQuery("");
                            drillInto({
                              activeNav: "library",
                              libraryTab: "artists",
                              selectedFilter: {
                                kind: "artist",
                                value: ArtistNames.key(firstArtist || "Unknown artist"),
                              },
                            });
                          }}
                          className="text-[11px] leading-[16px] font-normal"
                        />
                      </div>
                      {track.album && (
                        <>
                          <span className="mx-1.5 opacity-62 shrink-0">—</span>
                          <div className="min-w-0 max-w-[calc(50%-10px)] opacity-62">
                            <BouncingText
                              text={track.album}
                              enabled
                              onClick={() => {
                                const matched = LibraryIndex.albums(
                                  useLibraryStore.getState().tracks
                                ).find(
                                  (a) => ArtistNames.key(a.title) === ArtistNames.key(track.album)
                                );
                                const albumId = matched ? matched.id : track.album;
                                setSearchQuery("");
                                drillInto({
                                  activeNav: "library",
                                  libraryTab: "albums",
                                  selectedAlbumId: albumId,
                                  selectedFilter: { kind: "album", value: albumId },
                                });
                              }}
                              className="text-[11px] leading-[16px] font-normal"
                            />
                          </div>
                        </>
                      )}
                    </>
                  ) : (
                    <span className="truncate">Your music, your space</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Center: Transport above Progress */}
          <div className="flex-[1.5] max-w-[560px] min-w-0 flex flex-col items-center">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => void toggleShuffle()}
                className="m3-icon-btn relative w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                style={{
                  color: shuffle ? "var(--bar-accent)" : "var(--bar-content)",
                }}
                aria-label={shuffle ? "Shuffle on" : "Shuffle off"}
                title={shuffle ? "Shuffle on" : "Shuffle off"}
              >
                <Icon name="shuffle" size={24} className="relative z-10" />
                {shuffle && (
                  <motion.span
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={SPRING_ICON}
                    className="absolute bottom-[1px] w-1 h-1 rounded-full z-10"
                    style={{ backgroundColor: "var(--accent)" }}
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => void prevTrack()}
                className="m3-icon-btn w-10 h-10 rounded-full flex items-center justify-center cursor-pointer"
                style={{ color: "var(--bar-content)" }}
                aria-label="Previous track"
                title="Previous track"
              >
                <Icon name="previous" size={24} className="relative z-10" />
              </button>

              <button
                type="button"
                disabled={!track}
                onClick={() => void togglePlayPause()}
                className="relative overflow-hidden w-12 h-12 rounded-full flex items-center justify-center shadow-md transition-transform duration-150 hover:scale-105 active:scale-95 disabled:opacity-40 cursor-pointer"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "var(--on-accent)",
                }}
                aria-label={isPlaying ? "Pause" : "Play"}
                title={isPlaying ? "Pause" : "Play"}
              >
                <motion.span
                  key={isPlaying ? "pause" : "play"}
                  initial={{ scale: 0.72, opacity: 0.5 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={SPRING_ICON}
                  className="relative z-10 inline-flex"
                >
                  <Icon name={isPlaying ? "pause" : "play"} size={24} />
                </motion.span>
              </button>

              <button
                type="button"
                onClick={() => void nextTrack()}
                className="m3-icon-btn w-10 h-10 rounded-full flex items-center justify-center cursor-pointer"
                style={{ color: "var(--bar-content)" }}
                aria-label="Next track"
                title="Next track"
              >
                <Icon name="next" size={24} className="relative z-10" />
              </button>

              <button
                type="button"
                onClick={() => void cycleRepeat()}
                className="m3-icon-btn relative w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                style={{
                  color:
                    repeat !== "off"
                      ? "var(--bar-accent)"
                      : "var(--bar-content)",
                }}
                aria-label={`Repeat ${repeat}`}
                title={`Repeat ${repeat}`}
              >
                <Icon
                  name={repeat === "one" ? "repeat_one" : "repeat"}
                  size={24}
                  className="relative z-10"
                />
                {repeat !== "off" && (
                  <motion.span
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={SPRING_ICON}
                    className="absolute bottom-[1px] w-1 h-1 rounded-full z-10"
                    style={{ backgroundColor: "var(--accent)" }}
                  />
                )}
              </button>
            </div>

            <PlayerBarProgress
              duration={duration}
              hasTrack={Boolean(track)}
              isPlaying={isPlaying}
            />
          </div>

          {/* Right: Actions + Volume */}
          <div className="flex items-center justify-end gap-[2px] shrink-0">
            <button
              type="button"
              disabled={!track}
              onClick={() => track && void toggleLike(track.id)}
              className="m3-icon-btn w-9 h-9 rounded-full flex items-center justify-center cursor-pointer disabled:opacity-40"
              style={{
                color: track?.liked ? "var(--bar-accent)" : "var(--bar-content)",
              }}
              aria-label={track?.liked ? "Unlike current track" : "Like current track"}
              title={track?.liked ? "Unlike current track" : "Like current track"}
            >
              <motion.span
                key={track?.liked ? "liked" : "unliked"}
                initial={{ scale: 0.76 }}
                animate={{ scale: 1 }}
                transition={SPRING_ICON}
                className="relative z-10 inline-flex"
              >
                <Icon name={track?.liked ? "heart" : "liked"} size={24} />
              </motion.span>
            </button>

            <button
              type="button"
              disabled={!track}
              onClick={() => track && openPlaylistPicker([track.id])}
              className="m3-icon-btn w-9 h-9 rounded-full flex items-center justify-center cursor-pointer disabled:opacity-40"
              style={{ color: "var(--bar-content)" }}
              aria-label="Add current track to playlist"
              title="Add current track to playlist"
            >
              <Icon name="playlist_add" size={24} className="relative z-10" />
            </button>

            <button
              type="button"
              onClick={() => openDialog("equalizer")}
              className="m3-icon-btn w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
              style={{ color: "var(--bar-content)" }}
              aria-label="Audio DSP & Equalizer"
              title="Audio DSP & Equalizer"
            >
              <Icon name="levels" size={24} className="relative z-10" />
            </button>

            {sleepActive ? (
              <button
                type="button"
                onClick={() => openDialog("sleepTimer")}
                className="m3-pill-btn px-1.5 py-1 rounded-[8px] flex items-center gap-1 cursor-pointer hover:opacity-90"
                style={{
                  backgroundColor: "var(--accent-container)",
                  color: "var(--on-accent-container)",
                }}
                aria-label="Sleep Timer"
                title="Sleep Timer"
              >
                <Icon name="timer" size={14} style={{ color: "var(--accent)" }} />
                <span className="min-w-[44px] text-[11px] leading-[16px] font-bold tabular-nums text-center">
                  {formatSleepRemaining(sleepTimerRemainingMs!)}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openDialog("sleepTimer")}
                className="m3-icon-btn w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                style={{ color: "var(--bar-content)" }}
                aria-label="Sleep Timer"
                title="Sleep Timer"
              >
                <Icon name="timer" size={24} className="relative z-10" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setQueueDrawerOpen(!queueDrawerOpen)}
              className="m3-icon-btn w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
              style={{
                color: queueDrawerOpen ? "var(--bar-accent)" : "var(--bar-content)",
              }}
              aria-label="Open playback queue"
              title="Open playback queue"
            >
              <Icon name="queue" size={24} className="relative z-10" />
            </button>

            <button
              type="button"
              onClick={() => void api.toggleMiniPlayer(true)}
              className="m3-icon-btn w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
              style={{ color: "var(--bar-content)" }}
              aria-label="Collapse to floating player"
              title="Collapse to floating player"
            >
              <Icon name="bubble" size={24} className="relative z-10" />
            </button>

            <button
              type="button"
              disabled={!track}
              onClick={() => {
                if (!fullPlayerOpen) {
                  setFullPlayerTab("artwork");
                }
                setFullPlayerOpen(!fullPlayerOpen);
              }}
              className="m3-icon-btn w-9 h-9 rounded-full flex items-center justify-center cursor-pointer disabled:opacity-40"
              style={{
                color: fullPlayerOpen ? "var(--bar-accent)" : "var(--bar-content)",
              }}
              aria-label="Open full-screen player"
              title="Open full-screen player"
            >
              <Icon name="expand" size={24} className="relative z-10" />
            </button>

            <button
              type="button"
              onClick={() => void toggleMute()}
              className="m3-icon-btn ml-2 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
              style={{ color: "var(--bar-secondary)" }}
              aria-label={muted ? "Unmute" : "Mute"}
              title={muted ? "Unmute" : "Mute"}
            >
              <Icon
                name={muted || volume === 0 ? "muted" : "volume"}
                size={20}
                className="relative z-10"
              />
            </button>

            <div className="ml-1.5 flex items-center">
              <CompactProgress
                value={effectiveVolume}
                enabled
                label="Volume"
                className="w-[72px] lg:w-[104px]"
                onPreview={setVolumePreview}
                onCommit={(f) => {
                  if (muted && f > 0) {
                    void toggleMute();
                  }
                  void setVolume(f);
                }}
              />
            </div>

            <span className="hidden lg:inline-block w-[38px] text-[11px] leading-[16px] tabular-nums text-right">
              {displayedVolumePct}%
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}