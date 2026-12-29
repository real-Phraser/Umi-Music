import { describe, expect, it } from "vitest";
import { isRtlText, shouldSnapClock } from "../components/lyrics/SpicyLyricsView";
import spicySource from "../components/lyrics/SpicyLyricsView.tsx?raw";
import miniSource from "../windows/MiniPlayer.tsx?raw";
import tokensSource from "../theme/tokens.css?raw";

describe("Lyrics sync, RTL & MiniPlayer regression", () => {
  it("detects RTL Persian/Arabic lyric lines cleanly", () => {
    expect(isRtlText("یه روز خوب میاد")).toBe(true);
    expect(isRtlText("After All These Years")).toBe(false);
  });

  it("snaps lyrics clock on seek, large drift, and backward loop", () => {
    expect(shouldSnapClock(100, 120000, 120000)).toBe(true);
    expect(shouldSnapClock(50000, 10000, 10000)).toBe(true);
    expect(shouldSnapClock(10120, 10000, 10050)).toBe(false);
  });

  it("uses offsetTop and container scrollTo without false onScroll user-lock", () => {
    expect(spicySource).not.toContain("onScroll={");
    expect(spicySource).toContain("onWheel={markUserScroll}");
    expect(spicySource).toContain("targetEl.offsetTop");
    expect(spicySource).toContain("containerRef.current.scrollTo");
  });

  it("eliminates MiniPlayer scrollbars and outer shadow", () => {
    expect(tokensSource).toContain("html.mini-player-window");
    expect(tokensSource).toContain("overflow: hidden !important");
    expect(miniSource).toContain("mini-player-window");
    expect(miniSource).not.toContain("0 8px 22px");
  });
});