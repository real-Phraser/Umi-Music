import { useEffect, useRef, useState } from "react";
import { api } from "../../api/tauri";
import { AnimatePresence, motion } from "../../motion/react";
import { useLibraryStore } from "../../store/useLibraryStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { useSettingsStore } from "../../store/useSettingsStore";
import { formatDuration } from "../../utils/format";
import { ArtistNames, LibraryIndex } from "../../utils/libraryIndex";
import { Artwork } from "../Artwork";
import { BouncingText } from "../BouncingText";
import { Icon } from "../Icon";
import { SpicyLyricsView } from "../lyrics/SpicyLyricsView";
import { computeSmoothPositionMs } from "../PlayerBar";
import {
  M3CircularWavyProgress,
  M3LinearWavyProgress,
  M3PlayPauseButton,
} from "./M3ExpressiveProgress";

const MATERIAL_COLLAPSED_KEY = "umi_material_player_collapsed";
type PanelMode = "player" | "lyrics" | "queue";

function getInitialCollapsed(): boolean {
  try {
    const raw = localStorage.getItem(MATERIAL_COLLAPSED_KEY);
    return raw === null ? true : raw === "true";
  } catch {
    return true;
  }
}

function formatSleepBadge(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function MaterialPlayerPanel() {
  const track = usePlayerStore((s) => s.playback.currentTrack);
  const status = usePlayerStore((s) => s.playback.status);
  const positionMs = usePlayerStore((s) => s.playback.positionMs);
  const playbackDurationMs = usePlayerStore((s) => s.playback.durationMs);
  const volume = usePlayerStore((s) => s.playback.volume);
  const muted = usePlayerStore((s) => s.playback.muted);
  const shuffle = usePlayerStore((s) => s.playback.shuffle);
  const repeat = usePlayerStore((s) => s.playback.repeat);
  const sleepTimerRemainingMs = usePlayerStore(
    (s) => s.playback.sleepTimerRemainingMs
  );
  const queue = usePlayerStore((s) => s.queue);
  const playbackRate = useSettingsStore((s) => s.playbackRate);

  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const seek = usePlayerStore((s) => s.seek);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const setFullPlayerOpen = usePlayerStore((s) => s.setFullPlayerOpen);
  const setFullPlayerTab = usePlayerStore((s) => s.setFullPlayerTab);

  const toggleLike = useLibraryStore((s) => s.toggleLike);
  const openDialog = useLibraryStore((s) => s.openDialog);
  const openPlaylistPicker = useLibraryStore((s) => s.openPlaylistPicker);
  const drillInto = useLibraryStore((s) => s.drillInto);
  const setSearchQuery = useLibraryStore((s) => s.setSearchQuery);

  const [collapsed, setCollapsed] = useState<boolean>(getInitialCollapsed);
  const [panelMode, setPanelMode] = useState<PanelMode>("player");
  const [seekPreview, setSeekPreview] = useState<number | null>(null);
  const [volumePreview, setVolumePreview] = useState<number | null>(null);
  const [smoothMs, setSmoothMs] = useState(positionMs);

  const isPlaying = status === "playing";
  const duration = playbackDurationMs || track?.durationMs || 0;
  const sleepActive =
    sleepTimerRemainingMs !== null && sleepTimerRemainingMs > 0;

  const anchorPosRef = useRef(positionMs);
  const anchorTsRef = useRef(0);
  const rateRef = useRef(playbackRate);
  rateRef.current = playbackRate;
  const embeddedQueueScrollRef = useRef<HTMLDivElement | null>(null);
  const durationRef = useRef(duration);
  durationRef.current = duration;

  useEffect(() => {
    anchorPosRef.current = positionMs;
    anchorTsRef.current =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    if (!isPlaying) {
      setSmoothMs(positionMs);
      return;
    }
    setSmoothMs((prev) => (Math.abs(prev - positionMs) > 350 ? positionMs : prev));
  }, [positionMs, isPlaying]);

  useEffect(() => {
    if (!isPlaying || !track) return;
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
  }, [isPlaying, track]);

  const setCollapsedPersist = (next: boolean) => {
    setCollapsed(next);
    try {
      localStorage.setItem(MATERIAL_COLLAPSED_KEY, String(next));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (collapsed || panelMode !== "queue") return;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        const container = embeddedQueueScrollRef.current;
        if (!container) return;
        const activeEl = container.querySelector<HTMLElement>('[data-queue-current="true"]');
        if (activeEl) {
          const top = Math.max(0, activeEl.offsetTop - 8);
          container.scrollTo({ top, behavior: "smooth" });
        }
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [collapsed, panelMode, queue.currentIndex]);

  const toggleCollapsed = () => setCollapsedPersist(!collapsed);

  const openMode = (mode: PanelMode) => {
    if (collapsed) {
      setCollapsedPersist(false);
      setPanelMode(mode);
    } else {
      setPanelMode((prev) => (prev === mode ? "player" : mode));
    }
  };

  const effectiveMs =
    seekPreview !== null ? Math.round(seekPreview * duration) : smoothMs;
  const progress =
    duration > 0 ? Math.max(0, Math.min(1, effectiveMs / duration)) : 0;
  const effectiveVolume = muted ? 0 : volume;
  const shownVolume = volumePreview !== null ? volumePreview : effectiveVolume;
  const shownVolumePct = Math.round(shownVolume * 100);

  const openFullPlayer = (tab: "artwork" | "lyrics") => {
    if (!track) return;
    setFullPlayerTab(tab);
    setFullPlayerOpen(true);
  };

  const commitSeek = (f: number) => {
    const target = Math.round(f * duration);
    anchorPosRef.current = target;
    anchorTsRef.current =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    setSmoothMs(target);
    void seek(target);
  };

  const renderArtistAlbum = (centered: boolean) => (
    <div
      className={`w-full text-[12px] leading-[18px] flex items-center min-w-0 ${
        centered ? "justify-center" : "justify-start"
      }`}
      style={{ color: "var(--text-secondary)" }}
    >
      {track ? (
        <>
          <div
            className={
              track.album ? "min-w-0 max-w-[calc(50%-10px)]" : "min-w-0 flex-1"
            }
          >
            <BouncingText
              text={ArtistNames.format(track.artist, "Unknown artist")}
              centered={centered}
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
              className="text-[12px] leading-[18px] font-medium"
            />
          </div>
          {track.album && (
            <>
              <span className="mx-1.5 opacity-62 shrink-0">—</span>
              <div className="min-w-0 max-w-[calc(50%-10px)] opacity-75">
                <BouncingText
                  text={track.album}
                  centered={centered}
                  enabled
                  onClick={() => {
                    const matched = LibraryIndex.albums(
                      useLibraryStore.getState().tracks
                    ).find(
                      (a) =>
                        ArtistNames.key(a.title) === ArtistNames.key(track.album)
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
                  className="text-[12px] leading-[18px] font-normal"
                />
              </div>
            </>
          )}
        </>
      ) : (
        <span className="truncate">Your music, your space</span>
      )}
    </div>
  );

  const renderVolumeRow = () => (
    <div className="flex items-center gap-2 shrink-0 px-0.5">
      <button
        type="button"
        onClick={() => void toggleMute()}
        title={muted ? "Unmute" : "Mute"}
        aria-label={muted ? "Unmute" : "Mute"}
        className="m3-icon-btn w-8 h-8 rounded-full grid place-items-center cursor-pointer shrink-0"
        style={{ color: "var(--text-secondary)" }}
      >
        <Icon name={shownVolumePct === 0 ? "muted" : "volume"} size={18} className="block" />
      </button>
      <M3LinearWavyProgress
        value={effectiveVolume}
        enabled
        playing={false}
        wavy={false}
        thickness={4}
        label="Volume"
        onPreview={setVolumePreview}
        onCommit={(f) => {
          if (muted && f > 0) void toggleMute();
          void setVolume(f);
        }}
        className="flex-1"
      />
      <span
        className="w-[36px] h-8 inline-flex items-center justify-end text-[11px] leading-none font-medium tabular-nums shrink-0"
        style={{ color: "var(--text-secondary)" }}
      >
        {shownVolumePct}%
      </span>
    </div>
  );

  const renderQuickActions = () => (
    <div
      className="flex items-center justify-between pt-2 border-t shrink-0"
      style={{ borderColor: "var(--outline)" }}
    >
      {/* Swapped order: Sleep Timer (#16) · Equalizer (#17) · Add to Playlist · Like · Queue · Lyrics · Mini */}
      <button
        type="button"
        onClick={() => openDialog("sleepTimer")}
        title={
          sleepActive
            ? `Sleep Timer (${formatSleepBadge(sleepTimerRemainingMs!)})`
            : "Sleep Timer"
        }
        aria-label="Sleep Timer"
        className="m3-icon-btn relative w-9 h-9 rounded-full grid place-items-center cursor-pointer"
        style={{ color: sleepActive ? "var(--accent)" : "var(--text-secondary)" }}
      >
        <Icon name="timer" size={20} />
        {sleepActive && (
          <span
            className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: "var(--accent)" }}
          />
        )}
      </button>

      <button
        type="button"
        onClick={() => openDialog("equalizer")}
        title="Equalizer"
        aria-label="Equalizer"
        className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer"
        style={{ color: "var(--text-secondary)" }}
      >
        <Icon name="levels" size={20} />
      </button>

      <button
        type="button"
        disabled={!track}
        onClick={() => track && openPlaylistPicker([track.id])}
        title="Add to playlist"
        aria-label="Add to playlist"
        className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer disabled:opacity-40"
        style={{ color: "var(--text-secondary)" }}
      >
        <Icon name="playlist_add" size={20} />
      </button>

      <button
        type="button"
        disabled={!track}
        onClick={() => track && void toggleLike(track.id)}
        title={track?.liked ? "Unlike" : "Like"}
        aria-label={track?.liked ? "Unlike" : "Like"}
        className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer disabled:opacity-40"
        style={{ color: track?.liked ? "var(--accent)" : "var(--text-secondary)" }}
      >
        <Icon name={track?.liked ? "heart" : "liked"} size={20} />
      </button>

      <button
        type="button"
        onClick={() => openMode("queue")}
        title="Queue"
        aria-label="Queue"
        className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer"
        style={{
          color: panelMode === "queue" ? "var(--accent)" : "var(--text-secondary)",
        }}
      >
        <Icon name="queue" size={20} />
      </button>

      <button
        type="button"
        disabled={!track}
        onClick={() => openMode("lyrics")}
        title="Lyrics"
        aria-label="Lyrics"
        className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer disabled:opacity-40"
        style={{
          color: panelMode === "lyrics" ? "var(--accent)" : "var(--text-secondary)",
        }}
      >
        <Icon name="lyrics" size={20} />
      </button>

      <button
        type="button"
        onClick={() => void api.toggleMiniPlayer(true)}
        title="Mini player"
        aria-label="Mini player"
        className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer"
        style={{ color: "var(--text-secondary)" }}
      >
        <Icon name="bubble" size={20} />
      </button>
    </div>
  );

  const renderEmbeddedQueue = () => {
    const items = queue.items;
    const isShuffleOrder =
      queue.shuffle &&
      Array.isArray(queue.shuffleOrder) &&
      queue.shuffleOrder.length === items.length;
    const order = isShuffleOrder
      ? queue.shuffleOrder!
      : items.map((_, i) => i);

    if (items.length === 0) {
      return (
        <div
          className="flex-1 flex items-center justify-center text-xs"
          style={{ color: "var(--text-secondary)" }}
        >
          Play a track to build the queue.
        </div>
      );
    }

    return (
      <div className="flex-1 min-h-0 flex flex-col border-t pt-2" style={{ borderColor: "var(--outline)" }}>
        <div className="flex items-center justify-between px-1 pb-1.5 shrink-0">
          <span
            className="text-[11px] font-bold uppercase tracking-[0.6px]"
            style={{ color: "var(--text-secondary)" }}
          >
            Queue · {items.length}
          </span>
          {isShuffleOrder && (
            <span
              className="px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase"
              style={{
                backgroundColor: "var(--accent-container)",
                color: "var(--on-accent-container)",
              }}
            >
              Shuffled
            </span>
          )}
        </div>
        <div ref={embeddedQueueScrollRef} className="relative flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-1 pr-0.5">
          {order.map((qi) => {
            const qt = items[qi];
            if (!qt) return null;
            const current = qi === queue.currentIndex;
            const key = queue.keys?.[qi] ?? `${qt.id}-${qi}`;
            return (
              <div
                key={key}
                data-queue-current={current ? "true" : undefined}
                className="flex items-center gap-2 px-1.5 py-1.5 rounded-[14px] transition-colors hover:bg-[var(--surface-variant)]"
                style={{
                  backgroundColor: current ? "var(--accent-container)" : "transparent",
                  color: current ? "var(--on-accent-container)" : "var(--text-primary)",
                }}
              >
                <button
                  type="button"
                  onClick={() => void playTrack(qt.id)}
                  className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <Artwork
                    artworkPath={qt.artworkPath}
                    accentColor={qt.accentColor}
                    alt={qt.title}
                    size="xs"
                    rounded="rounded-[9px]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold truncate">{qt.title}</div>
                    <div
                      className="text-[10px] truncate"
                      style={{
                        color: current
                          ? "var(--on-accent-container)"
                          : "var(--text-secondary)",
                        opacity: current ? 0.8 : 1,
                      }}
                    >
                      {ArtistNames.format(qt.artist, "Unknown artist")}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => void removeFromQueue([qi])}
                  title="Remove from queue"
                  aria-label="Remove from queue"
                  className="m3-icon-btn w-6 h-6 rounded-full grid place-items-center shrink-0 cursor-pointer opacity-70 hover:opacity-100"
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <aside
      data-slot="material-player-panel"
      data-collapsed={collapsed ? "true" : "false"}
      data-mode={panelMode}
      className={`shrink-0 h-full flex flex-col overflow-hidden transition-[width] duration-300 ease-[cubic-bezier(0.2,0,0,1)] select-none ${
        collapsed ? "w-[84px]" : "w-[332px]"
      }`}
    >
      <div
        className="w-full h-full rounded-[28px] flex flex-col overflow-hidden"
        style={{
          backgroundColor: "var(--surface-1)",
          border: "1px solid color-mix(in srgb, var(--outline) 65%, transparent)",
          boxShadow: "0 8px 26px rgba(0, 0, 0, 0.16)",
        }}
      >
        {collapsed ? (
          /* Collapsed Slim Rail */
          <div className="flex flex-col items-center py-3 px-2 gap-2 h-full overflow-y-auto no-scrollbar">
            <button
              type="button"
              onClick={() => openFullPlayer("artwork")}
              disabled={!track}
              title={track ? `${track.title} — Open player` : "Pick something to play"}
              aria-label="Open full player"
              className="cursor-pointer disabled:cursor-default shrink-0"
            >
              <M3CircularWavyProgress
                value={progress}
                size={66}
                thickness={4}
                amplitude={2.0}
                wavelength={16}
                playing={isPlaying}
              >
                <Artwork
                  artworkPath={track?.artworkPath}
                  accentColor={track?.accentColor}
                  alt={track?.title ?? "No track"}
                  size="md"
                  active={Boolean(track)}
                  rounded="rounded-full"
                  className="!w-[46px] !h-[46px]"
                />
              </M3CircularWavyProgress>
            </button>

            <button
              type="button"
              onClick={toggleCollapsed}
              title="Expand player panel"
              aria-label="Expand player panel"
              className="m3-icon-btn w-8 h-8 rounded-full grid place-items-center cursor-pointer shrink-0"
              style={{ color: "var(--text-secondary)" }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>

            <div className="w-8 h-px shrink-0" style={{ backgroundColor: "var(--outline)" }} />

            <M3PlayPauseButton
              isPlaying={isPlaying}
              disabled={!track}
              onClick={() => void togglePlayPause()}
              size={52}
              iconSize={24}
            />

            <button
              type="button"
              onClick={() => void nextTrack()}
              title="Next track"
              aria-label="Next track"
              className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer shrink-0"
              style={{ color: "var(--text-primary)" }}
            >
              <Icon name="next" size={21} />
            </button>

            <button
              type="button"
              onClick={() => void prevTrack()}
              title="Previous track"
              aria-label="Previous track"
              className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer shrink-0"
              style={{ color: "var(--text-primary)" }}
            >
              <Icon name="previous" size={21} />
            </button>

            {/* #14 Shuffle & Repeat in collapsed rail */}
            <button
              type="button"
              onClick={() => void toggleShuffle()}
              title={shuffle ? "Shuffle on" : "Shuffle off"}
              aria-label={shuffle ? "Shuffle on" : "Shuffle off"}
              className="m3-icon-btn w-8 h-8 rounded-full grid place-items-center cursor-pointer shrink-0"
              style={{ color: shuffle ? "var(--accent)" : "var(--text-secondary)" }}
            >
              <Icon name="shuffle" size={18} />
            </button>

            <button
              type="button"
              onClick={() => void cycleRepeat()}
              title={`Repeat ${repeat}`}
              aria-label={`Repeat ${repeat}`}
              className="m3-icon-btn w-8 h-8 rounded-full grid place-items-center cursor-pointer shrink-0"
              style={{ color: repeat !== "off" ? "var(--accent)" : "var(--text-secondary)" }}
            >
              <Icon name={repeat === "one" ? "repeat_one" : "repeat"} size={18} />
            </button>

            <div className="flex-1 min-h-1" />

            <button
              type="button"
              onClick={() => openDialog("sleepTimer")}
              title={
                sleepActive
                  ? `Sleep Timer (${formatSleepBadge(sleepTimerRemainingMs!)})`
                  : "Sleep Timer"
              }
              aria-label="Sleep Timer"
              className="m3-icon-btn relative w-9 h-9 rounded-full grid place-items-center cursor-pointer shrink-0"
              style={{ color: sleepActive ? "var(--accent)" : "var(--text-secondary)" }}
            >
              <Icon name="timer" size={19} />
              {sleepActive && (
                <span
                  className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: "var(--accent)" }}
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => openMode("queue")}
              title="Queue"
              aria-label="Queue"
              className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer shrink-0"
              style={{
                color: panelMode === "queue" ? "var(--accent)" : "var(--text-secondary)",
              }}
            >
              <Icon name="queue" size={19} />
            </button>

            <button
              type="button"
              disabled={!track}
              onClick={() => openMode("lyrics")}
              title="Lyrics"
              aria-label="Lyrics"
              className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer disabled:opacity-40 shrink-0"
              style={{
                color: panelMode === "lyrics" ? "var(--accent)" : "var(--text-secondary)",
              }}
            >
              <Icon name="lyrics" size={19} />
            </button>

            <button
              type="button"
              onClick={() => void api.toggleMiniPlayer(true)}
              title="Floating mini player"
              aria-label="Floating mini player"
              className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer shrink-0"
              style={{ color: "var(--text-secondary)" }}
            >
              <Icon name="bubble" size={19} />
            </button>
          </div>
        ) : (
          /* Expanded Right Player Panel */
          <div className="flex flex-col p-4 gap-3 h-full min-h-0">
            {/* Panel Header with Sleep Timer badge (#16) */}
            <div className="flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="text-xs font-bold uppercase tracking-[0.8px] truncate"
                  style={{ color: "var(--accent)" }}
                >
                  {panelMode === "lyrics"
                    ? "Lyrics"
                    : panelMode === "queue"
                      ? "Now Playing"
                      : "Now Playing"}
                </span>
                {sleepActive && (
                  <button
                    type="button"
                    onClick={() => openDialog("sleepTimer")}
                    className="px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums inline-flex items-center gap-1 cursor-pointer shrink-0"
                    style={{
                      backgroundColor: "var(--accent-container)",
                      color: "var(--on-accent-container)",
                    }}
                    title="Sleep Timer active"
                  >
                    <Icon name="timer" size={11} />
                    <span>{formatSleepBadge(sleepTimerRemainingMs!)}</span>
                  </button>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {panelMode !== "player" && (
                  <button
                    type="button"
                    onClick={() => setPanelMode("player")}
                    title="Back to player"
                    aria-label="Back to player"
                    className="m3-icon-btn w-8 h-8 rounded-full grid place-items-center cursor-pointer"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    <Icon name="back" size={17} />
                  </button>
                )}
                <button
                  type="button"
                  disabled={!track}
                  onClick={() => openFullPlayer(panelMode === "lyrics" ? "lyrics" : "artwork")}
                  title="Open full-screen player"
                  aria-label="Open full-screen player"
                  className="m3-icon-btn w-8 h-8 rounded-full grid place-items-center cursor-pointer disabled:opacity-40"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <Icon name="expand" size={18} />
                </button>
                <button
                  type="button"
                  onClick={toggleCollapsed}
                  title="Collapse player panel"
                  aria-label="Collapse player panel"
                  className="m3-icon-btn w-8 h-8 rounded-full grid place-items-center cursor-pointer"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait" initial={false}>
            {panelMode === "lyrics" ? (
              /* #5 Embedded Lyrics Mode: compact top strip + full remaining height for lyrics */
              <motion.div
                key="mode-lyrics"
                initial={{ opacity: 0, y: 10, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.985 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="flex-1 min-h-0 flex flex-col gap-3"
              >
                <div
                  className="flex items-center gap-2.5 p-2 rounded-[18px] shrink-0"
                  style={{ backgroundColor: "var(--surface-2)" }}
                >
                  <M3CircularWavyProgress
                    value={progress}
                    size={46}
                    thickness={3}
                    amplitude={1.4}
                    wavelength={14}
                    playing={isPlaying}
                  >
                    <Artwork
                      artworkPath={track?.artworkPath}
                      accentColor={track?.accentColor}
                      alt={track?.title ?? "No track"}
                      size="xs"
                      active={Boolean(track)}
                      rounded="rounded-full"
                      className="!w-[34px] !h-[34px]"
                    />
                  </M3CircularWavyProgress>

                  <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                    <BouncingText
                      text={track?.title ?? "No track"}
                      enabled={Boolean(track)}
                      className="text-xs leading-4 font-bold"
                    />
                    {renderArtistAlbum(false)}
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void prevTrack()}
                      aria-label="Previous track"
                      className="m3-icon-btn w-7 h-7 rounded-full grid place-items-center cursor-pointer"
                      style={{ color: "var(--text-primary)" }}
                    >
                      <Icon name="previous" size={16} />
                    </button>
                    <M3PlayPauseButton
                      isPlaying={isPlaying}
                      disabled={!track}
                      onClick={() => void togglePlayPause()}
                      size={32}
                      iconSize={16}
                    />
                    <button
                      type="button"
                      onClick={() => void nextTrack()}
                      aria-label="Next track"
                      className="m3-icon-btn w-7 h-7 rounded-full grid place-items-center cursor-pointer"
                      style={{ color: "var(--text-primary)" }}
                    >
                      <Icon name="next" size={16} />
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-hidden">
                  <SpicyLyricsView
                    compact
                    onBackgroundColor="var(--text-primary)"
                    accentColor="var(--accent)"
                  />
                </div>

                {renderQuickActions()}
              </motion.div>
            ) : panelMode === "queue" ? (
              /* #8 Embedded Queue Mode: cover hidden, controls & volume on top, queue on bottom half */
              <motion.div
                key="mode-queue"
                initial={{ opacity: 0, y: 10, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.985 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="flex-1 min-h-0 flex flex-col gap-3"
              >
                <div className="space-y-2.5 shrink-0">
                  <div className="w-full min-w-0 flex flex-col gap-0.5">
                    <BouncingText
                      text={track?.title ?? "Pick something to play"}
                      enabled={Boolean(track)}
                      onClick={() => openFullPlayer("artwork")}
                      className="text-[15px] leading-[21px] font-bold"
                    />
                    {renderArtistAlbum(false)}
                  </div>

                  <div className="w-full space-y-0.5">
                    <M3LinearWavyProgress
                      value={progress}
                      enabled={Boolean(track) && duration > 0}
                      playing={isPlaying}
                      wavy={false}
                      formatTooltip={(f) => formatDuration(Math.round(f * duration))}
                      onPreview={setSeekPreview}
                      onCommit={commitSeek}
                    />
                    <div
                      className="flex items-center justify-between text-[10px] tabular-nums font-medium px-1.5"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      <span>{formatDuration(effectiveMs)}</span>
                      <span>{formatDuration(duration)}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleShuffle()}
                      aria-label={shuffle ? "Shuffle on" : "Shuffle off"}
                      className="m3-icon-btn w-8 h-8 rounded-full grid place-items-center cursor-pointer"
                      style={{ color: shuffle ? "var(--accent)" : "var(--text-secondary)" }}
                    >
                      <Icon name="shuffle" size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => void prevTrack()}
                      aria-label="Previous track"
                      className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer"
                      style={{ color: "var(--text-primary)" }}
                    >
                      <Icon name="previous" size={20} />
                    </button>
                    <M3PlayPauseButton
                      isPlaying={isPlaying}
                      disabled={!track}
                      onClick={() => void togglePlayPause()}
                      size={44}
                      iconSize={22}
                    />
                    <button
                      type="button"
                      onClick={() => void nextTrack()}
                      aria-label="Next track"
                      className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer"
                      style={{ color: "var(--text-primary)" }}
                    >
                      <Icon name="next" size={20} />
                    </button>
                    <button
                      type="button"
                      onClick={() => void cycleRepeat()}
                      aria-label={`Repeat ${repeat}`}
                      className="m3-icon-btn w-8 h-8 rounded-full grid place-items-center cursor-pointer"
                      style={{ color: repeat !== "off" ? "var(--accent)" : "var(--text-secondary)" }}
                    >
                      <Icon name={repeat === "one" ? "repeat_one" : "repeat"} size={18} />
                    </button>
                  </div>

                  {renderVolumeRow()}
                </div>

                {renderEmbeddedQueue()}
                {renderQuickActions()}
              </motion.div>
            ) : (
              /* Full Expanded Player Mode */
              <motion.div
                key="mode-player"
                initial={{ opacity: 0, y: 10, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.985 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="flex-1 min-h-0 flex flex-col gap-3"
              >
                <div className="flex items-center justify-center py-1 shrink-0">
                  <button
                    type="button"
                    disabled={!track}
                    onClick={() => openFullPlayer("artwork")}
                    className="cursor-pointer disabled:cursor-default"
                    aria-label="Open full player"
                  >
                    <M3CircularWavyProgress
                      value={progress}
                      size={206}
                      thickness={5}
                      amplitude={3.0}
                      wavelength={22}
                      playing={isPlaying}
                    >
                      <Artwork
                        artworkPath={track?.artworkPath}
                        accentColor={track?.accentColor}
                        alt={track?.title ?? "No track"}
                        size="lg"
                        active={Boolean(track)}
                        rounded="rounded-full"
                        className="!w-[166px] !h-[166px]"
                      />
                    </M3CircularWavyProgress>
                  </button>
                </div>

                <div className="w-full min-w-0 flex flex-col items-center text-center gap-1 shrink-0">
                  <BouncingText
                    text={track?.title ?? "Pick something to play"}
                    centered
                    enabled={Boolean(track)}
                    onClick={() => openFullPlayer("artwork")}
                    className="text-[18px] leading-[24px] font-bold"
                  />
                  {renderArtistAlbum(true)}
                </div>

                <div className="w-full space-y-0.5 shrink-0">
                  <M3LinearWavyProgress
                    value={progress}
                    enabled={Boolean(track) && duration > 0}
                    playing={isPlaying}
                    wavy={false}
                    formatTooltip={(f) => formatDuration(Math.round(f * duration))}
                    onPreview={setSeekPreview}
                    onCommit={commitSeek}
                  />
                  <div
                    className="flex items-center justify-between text-[11px] tabular-nums font-medium px-1.5"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    <span>{formatDuration(effectiveMs)}</span>
                    <span>{formatDuration(duration)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void toggleShuffle()}
                    title={shuffle ? "Shuffle on" : "Shuffle off"}
                    aria-label={shuffle ? "Shuffle on" : "Shuffle off"}
                    className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer"
                    style={{ color: shuffle ? "var(--accent)" : "var(--text-secondary)" }}
                  >
                    <Icon name="shuffle" size={20} />
                  </button>

                  <button
                    type="button"
                    onClick={() => void prevTrack()}
                    title="Previous track"
                    aria-label="Previous track"
                    className="m3-icon-btn w-10 h-10 rounded-full grid place-items-center cursor-pointer"
                    style={{ color: "var(--text-primary)" }}
                  >
                    <Icon name="previous" size={22} />
                  </button>

                  <M3PlayPauseButton
                    isPlaying={isPlaying}
                    disabled={!track}
                    onClick={() => void togglePlayPause()}
                    size={56}
                    iconSize={28}
                  />

                  <button
                    type="button"
                    onClick={() => void nextTrack()}
                    title="Next track"
                    aria-label="Next track"
                    className="m3-icon-btn w-10 h-10 rounded-full grid place-items-center cursor-pointer"
                    style={{ color: "var(--text-primary)" }}
                  >
                    <Icon name="next" size={22} />
                  </button>

                  <button
                    type="button"
                    onClick={() => void cycleRepeat()}
                    title={`Repeat ${repeat}`}
                    aria-label={`Repeat ${repeat}`}
                    className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer"
                    style={{ color: repeat !== "off" ? "var(--accent)" : "var(--text-secondary)" }}
                  >
                    <Icon name={repeat === "one" ? "repeat_one" : "repeat"} size={20} />
                  </button>
                </div>

                {renderVolumeRow()}

                <div className="flex-1 min-h-1" />

                {renderQuickActions()}
              </motion.div>
            )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </aside>
  );
}