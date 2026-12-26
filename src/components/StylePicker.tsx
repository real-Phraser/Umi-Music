import {
  setStoredUiStyle,
  UI_STYLE_OPTIONS,
  useUiStyle,
  type UiStyleId,
} from "../theme/uiStyle";

function DefaultStylePreview() {
  return (
    <svg
      viewBox="0 0 220 120"
      className="w-full h-full block"
      aria-hidden="true"
    >
      <rect width="220" height="120" rx="12" fill="var(--surface-0)" />
      {/* Top header */}
      <rect x="12" y="10" width="44" height="7" rx="3.5" fill="var(--text-primary)" opacity="0.82" />
      <circle cx="192" cy="13.5" r="5" fill="var(--accent-container)" />
      <circle cx="206" cy="13.5" r="5" fill="var(--accent-container)" />

      {/* Sidebar */}
      <rect x="12" y="25" width="38" height="58" rx="8" fill="var(--surface-1)" />
      <rect
        x="16"
        y="31"
        width="30"
        height="9"
        rx="4.5"
        fill="var(--accent-container)"
        className="umi-style-pill"
      />
      <rect x="18" y="46" width="24" height="5" rx="2.5" fill="var(--text-muted)" opacity="0.5" />
      <rect x="18" y="56" width="20" height="5" rx="2.5" fill="var(--text-muted)" opacity="0.4" />
      <rect x="18" y="66" width="26" height="5" rx="2.5" fill="var(--text-muted)" opacity="0.4" />

      {/* Content cards */}
      <rect x="58" y="25" width="150" height="24" rx="8" fill="var(--surface-1)" />
      <rect x="64" y="30" width="14" height="14" rx="4" fill="var(--accent)" opacity="0.85" />
      <rect x="84" y="32" width="52" height="5" rx="2.5" fill="var(--text-primary)" opacity="0.7" />
      <rect x="84" y="40" width="34" height="3.5" rx="1.75" fill="var(--text-muted)" opacity="0.55" />
      <circle cx="194" cy="37" r="6" fill="var(--accent)" />

      <rect x="58" y="55" width="46" height="28" rx="7" fill="var(--surface-1)" />
      <rect x="110" y="55" width="46" height="28" rx="7" fill="var(--surface-1)" />
      <rect x="162" y="55" width="46" height="28" rx="7" fill="var(--surface-1)" />
      <rect x="64" y="60" width="34" height="14" rx="4" fill="var(--secondary)" opacity="0.5" />
      <rect x="116" y="60" width="34" height="14" rx="4" fill="var(--accent)" opacity="0.55" />
      <rect x="168" y="60" width="34" height="14" rx="4" fill="var(--accent-container)" />

      {/* Floating pill PlayerBar */}
      <rect
        x="16"
        y="90"
        width="188"
        height="22"
        rx="11"
        fill="var(--surface-2)"
        stroke="var(--outline)"
        strokeWidth="1"
      />
      <rect x="23" y="95" width="12" height="12" rx="4" fill="var(--accent)" opacity="0.85" />
      <rect x="40" y="97" width="34" height="3.5" rx="1.75" fill="var(--text-primary)" opacity="0.75" />
      <rect x="40" y="103" width="22" height="2.5" rx="1.25" fill="var(--text-muted)" opacity="0.5" />
      <circle cx="110" cy="98" r="5" fill="var(--accent)" />
      <rect x="82" y="106" width="56" height="2.5" rx="1.25" fill="var(--outline-strong)" opacity="0.5" />
      <rect
        x="82"
        y="106"
        width="34"
        height="2.5"
        rx="1.25"
        fill="var(--accent)"
        className="umi-style-bar"
      />
      <circle cx="176" cy="101" r="2.5" fill="var(--text-muted)" opacity="0.6" />
      <circle cx="188" cy="101" r="2.5" fill="var(--text-muted)" opacity="0.6" />
    </svg>
  );
}

