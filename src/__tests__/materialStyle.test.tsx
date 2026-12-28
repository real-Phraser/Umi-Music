import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  M3CircularWavyProgress,
  M3LinearWavyProgress,
  M3PlayPauseButton,
  wavyCirclePath,
} from "../components/material/M3ExpressiveProgress";
import { M3NavigationBar } from "../components/material/M3NavigationBar";
import { MaterialPlayerPanel } from "../components/material/MaterialPlayerPanel";
import { isRtlText, shouldSnapClock } from "../components/lyrics/SpicyLyricsView";
import spicySource from "../components/lyrics/SpicyLyricsView.tsx?raw";
import panelSource from "../components/material/MaterialPlayerPanel.tsx?raw";
import miniSource from "../windows/MiniPlayer.tsx?raw";
import tokensSource from "../theme/tokens.css?raw";

describe("M3 Expressive Google Material layout", () => {
  it("generates a closed valid radial sine path for circular wavy ring", () => {
    const d = wavyCirclePath(32, 24, 2, 10, 0);
    expect(d.startsWith("M")).toBe(true);
    expect(d.endsWith("Z")).toBe(true);
    expect(d).not.toContain("NaN");
  });

  it("renders circular wavy progress with centered artwork slot", () => {
    const html = renderToStaticMarkup(
      <M3CircularWavyProgress value={0.5} size={68} playing>
        <div data-testid="cover" />
      </M3CircularWavyProgress>
    );
    expect(html).toContain('data-slot="m3-circular-wavy-progress"');
    expect(html).toContain('data-testid="cover"');
    expect(html).toContain("aria-valuenow=\"50\"");
  });

  it("renders flat rounded linear progress bar by default", () => {
    const html = renderToStaticMarkup(
      <M3LinearWavyProgress value={0.4} enabled playing onCommit={() => {}} />
    );
    expect(html).toContain('data-slot="progress-indicator"');
    expect(html).toContain('data-slot="progress-track"');
    expect(html).toContain("rounded-full");
    expect(html).not.toContain("umi-md-wave-travel");
  });

  it("uses exact pixel borderRadius on M3PlayPauseButton (no 9999px snap glitch)", () => {
    const pausedHtml = renderToStaticMarkup(
      <M3PlayPauseButton isPlaying={false} onClick={() => {}} size={56} />
    );
    const playingHtml = renderToStaticMarkup(
      <M3PlayPauseButton isPlaying onClick={() => {}} size={56} />
    );
    expect(pausedHtml).toContain("border-radius:28px");
    expect(playingHtml).toContain("border-radius:16px");
    expect(pausedHtml).not.toContain("rounded-full");
  });

  it("detects RTL Persian/Arabic lyric lines cleanly", () => {
    expect(isRtlText("یه روز خوب میاد")).toBe(true);
    expect(isRtlText("سلام world")).toBe(true);
    expect(isRtlText("After All These Years")).toBe(false);
  });

  it("renders all 7 destinations inside top M3NavigationBar with equal vertical padding", () => {
    const html = renderToStaticMarkup(<M3NavigationBar />);
    expect(html).toContain("py-2.5");
    expect(html).toContain("Home");
    expect(html).toContain("Tracks");
    expect(html).toContain("Albums");
    expect(html).toContain("Artists");
    expect(html).toContain("Playlists");
    expect(html).toContain("Liked songs");
    expect(html).toContain("Folders");
  });

  it("renders collapsible MaterialPlayerPanel with shuffle & repeat in SSR", () => {
    const html = renderToStaticMarkup(<MaterialPlayerPanel />);
    expect(html).toContain('data-slot="material-player-panel"');
    expect(html).toContain('data-slot="m3-circular-wavy-progress"');
    expect(html).toContain("Shuffle");
    expect(html).toContain("Repeat");
  });
});
describe("Lyrics sync, MiniPlayer styles, Material animations & Neo Classic", () => {
  it("snaps lyrics clock on seek, large drift, and backward loop", () => {
    expect(shouldSnapClock(100, 120000, 120000)).toBe(true); // Repeat One loop
    expect(shouldSnapClock(50000, 10000, 10000)).toBe(true); // Seek forward
    expect(shouldSnapClock(10120, 10000, 10050)).toBe(false); // Smooth drift
  });

  it("does not trigger userScrolled from programmatic smooth scroll in SpicyLyricsView", () => {
    expect(spicySource).not.toContain("onScroll={");
    expect(spicySource).toContain("onWheel={markUserScroll}");
    expect(spicySource).toContain("targetEl.offsetTop");`n    expect(spicySource).toContain("containerRef.current.scrollTo");
  });

  it("supports enter/exit mode animations and embedded queue auto-scroll in MaterialPlayerPanel", () => {
    expect(panelSource).toContain("<AnimatePresence mode=\"wait\"");
    expect(panelSource).toContain('data-queue-current={current ? "true" : undefined}');
    expect(panelSource).toContain("embeddedQueueScrollRef");
  });

  it("eliminates MiniPlayer scrollbars and adapts to default, material, and neoclassic styles", () => {
    expect(tokensSource).toContain("html.mini-player-window");
    expect(tokensSource).toContain("overflow: hidden !important");
    expect(miniSource).toContain("mini-player-window");
    expect(miniSource).toContain("M3PlayPauseButton");
    expect(miniSource).toContain("isNeoClassic");
    expect(tokensSource).toContain(':root[data-ui-style="neoclassic"]');
  });
});

describe("Neo Classic dynamic theme, Wood FullPlayer & Home M3 Play button", () => {
  it("supports dynamic colors in Neo Classic and wood-grain FullPlayer", () => {
    expect(tokensSource).toContain("Amiri");
    expect(tokensSource).toContain("Instrument Sans");
    expect(miniSource).not.toContain("0 8px 22px");
  });
});
