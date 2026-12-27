import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "../Icon";

const GAP = 4;
const LINEAR_AMPLITUDE = 3;
const CIRCULAR_WAVELENGTH = 18;

/** Closed radial-sine path around (c, c) adapted from M3 Expressive CircularProgressIndicatorTokens. */
export function wavyCirclePath(
  c: number,
  radius: number,
  amplitude: number,
  waves: number,
  phase = 0
): string {
  const steps = 240;
  let d = "";
  for (let i = 0; i <= steps; i += 1) {
    const t = (i / steps) * Math.PI * 2;
    const r = radius + amplitude * Math.sin(waves * t + phase);
    const x = c + r * Math.cos(t);
    const y = c + r * Math.sin(t);
    d += `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return `${d}Z`;
}

/**
 * Glitch-free M3 Expressive Play/Pause button.
 * Uses exact pixel borderRadius (size/2 <-> ~28%) with a smooth non-overshoot curve
 * so it never flashes sharp square corners mid-transition.
 */
export function M3PlayPauseButton({
  isPlaying,
  disabled = false,
  onClick,
  size = 56,
  iconSize = 26,
  backgroundColor = "var(--accent)",
  color = "var(--on-accent)",
  className = "",
  title,
}: {
  isPlaying: boolean;
  disabled?: boolean;
  onClick: () => void;
  size?: number;
  iconSize?: number;
  backgroundColor?: string;
  color?: string;
  className?: string;
  title?: string;
}) {
  const circleRadius = size / 2;
  const squircleRadius = Math.round(size * 0.28);
  const label = title ?? (isPlaying ? "Pause" : "Play");

  return (
    <button
      type="button"
      data-slot="m3-play-pause"
      disabled={disabled}
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`grid place-items-center shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-default shadow-sm hover:brightness-105 hover:scale-[1.04] active:scale-[0.94] ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: isPlaying ? squircleRadius : circleRadius,
        backgroundColor,
        color,
        transition:
          "border-radius 240ms cubic-bezier(0.2, 0, 0, 1), transform 180ms cubic-bezier(0.2, 0, 0, 1), filter 160ms ease, box-shadow 180ms ease",
      }}
    >
      <Icon name={isPlaying ? "pause" : "play"} size={iconSize} className="block" />
    </button>
  );
}

