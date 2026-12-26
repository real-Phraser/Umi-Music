import { useEffect, useState } from "react";

export type UiStyleId = "default" | "material" | "neoclassic";

export const UI_STYLE_STORAGE_KEY = "umi_ui_style";
export const UI_STYLE_EVENT = "umi:ui-style";

export interface UiStyleOption {
  id: UiStyleId;
  name: string;
  description: string;
}

export const UI_STYLE_OPTIONS: UiStyleOption[] = [
  {
    id: "default",
    name: "Default",
    description: "Classic sidebar with floating pill player bar",
  },
  {
    id: "material",
    name: "Google Material",
    description: "Top navigation & collapsible right ring player",
  },
  {
    id: "neoclassic",
    name: "Neo Classic",
    description: "Ornate palace borders with classic serif feel",
  },
];

function isValidStyle(value: string | null): value is UiStyleId {
  return value === "default" || value === "material" || value === "neoclassic";
}

export function getStoredUiStyle(): UiStyleId {
  try {
    const raw = localStorage.getItem(UI_STYLE_STORAGE_KEY);
    return isValidStyle(raw) ? raw : "default";
  } catch {
    return "default";
  }
}

export function applyUiStyleAttribute(style: UiStyleId) {
  if (typeof document !== "undefined") {
    document.documentElement.dataset.uiStyle = style;
  }
}

export function setStoredUiStyle(style: UiStyleId) {
  try {
    localStorage.setItem(UI_STYLE_STORAGE_KEY, style);
  } catch {
    // ignore storage failures
  }
  applyUiStyleAttribute(style);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<UiStyleId>(UI_STYLE_EVENT, { detail: style }));
  }
}

if (typeof document !== "undefined") {
  applyUiStyleAttribute(getStoredUiStyle());
}

export function useUiStyle(): UiStyleId {
  const [style, setStyle] = useState<UiStyleId>(getStoredUiStyle);

  useEffect(() => {
    applyUiStyleAttribute(style);
    const onCustom = (ev: Event) => {
      const next = (ev as CustomEvent<UiStyleId>).detail;
      if (isValidStyle(next)) setStyle(next);
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === UI_STYLE_STORAGE_KEY && isValidStyle(ev.newValue)) {
        setStyle(ev.newValue);
      }
    };
    window.addEventListener(UI_STYLE_EVENT, onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(UI_STYLE_EVENT, onCustom);
      window.removeEventListener("storage", onStorage);
    };
  }, [style]);

  return style;
}