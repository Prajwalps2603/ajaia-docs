/** Decoration for the desk banner: a stack of pages. */
export function DeskArt() {
  return (
    <svg className="desk-art" viewBox="20 8 222 180" aria-hidden="true">
      <g transform="rotate(-12 80 110)">
        <rect x="30" y="40" width="104" height="138" rx="9" fill="#fff" opacity=".7" />
        <path d="M46 66h40M46 84h48M46 102h34M46 120h48" stroke="#14251f" strokeOpacity=".16" strokeWidth="6" strokeLinecap="round" />
      </g>
      <g transform="rotate(12 180 110)">
        <rect x="126" y="40" width="104" height="138" rx="9" fill="#fff" opacity=".7" />
        <path d="M182 66h30M172 84h40M186 102h26M172 120h40" stroke="#14251f" strokeOpacity=".16" strokeWidth="6" strokeLinecap="round" />
      </g>
      <path d="M86 16h72l26 26v134a9 9 0 0 1-9 9H86a9 9 0 0 1-9-9V25a9 9 0 0 1 9-9z" fill="#fff" />
      <path d="M158 16l26 26h-19a7 7 0 0 1-7-7z" fill="#ffc53d" />
      <path d="M96 50h44" stroke="#14251f" strokeWidth="9" strokeLinecap="round" />
      <path d="M96 76h68M96 94h68M96 112h46" stroke="#d5e0db" strokeWidth="6" strokeLinecap="round" />
      <circle cx="108" cy="150" r="13" fill="#ff8a66" />
      <circle cx="129" cy="150" r="13" fill="#5fb4ff" />
      <circle cx="150" cy="150" r="13" fill="#5a2fd0" />
    </svg>
  );
}
