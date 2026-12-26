import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { BouncingText, computeBounceOffset } from "../components/BouncingText";
import { PlayerBar, computeSmoothPositionMs } from "../components/PlayerBar";
import { Icon } from "../components/Icon";
import { StylePicker } from "../components/StylePicker";
import { WindowControls } from "../components/WindowControls";
import { usePlayerStore } from "../store/usePlayerStore";

describe("BouncingText regression", () => {
  it("keeps button/span unshrunk and overflow-visible so scrolling reveals full text", () => {
    const btnHtml = renderToStaticMarkup(
      <BouncingText text="Very Long Track Name That Must Scroll" onClick={() => {}} />
    );
    expect(btnHtml).toContain("shrink-0");
    expect(btnHtml).toContain("max-w-none");
    expect(btnHtml).toContain("overflow-visible");

    const spanHtml = renderToStaticMarkup(
      <BouncingText text="Very Long Artist Name" enabled={false} />
    );
    expect(spanHtml).toContain("shrink-0");
    expect(spanHtml).toContain("overflow-visible");
  });

  it("computes bounce offsets accurately across pause and slide phases", () => {
    expect(computeBounceOffset(0, 0)).toBe(0);
    expect(computeBounceOffset(500, 100)).toBe(0);
    expect(computeBounceOffset(1400 + 2083, 100)).toBeGreaterThan(40);
    expect(computeBounceOffset(1400 + 4167 + 200, 100)).toBeCloseTo(100, 1);
  });
});

describe("computeSmoothPositionMs regression", () => {
  it("stays fixed when paused and advances by playbackRate when playing", () => {
    expect(computeSmoothPositionMs(5000, 500, 1.5, 60000, false)).toBe(5000);
    expect(computeSmoothPositionMs(5000, 400, 1.0, 60000, true)).toBe(5400);
    expect(computeSmoothPositionMs(5000, 400, 1.5, 60000, true)).toBe(5600);
    expect(computeSmoothPositionMs(59800, 500, 1.0, 60000, true)).toBe(60000);
  });
});

describe("PlayerBar & WindowControls SSR regression", () => {
  it("renders full pill PlayerBar with em dash and equal 50/50 metadata wrappers", () => {
    const prevInitial = usePlayerStore.getInitialState;
    const prevState = usePlayerStore.getState();
    const nextState = {
      ...prevState,
      playback: {
        ...prevState.playback,
        currentTrack: {
          id: "t1",
          title: "After All These Years With A Very Long Title",
          artist: "Artist With A Long Name",
          album: "Album With A Long Name",
          path: "/music/t1.mp3",
          durationMs: 180000,
          artworkPath: null,
          accentColor: null,
          liked: false,
          playCount: 0,
          addedAt: 0,
          lastPlayedAt: null,
          fileSize: 0,
          modifiedAt: 0,
          genre: "",
          year: null,
          trackNum: null,
          discNum: null,
          albumArtist: "",
        },
      },
    };
    usePlayerStore.setState(nextState);
    usePlayerStore.getInitialState = () => nextState;
    let html = "";
    try {
      html = renderToStaticMarkup(<PlayerBar />);
    } finally {
      usePlayerStore.getInitialState = prevInitial;
      usePlayerStore.setState(prevState);
    }
    expect(html).toContain("rounded-full");
    expect(html).toContain("—");
    expect(html).toContain("max-w-[calc(50%-10px)]");
    expect(html).toContain("shrink-0");
    expect(html).toContain("w-9 h-9 mx-0.5");
  });

  it("renders WindowControls safely outside Tauri runtime", () => {
    expect(renderToStaticMarkup(<WindowControls />)).toBe("");
  });
});

describe("Appearance StylePicker & local palette icon", () => {
  it("renders local Google Material palette icon", () => {
    const html = renderToStaticMarkup(<Icon name="palette" size={20} />);
    expect(html).toContain('data-icon="palette"');
    expect(html).toContain("<path");
  });

  it("renders all 3 interface style cards with animated SVG previews", () => {
    const html = renderToStaticMarkup(<StylePicker />);
    expect(html).toContain("Default");
    expect(html).toContain("Google Material");
    expect(html).toContain("Neo Classic");
    expect(html).toContain("umi-style-ring");
    expect(html).toContain("umi-style-shimmer");
  });
});
