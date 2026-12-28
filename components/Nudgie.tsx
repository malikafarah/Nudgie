// Nudgie, leaning into whatever is on its right.
export function Nudgie({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <g
        fill="none"
        stroke="#1d2a6b"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M30 84l-5 11h-8M56 84l3 11h9" />
        <path
          d="M12 84C6 48 24 20 52 20c22 0 31 18 30 40-1 13-5 24-9 24z"
          fill="#ffc02e"
          strokeWidth="5"
        />
        <path d="M46 30l12 4M76 30l-7 4" strokeWidth="5" />
      </g>
      <g fill="#1d2a6b">
        <ellipse cx="55" cy="44" rx="4.5" ry="6" />
        <ellipse cx="73" cy="43" rx="4" ry="6" />
      </g>
      {/* Arms: a thick outline with a thinner yellow line on top. */}
      <g fill="none" strokeLinecap="round">
        <path d="M66 63l26-7M64 76l28-2" stroke="#1d2a6b" strokeWidth="14" />
        <path d="M60 64.5l32-8.5M58 76.5l34-2.5" stroke="#ffc02e" strokeWidth="6" />
      </g>
    </svg>
  );
}
