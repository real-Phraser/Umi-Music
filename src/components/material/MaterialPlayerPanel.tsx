import { useEffect, useRef, useState } from "react";
import { api } from "../../api/tauri";
import { useLibraryStore } from "../../store/useLibraryStore";
import { usePlayerStore } from "../../store/usePlayerStore";
import { useSettingsStore } from "../../store/useSettingsStore";
import { formatDuration } from "../../utils/format";
import { ArtistNames, LibraryIndex } from "../../utils/libraryIndex";
import { Artwork } from "../Artwork";
import { BouncingText } from "../BouncingText";
import { Icon } from "../Icon";
import { computeSmoothPositionMs } from "../PlayerBar";
import { M3CircularWavyProgress, M3LinearWavyProgress } from "./M3ExpressiveProgress";

const MATERIAL_COLLAPSED_KEY = "umi_material_player_collapsed";

function getInitialCollapsed(): boolean {
  try {
    const raw = localStorage.getItem(MATERIAL_COLLAPSED_KEY);
    return raw === null ? true : raw === "true";
  } catch {
    return true;
  }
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
  const queueDrawerOpen = usePlayerStore((s) => s.queueDrawerOpen);
  const fullPlayerOpen = usePlayerStore((s) => s.fullPlayerOpen);
  const playbackRate = useSettingsStore((s) => s.playbackRate);

  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const seek = usePlayerStore((s) => s.seek);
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

  const [collapsed, setCollapsed] = useState<boolean>(getInitialCollapsed);
  const [seekPreview, setSeekPreview] = useState<number | null>(null);
  const [volumePreview, setVolumePreview] = useState<number | null>(null);
  const [smoothMs, setSmoothMs] = useState(positionMs);

  const isPlaying = status === "playing";
  const duration = playbackDurationMs || track?.durationMs || 0;

  const anchorPosRef = useRef(positionMs);
  const anchorTsRef = useRef(0);
  const rateRef = useRef(playbackRate);
  rateRef.current = playbackRate;
  const durationRef = useRef(duration);
  durationRef.current = duration;

  useEffect(() => {
    anchorPosRef.current = positionMs;
    anchorTsRef.current = typeof performance !== "undefined" ? performance.now() : Date.now();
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

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(MATERIAL_COLLAPSED_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const effectiveMs = seekPreview !== null ? Math.round(seekPreview * duration) : smoothMs;
  const progress = duration > 0 ? Math.max(0, Math.min(1, effectiveMs / duration)) : 0;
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
    anchorTsRef.current = typeof performance !== "undefined" ? performance.now() : Date.now();
    setSmoothMs(target);
    void seek(target);
  };

  return (
    <aside
      data-slot="material-player-panel"
      data-collapsed={collapsed ? "true" : "false"}
      className={`shrink-0 h-full mr-4 mb-3 pt-1 pb-3 flex flex-col overflow-hidden transition-[width] duration-300 ease-[cubic-bezier(0.38,1.21,0.22,1)] select-none ${
        collapsed ? "w-[84px]" : "w-[316px]"
      }`}
    >
      <div
        className="w-full h-full rounded-[28px] flex flex-col overflow-y-auto overflow-x-hidden no-scrollbar"
        style={{
          backgroundColor: "var(--surface-1)",
          border: "1px solid color-mix(in srgb, var(--outline) 65%, transparent)",
          boxShadow: "0 8px 26px rgba(0, 0, 0, 0.16)",
        }}
      >
        {collapsed ? (
          /* Collapsed Slim Rail: Google Play-style wavy circular cover + vertical stacked controls */
          <div className="flex flex-col items-center py-4 px-2 gap-3 h-full">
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
                size={68}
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
                  className="!w-[48px] !h-[48px]"
                />
              </M3CircularWavyProgress>
            </button>

            <button
              type="button"
              onClick={toggleCollapsed}
              title="Expand player panel"
              aria-label="Expand player panel"
              className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer"
              style={{ color: "var(--text-secondary)" }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>

            <div className="w-8 h-px" style={{ backgroundColor: "var(--outline)" }} />

            {/* Morphing M3 Expressive Play/Pause (circle ↔ squircle) */}
            <button
              type="button"
              disabled={!track}
              onClick={() => void togglePlayPause()}
              title={isPlaying ? "Pause" : "Play"}
              aria-label={isPlaying ? "Pause" : "Play"}
              className={`w-12 h-12 grid place-items-center shadow-sm cursor-pointer disabled:opacity-40 transition-[border-radius,transform] duration-250 ease-[cubic-bezier(0.38,1.21,0.22,1)] hover:scale-105 active:scale-95 ${
                isPlaying ? "rounded-[14px]" : "rounded-full"
              }`}
              style={{
                backgroundColor: "var(--accent)",
                color: "var(--on-accent)",
              }}
            >
              <Icon name={isPlaying ? "pause" : "play"} size={24} />
            </button>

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
              onClick={() => void prevTrack()}
              title="Previous track"
              aria-label="Previous track"
              className="m3-icon-btn w-10 h-10 rounded-full grid place-items-center cursor-pointer"
              style={{ color: "var(--text-primary)" }}
            >
              <Icon name="previous" size={22} />
            </button>

            <div className="flex-1" />

            <button
              type="button"
              disabled={!track}
              onClick={() => track && void toggleLike(track.id)}
              title={track?.liked ? "Unlike" : "Like"}
              aria-label={track?.liked ? "Unlike" : "Like"}
              className="m3-icon-btn w-10 h-10 rounded-full grid place-items-center cursor-pointer disabled:opacity-40"
              style={{ color: track?.liked ? "var(--accent)" : "var(--text-secondary)" }}
            >
              <Icon name={track?.liked ? "heart" : "liked"} size={20} />
            </button>

            <button
              type="button"
              onClick={() => setQueueDrawerOpen(!queueDrawerOpen)}
              title="Queue"
              aria-label="Queue"
              className="m3-icon-btn w-10 h-10 rounded-full grid place-items-center cursor-pointer"
              style={{ color: queueDrawerOpen ? "var(--accent)" : "var(--text-secondary)" }}
            >
              <Icon name="queue" size={20} />
            </button>

            <button
              type="button"
              disabled={!track}
              onClick={() => openFullPlayer("lyrics")}
              title="Lyrics"
              aria-label="Lyrics"
              className="m3-icon-btn w-10 h-10 rounded-full grid place-items-center cursor-pointer disabled:opacity-40"
              style={{ color: fullPlayerOpen ? "var(--accent)" : "var(--text-secondary)" }}
            >
              <Icon name="lyrics" size={20} />
            </button>

            <button
              type="button"
              onClick={() => void api.toggleMiniPlayer(true)}
              title="Floating mini player"
              aria-label="Floating mini player"
              className="m3-icon-btn w-10 h-10 rounded-full grid place-items-center cursor-pointer"
              style={{ color: "var(--text-secondary)" }}
            >
              <Icon name="bubble" size={20} />
            </button>
          </div>
        ) : (
          /* Expanded Right Player Panel */
          <div className="flex flex-col p-5 gap-4 h-full">
            <div className="flex items-center justify-between gap-2 shrink-0">
              <span
                className="text-xs font-bold uppercase tracking-[0.8px]"
                style={{ color: "var(--accent)" }}
              >
                Now Playing
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={!track}
                  onClick={() => openFullPlayer("artwork")}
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

            {/* Large circular cover inside Google Play-style wavy progress ring */}
            <div className="flex items-center justify-center py-2 shrink-0">
              <button
                type="button"
                disabled={!track}
                onClick={() => openFullPlayer("artwork")}
                className="cursor-pointer disabled:cursor-default"
                aria-label="Open full player"
              >
                <M3CircularWavyProgress
                  value={progress}
                  size={212}
                  thickness={5}
                  amplitude={3.2}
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
                    className="!w-[172px] !h-[172px]"
                  />
                </M3CircularWavyProgress>
              </button>
            </div>

            {/* Scrolling Title, Artist & Album (reusing BouncingText!) */}
            <div className="w-full min-w-0 flex flex-col items-center text-center gap-1 shrink-0">
              <BouncingText
                text={track?.title ?? "Pick something to play"}
                centered
                enabled={Boolean(track)}
                onClick={() => openFullPlayer("artwork")}
                className="text-[18px] leading-[24px] font-bold"
              />
              <div
                className="w-full text-[12px] leading-[18px] flex items-center justify-center min-w-0"
                style={{ color: "var(--text-secondary)" }}
              >
                {track ? (
                  <>
                    <div className={track.album ? "min-w-0 max-w-[calc(50%-10px)]" : "min-w-0 flex-1"}>
                      <BouncingText
                        text={ArtistNames.format(track.artist, "Unknown artist")}
                        centered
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
                            centered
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
            </div>

            {/* Expressive wavy linear seek bar */}
            <div className="w-full space-y-1 shrink-0">
              <M3LinearWavyProgress
                value={progress}
                enabled={Boolean(track) && duration > 0}
                playing={isPlaying}
                formatTooltip={(f) => formatDuration(Math.round(f * duration))}
                onPreview={setSeekPreview}
                onCommit={commitSeek}
              />
              <div
                className="flex items-center justify-between text-[11px] tabular-nums font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                <span>{formatDuration(effectiveMs)}</span>
                <span>{formatDuration(duration)}</span>
              </div>
            </div>

            {/* Transport Row */}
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

              <button
                type="button"
                disabled={!track}
                onClick={() => void togglePlayPause()}
                title={isPlaying ? "Pause" : "Play"}
                aria-label={isPlaying ? "Pause" : "Play"}
                className={`w-14 h-14 grid place-items-center shadow-md cursor-pointer disabled:opacity-40 transition-[border-radius,transform] duration-250 ease-[cubic-bezier(0.38,1.21,0.22,1)] hover:scale-105 active:scale-95 ${
                  isPlaying ? "rounded-[18px]" : "rounded-full"
                }`}
                style={{
                  backgroundColor: "var(--accent)",
                  color: "var(--on-accent)",
                }}
              >
                <Icon name={isPlaying ? "pause" : "play"} size={28} />
              </button>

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

            {/* Volume Row */}
            <div className="flex items-center gap-2 shrink-0 px-1">
              <button
                type="button"
                onClick={() => void toggleMute()}
                title={muted ? "Unmute" : "Mute"}
                aria-label={muted ? "Unmute" : "Mute"}
                className="m3-icon-btn w-8 h-8 rounded-full grid place-items-center cursor-pointer shrink-0"
                style={{ color: "var(--text-secondary)" }}
              >
                <Icon name={shownVolumePct === 0 ? "muted" : "volume"} size={18} />
              </button>
              <M3LinearWavyProgress
                value={effectiveVolume}
                enabled
                playing={false}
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
                className="w-[34px] text-right text-[11px] font-medium tabular-nums shrink-0"
                style={{ color: "var(--text-secondary)" }}
              >
                {shownVolumePct}%
              </span>
            </div>

            <div className="flex-1" />

            {/* Quick Actions Row */}
            <div
              className="flex items-center justify-between pt-2 border-t shrink-0"
              style={{ borderColor: "var(--outline)" }}
            >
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
                onClick={() => openDialog("sleepTimer")}
                title="Sleep Timer"
                aria-label="Sleep Timer"
                className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer"
                style={{ color: "var(--text-secondary)" }}
              >
                <Icon name="timer" size={20} />
              </button>
              <button
                type="button"
                onClick={() => setQueueDrawerOpen(!queueDrawerOpen)}
                title="Queue"
                aria-label="Queue"
                className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer"
                style={{ color: queueDrawerOpen ? "var(--accent)" : "var(--text-secondary)" }}
              >
                <Icon name="queue" size={20} />
              </button>
              <button
                type="button"
                disabled={!track}
                onClick={() => openFullPlayer("lyrics")}
                title="Lyrics"
                aria-label="Lyrics"
                className="m3-icon-btn w-9 h-9 rounded-full grid place-items-center cursor-pointer disabled:opacity-40"
                style={{ color: fullPlayerOpen ? "var(--accent)" : "var(--text-secondary)" }}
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
          </div>
        )}
      </div>
    </aside>
  );
}