function MaterialStylePreview() {
  return (
    <svg
      viewBox="0 0 220 120"
      className="w-full h-full block"
      aria-hidden="true"
    >
      <rect width="220" height="120" rx="12" fill="var(--surface-0)" />

      {/* Top horizontal nav pills */}
      <rect x="12" y="10" width="28" height="11" rx="5.5" fill="var(--accent)" className="umi-style-pill" />
      <rect x="44" y="10" width="26" height="11" rx="5.5" fill="var(--surface-2)" />
      <rect x="74" y="10" width="26" height="11" rx="5.5" fill="var(--surface-2)" />
      <rect x="104" y="10" width="24" height="11" rx="5.5" fill="var(--surface-2)" />
      <rect x="132" y="10" width="26" height="11" rx="5.5" fill="var(--surface-2)" />

      {/* Vertical content area on left */}
      <rect x="12" y="29" width="146" height="24" rx="10" fill="var(--surface-1)" />
      <rect x="19" y="34" width="14" height="14" rx="5" fill="var(--secondary)" opacity="0.8" />
      <rect x="39" y="36" width="60" height="5" rx="2.5" fill="var(--text-primary)" opacity="0.72" />
      <rect x="39" y="43" width="38" height="3.5" rx="1.75" fill="var(--text-muted)" opacity="0.55" />

      <rect x="12" y="59" width="146" height="22" rx="9" fill="var(--surface-1)" />
      <rect x="19" y="64" width="12" height="12" rx="4" fill="var(--accent-container)" />
      <rect x="37" y="68" width="70" height="4" rx="2" fill="var(--text-secondary)" opacity="0.6" />

      <rect x="12" y="87" width="146" height="22" rx="9" fill="var(--surface-1)" />
      <rect x="19" y="92" width="12" height="12" rx="4" fill="var(--accent)" opacity="0.45" />
      <rect x="37" y="96" width="54" height="4" rx="2" fill="var(--text-secondary)" opacity="0.5" />

      {/* Right collapsible rail player with circular Google Play-style ring */}
      <rect x="166" y="10" width="42" height="100" rx="18" fill="var(--surface-2)" />
      {/* Ring track + animated progress arc */}
      <circle
        cx="187"
        cy="34"
        r="15"
        fill="none"
        stroke="var(--outline)"
        strokeWidth="3"
        opacity="0.55"
      />
      <circle
        cx="187"
        cy="34"
        r="15"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="94.25"
        strokeDashoffset="28"
        transform="rotate(-90 187 34)"
        className="umi-style-ring"
      />
      <circle cx="187" cy="34" r="10.5" fill="var(--accent-container)" />
      <circle cx="187" cy="34" r="5" fill="var(--accent)" />

      {/* Vertically stacked controls underneath */}
      <circle cx="187" cy="64" r="7" fill="var(--accent)" />
      <circle cx="187" cy="80" r="4.5" fill="var(--text-secondary)" opacity="0.65" />
      <circle cx="187" cy="93" r="4.5" fill="var(--text-secondary)" opacity="0.5" />
      <rect x="179" y="102" width="16" height="3" rx="1.5" fill="var(--text-muted)" opacity="0.45" />
    </svg>
  );
}

