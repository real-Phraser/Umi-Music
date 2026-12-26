import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  M3CircularWavyProgress,
  M3LinearWavyProgress,
  wavyCirclePath,
} from "../components/material/M3ExpressiveProgress";
import { M3NavigationBar } from "../components/material/M3NavigationBar";
import { MaterialPlayerPanel } from "../components/material/MaterialPlayerPanel";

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

  it("renders linear wavy seek bar with stop indicator", () => {
    const html = renderToStaticMarkup(
      <M3LinearWavyProgress value={0.4} enabled playing onCommit={() => {}} />
    );
    expect(html).toContain('data-slot="progress-indicator"');
    expect(html).toContain('data-slot="progress-track"');
    expect(html).toContain("umi-md-wave-travel");
  });

  it("renders all 7 destinations inside top M3NavigationBar", () => {
    const html = renderToStaticMarkup(<M3NavigationBar />);
    expect(html).toContain("Home");
    expect(html).toContain("Tracks");
    expect(html).toContain("Albums");
    expect(html).toContain("Artists");
    expect(html).toContain("Playlists");
    expect(html).toContain("Liked songs");
    expect(html).toContain("Folders");
  });

  it("renders collapsible MaterialPlayerPanel cleanly in SSR", () => {
    const html = renderToStaticMarkup(<MaterialPlayerPanel />);
    expect(html).toContain('data-slot="material-player-panel"');
    expect(html).toContain('data-slot="m3-circular-wavy-progress"');
  });
});