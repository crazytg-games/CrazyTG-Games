interface JoystickLogoProps {
  className?: string;
}

export function JoystickLogo({ className = 'w-9 h-9' }: JoystickLogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="tgLogoFrame" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="55%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#f472b6" />
        </linearGradient>
        <radialGradient id="tgLogoBall" cx="0.35" cy="0.3" r="0.7">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#fb7185" />
          <stop offset="100%" stopColor="#be185d" />
        </radialGradient>
      </defs>
      <rect x="3" y="3" width="58" height="58" rx="15" fill="#0d1326" stroke="url(#tgLogoFrame)" strokeWidth="2.4" />
      <path
        d="M13 43C13 39.6863 15.6863 37 19 37H45C48.3137 37 51 39.6863 51 43V46.5C51 49.8137 48.3137 52.5 45 52.5H19C15.6863 52.5 13 49.8137 13 46.5V43Z"
        fill="#151f3b"
        stroke="#22d3ee"
        strokeWidth="2.2"
      />
      <ellipse cx="32" cy="37" rx="9.5" ry="3" fill="#090d1a" stroke="#38bdf8" strokeWidth="1.6" />
      <rect x="29.5" y="20" width="5" height="17" rx="2.5" fill="#e2e8f0" />
      <circle cx="32" cy="17.5" r="8.2" fill="url(#tgLogoBall)" stroke="#fda4af" strokeWidth="1.6" />
      <circle cx="29" cy="14.5" r="2.2" fill="#ffffff" fillOpacity="0.8" />
      <circle cx="43.5" cy="44.8" r="2.6" fill="#4ade80" />
      <circle cx="20.5" cy="44.8" r="2.6" fill="#facc15" />
    </svg>
  );
}