function NeoClassicStylePreview() {
  return (
    <svg
      viewBox="0 0 220 120"
      className="w-full h-full block"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="umiNeoGold" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#9A7632" />
          <stop offset="50%" stopColor="#E6C97A" />
          <stop offset="100%" stopColor="#9A7632" />
        </linearGradient>
      </defs>
      {/* Rich palace velvet background */}
      <rect width="220" height="120" rx="10" fill="#181115" />
      {/* Double-line antique gold border */}
      <rect
        x="6"
        y="6"
        width="208"
        height="108"
        rx="6"
        fill="none"
        stroke="url(#umiNeoGold)"
        strokeWidth="1.2"
        className="umi-style-shimmer"
      />
      <rect
        x="10"
        y="10"
        width="200"
        height="100"
        rx="4"
        fill="none"
        stroke="#C7A252"
        strokeWidth="0.6"
        opacity="0.6"
      />
      {/* Corner diamonds */}
      <rect x="8.5" y="8.5" width="3.5" height="3.5" fill="#E6C97A" transform="rotate(45 10.25 10.25)" />
      <rect x="208" y="8.5" width="3.5" height="3.5" fill="#E6C97A" transform="rotate(45 209.75 10.25)" />
      <rect x="8.5" y="108" width="3.5" height="3.5" fill="#E6C97A" transform="rotate(45 10.25 109.75)" />
      <rect x="208" y="108" width="3.5" height="3.5" fill="#E6C97A" transform="rotate(45 209.75 109.75)" />

      {/* Ornate classic header */}
      <text
        x="22"
        y="28"
        fill="#F4E8CC"
        fontSize="11"
        fontFamily="Georgia, serif"
        fontWeight="bold"
        letterSpacing="1.2"
      >
        UMI
      </text>
      <line x1="56" y1="24" x2="176" y2="24" stroke="#C7A252" strokeWidth="0.6" opacity="0.55" />
      <circle cx="192" cy="24" r="4.5" fill="none" stroke="#E6C97A" strokeWidth="0.9" />

      {/* Left classic panel */}
      <rect x="18" y="34" width="38" height="49" rx="2" fill="#24191F" stroke="#7E612B" strokeWidth="0.7" />
      <rect x="23" y="41" width="28" height="4" rx="1" fill="#D4AF37" opacity="0.85" />
      <rect x="23" y="50" width="22" height="3" rx="1" fill="#E7D8BA" opacity="0.45" />
      <rect x="23" y="58" width="25" height="3" rx="1" fill="#E7D8BA" opacity="0.4" />
      <rect x="23" y="66" width="20" height="3" rx="1" fill="#E7D8BA" opacity="0.35" />

      {/* Right framed album cards */}
      <rect x="64" y="34" width="44" height="49" rx="2" fill="#24191F" stroke="#7E612B" strokeWidth="0.7" />
      <rect x="69" y="39" width="34" height="28" rx="1" fill="#4A1E2D" stroke="#C7A252" strokeWidth="0.5" />
      <rect x="71" y="72" width="30" height="3" rx="1" fill="#F4E8CC" opacity="0.7" />

      <rect x="114" y="34" width="44" height="49" rx="2" fill="#24191F" stroke="#7E612B" strokeWidth="0.7" />
      <rect x="119" y="39" width="34" height="28" rx="1" fill="#1E352F" stroke="#C7A252" strokeWidth="0.5" />
      <rect x="121" y="72" width="26" height="3" rx="1" fill="#F4E8CC" opacity="0.7" />

      <rect x="164" y="34" width="38" height="49" rx="2" fill="#24191F" stroke="#7E612B" strokeWidth="0.7" />
      <rect x="169" y="39" width="28" height="28" rx="1" fill="#2A223D" stroke="#C7A252" strokeWidth="0.5" />
      <rect x="171" y="72" width="22" height="3" rx="1" fill="#F4E8CC" opacity="0.7" />

      {/* Classic gilded footer bar */}
      <rect x="18" y="89" width="184" height="15" rx="2" fill="#22161C" stroke="#C7A252" strokeWidth="0.8" />
      <rect x="25" y="95" width="40" height="3" rx="1" fill="#F4E8CC" opacity="0.7" />
      <rect x="78" y="95.5" width="90" height="2" rx="1" fill="#4E3A20" />
      <rect
        x="78"
        y="95.5"
        width="54"
        height="2"
        rx="1"
        fill="url(#umiNeoGold)"
        className="umi-style-bar"
      />
      <circle cx="186" cy="96.5" r="4.2" fill="#D4AF37" />
    </svg>
  );
}

function renderPreview(id: UiStyleId) {
  if (id === "material") return <MaterialStylePreview />;
  if (id === "neoclassic") return <NeoClassicStylePreview />;
  return <DefaultStylePreview />;
}

export function StylePicker() {
  const activeStyle = useUiStyle();

  return (
    <div className="space-y-2.5">
      <div className="text-base font-bold">Interface Style</div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {UI_STYLE_OPTIONS.map((opt) => {
          const selected = activeStyle === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStoredUiStyle(opt.id)}
              aria-pressed={selected}
              className="group text-left rounded-[20px] p-3 flex flex-col gap-2.5 cursor-pointer transition-[transform,box-shadow,border-color,background-color] duration-200 hover:-translate-y-0.5"
              style={{
                backgroundColor: selected
                  ? "color-mix(in srgb, var(--accent-container) 55%, var(--surface-2))"
                  : "var(--surface-2)",
                border: selected
                  ? "1.5px solid var(--accent)"
                  : "1px solid var(--outline)",
                boxShadow: selected
                  ? "0 6px 18px rgba(0, 0, 0, 0.22)"
                  : "0 2px 6px rgba(0, 0, 0, 0.08)",
              }}
            >
              <div
                className="w-full aspect-[220/120] rounded-[12px] overflow-hidden"
                style={{
                  boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--outline) 50%, transparent)",
                }}
              >
                {renderPreview(opt.id)}
              </div>
              <div className="flex items-start justify-between gap-2 px-0.5">
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{opt.name}</div>
                  <div
                    className="text-[11px] leading-[15px] mt-0.5"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {opt.description}
                  </div>
                </div>
                {selected && (
                  <span
                    className="w-5 h-5 rounded-full grid place-items-center shrink-0 mt-0.5"
                    style={{
                      backgroundColor: "var(--accent)",
                      color: "var(--on-accent)",
                    }}
                  >
                    <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 8.5l3.2 3.2L13 5" />
                    </svg>
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}