export interface M3CircularWavyProgressProps {
  value: number;
  size?: number;
  thickness?: number;
  amplitude?: number;
  wavelength?: number;
  playing?: boolean;
  activeColor?: string;
  trackColor?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export function M3CircularWavyProgress({
  value,
  size = 64,
  thickness = 4,
  amplitude = 2.1,
  wavelength = CIRCULAR_WAVELENGTH,
  playing = false,
  activeColor = "var(--accent)",
  trackColor = "color-mix(in srgb, var(--outline-strong) 45%, transparent)",
  className = "",
  style,
  children,
}: M3CircularWavyProgressProps) {
  const pct = Math.max(0, Math.min(100, (Number.isFinite(value) ? value : 0) * 100));
  const c = size / 2;
  const maxAmp = Math.max(0, amplitude);
  const radius = Math.max(4, c - thickness / 2 - maxAmp - 1);
  const circumference = 2 * Math.PI * radius;
  const waves = Math.max(5, Math.round(circumference / Math.max(8, wavelength)));
  const gap = ((GAP + thickness) / Math.max(1, circumference)) * 100;

  const [phase, setPhase] = useState(0);
  const [ampFactor, setAmpFactor] = useState(playing ? 1 : 0);

  useEffect(() => {
    const shouldWave = playing && pct > 0.5 && pct < 99.5;
    if (!shouldWave && ampFactor <= 0.01) {
      setAmpFactor(0);
      return;
    }

    let rafId = 0;
    let last = 0;
    let currentAmp = shouldWave ? Math.max(ampFactor, 0.02) : ampFactor;
    let currentPhase = phase;

    const tick = (now: number) => {
      const dt = last === 0 ? 0 : Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      const target = shouldWave ? 1 : 0;
      currentAmp += (target - currentAmp) * Math.min(1, dt * 8);
      if (Math.abs(target - currentAmp) < 0.01) currentAmp = target;
      if (shouldWave || currentAmp > 0.01) currentPhase += dt * 3.1;

      setAmpFactor(currentAmp);
      setPhase(currentPhase);

      if (shouldWave || currentAmp > 0.01) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, pct > 0.5 && pct < 99.5]);

  const effectiveAmp = maxAmp * ampFactor;
  const activePath =
    effectiveAmp > 0.02 ? wavyCirclePath(c, radius, effectiveAmp, waves, phase) : undefined;

  const trackDash = Math.max(0, 100 - pct - (pct > 0 ? gap * 2 : 0));
  const trackOffset = pct > 0 ? -(pct + gap) : 0;

  return (
    <div
      data-slot="m3-circular-wavy-progress"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className={`relative inline-grid shrink-0 place-items-center ${className}`}
      style={{ width: size, height: size, ...style }}
    >
      <svg
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
        className="absolute inset-0 size-full -rotate-90 pointer-events-none"
      >
        {pct < 100 && trackDash > 0.1 && (
          <circle
            cx={c}
            cy={c}
            r={radius}
            pathLength={100}
            fill="none"
            stroke={trackColor}
            strokeWidth={thickness}
            strokeLinecap="round"
            strokeDasharray={`${trackDash} 100`}
            strokeDashoffset={trackOffset}
          />
        )}
        {pct > 0 &&
          (activePath ? (
            <path
              d={activePath}
              pathLength={100}
              fill="none"
              stroke={activeColor}
              strokeWidth={thickness}
              strokeLinecap="round"
              strokeDasharray={`${pct} 100`}
            />
          ) : (
            <circle
              cx={c}
              cy={c}
              r={radius}
              pathLength={100}
              fill="none"
              stroke={activeColor}
              strokeWidth={thickness}
              strokeLinecap="round"
              strokeDasharray={`${pct} 100`}
            />
          ))}
      </svg>
      <div className="relative z-10 flex items-center justify-center">{children}</div>
    </div>
  );
}

function waveMaskStyle(wavelength: number, thickness: number, amplitude: number): CSSProperties {
  const h = thickness + amplitude * 2;
  const mid = h / 2;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${wavelength}' height='${h}' viewBox='0 0 ${wavelength} ${h}'><path d='M0 ${mid}Q${wavelength / 4} ${mid - amplitude * 2} ${wavelength / 2} ${mid}T${wavelength} ${mid}' fill='none' stroke='black' stroke-width='${thickness}' stroke-linecap='round'/></svg>`;
  const url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  return {
    height: h,
    maskImage: url,
    WebkitMaskImage: url,
    maskRepeat: "repeat-x",
    WebkitMaskRepeat: "repeat-x",
    maskSize: `${wavelength}px ${h}px`,
    WebkitMaskSize: `${wavelength}px ${h}px`,
    ["--md-wavelength" as string]: `${wavelength}px`,
  };
}

export interface M3LinearWavyProgressProps {
  value: number;
  enabled: boolean;
  playing?: boolean;
  wavy?: boolean;
  thickness?: number;
  label?: string;
  formatTooltip?: (fraction: number) => string;
  onPreview?: (fraction: number | null) => void;
  onCommit: (fraction: number) => void;
  className?: string;
}

export function M3LinearWavyProgress({
  value,
  enabled,
  playing = false,
  wavy = false,
  thickness = 4,
  label = "Playback position",
  formatTooltip,
  onPreview,
  onCommit,
  className = "",
}: M3LinearWavyProgressProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [hoverFraction, setHoverFraction] = useState<number | null>(null);
  const [localFraction, setLocalFraction] = useState(0);

  const computeFraction = useCallback((clientX: number) => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
  }, []);

  const fraction = Math.max(0, Math.min(1, dragging ? localFraction : value));
  const pct = fraction * 100;
  const waving = wavy && playing && pct > 8 && pct < 96 && !dragging;
  const height = waving ? thickness + LINEAR_AMPLITUDE * 2 : Math.max(thickness, 4);
  const expanded = enabled && (dragging || hovered);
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
      aria-valuenow={Math.round(pct)}
      onPointerEnter={(e) => {
        if (!enabled) return;
        setHovered(true);
        setHoverFraction(computeFraction(e.clientX));
      }}
      onPointerLeave={() => {
        if (!dragging) {
          setHovered(false);
          setHoverFraction(null);
        }
      }}
      onPointerDown={(e) => {
        if (!enabled) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const f = computeFraction(e.clientX);
        setDragging(true);
        setLocalFraction(f);
        setHoverFraction(f);
        onPreview?.(f);
      }}
      onPointerMove={(e) => {
        if (!enabled) return;
        const f = computeFraction(e.clientX);
        setHoverFraction(f);
        if (!dragging) return;
        setLocalFraction(f);
        onPreview?.(f);
      }}
      onPointerUp={(e) => {
        if (!dragging) return;
        const f = computeFraction(e.clientX);
        setDragging(false);
        onPreview?.(null);
        onCommit(f);
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      }}
      onPointerCancel={() => {
        setDragging(false);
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
      className={`relative h-6 px-1.5 rounded-full flex items-center select-none outline-none touch-none transition-colors duration-150 ${
        enabled
          ? "cursor-pointer hover:bg-[var(--surface-variant)]"
          : "opacity-40 cursor-default"
      } ${className}`}
    >
      <div className="relative flex w-full items-center rounded-full" style={{ height }}>
        <div
          data-slot="progress-indicator"
          className={`shrink-0 ${waving ? "umi-md-wave-travel" : "rounded-full"}`}
          style={{
            flexBasis: `${pct}%`,
            backgroundColor: "var(--accent)",
            ...(waving ? waveMaskStyle(36, thickness, LINEAR_AMPLITUDE) : { height: thickness }),
          }}
        />
        {pct < 100 && (
          <div
            data-slot="progress-track"
            className="relative min-w-0 flex-1 rounded-full"
            style={{
              height: thickness,
              marginLeft: pct > 0 ? GAP : 0,
              backgroundColor: "color-mix(in srgb, var(--outline-strong) 45%, transparent)",
            }}
          >
            <span
              className="absolute top-1/2 right-0 -translate-y-1/2 rounded-full"
              style={{
                width: thickness,
                height: thickness,
                backgroundColor: "var(--accent)",
              }}
            />
          </div>
        )}

        <div
          className="absolute top-1/2 rounded-full pointer-events-none shadow-sm"
          style={{
            left: `${pct}%`,
            width: expanded ? 12 : 0,
            height: expanded ? 12 : 0,
            backgroundColor: "var(--accent)",
            transform: "translate(-50%, -50%)",
            transition: "width 140ms cubic-bezier(0.2, 0, 0, 1), height 140ms cubic-bezier(0.2, 0, 0, 1)",
          }}
        />

        {tooltipText && tooltipFraction !== null && (
          <div
            className="absolute bottom-full mb-2 px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums whitespace-nowrap pointer-events-none shadow-lg z-40"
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