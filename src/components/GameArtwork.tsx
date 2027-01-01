export function CrazyBirdHeroArt() {
  return (
    <svg
      viewBox="0 0 640 420"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full object-cover"
      role="img"
      aria-label="Crazy Bird soaring through neon daylight and cosmic realms"
    >
      <defs>
        <linearGradient id="cbSky" x1="0" y1="0" x2="640" y2="420" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#091532" />
          <stop offset="48%" stopColor="#172554" />
          <stop offset="100%" stopColor="#082f49" />
        </linearGradient>
        <radialGradient id="cbMoon" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cbPipe" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0e7490" />
          <stop offset="50%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#155e75" />
        </linearGradient>
        <linearGradient id="cbPipePink" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#701a75" />
          <stop offset="50%" stopColor="#e879f9" />
          <stop offset="100%" stopColor="#581c87" />
        </linearGradient>
        <radialGradient id="cbShield" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.04" />
          <stop offset="78%" stopColor="#22d3ee" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cbBirdBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>

      <rect width="640" height="420" fill="url(#cbSky)" />
      <circle cx="470" cy="145" r="190" fill="url(#cbMoon)" />

      {/* Stars & cosmic specks */}
      {[
        [68, 54, 2.2], [134, 90, 1.5], [218, 46, 2.5], [312, 78, 1.8],
        [418, 42, 2.2], [534, 66, 2.8], [588, 128, 1.6], [96, 174, 1.6],
        [278, 148, 1.4], [552, 212, 2], [44, 260, 1.8]
      ].map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill="#e0f2fe" fillOpacity={0.75} />
      ))}

      {/* Distant ringed planet (Deep Space realm nod) */}
      <circle cx="525" cy="86" r="24" fill="#8b5cf6" fillOpacity="0.55" />
      <ellipse cx="525" cy="86" rx="44" ry="10" transform="rotate(-18 525 86)" stroke="#f0abfc" strokeWidth="2.5" strokeOpacity="0.7" />

      {/* Horizon skyline */}
      <path d="M0 320L95 255L188 320L300 245L420 320L528 262L640 320V370H0V320Z" fill="#0b132b" fillOpacity="0.7" />

      {/* Glowing Pipe 1 */}
      <rect x="115" y="0" width="54" height="122" fill="url(#cbPipe)" stroke="#67e8f9" strokeWidth="2.2" />
      <rect x="109" y="106" width="66" height="22" rx="4" fill="url(#cbPipe)" stroke="#a5f3fc" strokeWidth="2.2" />
      <rect x="115" y="255" width="54" height="115" fill="url(#cbPipe)" stroke="#67e8f9" strokeWidth="2.2" />
      <rect x="109" y="255" width="66" height="22" rx="4" fill="url(#cbPipe)" stroke="#a5f3fc" strokeWidth="2.2" />

      {/* Glowing Pipe 2 */}
      <rect x="445" y="0" width="54" height="92" fill="url(#cbPipePink)" stroke="#f0abfc" strokeWidth="2.2" />
      <rect x="439" y="76" width="66" height="22" rx="4" fill="url(#cbPipePink)" stroke="#f5d0fe" strokeWidth="2.2" />
      <rect x="445" y="242" width="54" height="128" fill="url(#cbPipePink)" stroke="#f0abfc" strokeWidth="2.2" />
      <rect x="439" y="242" width="66" height="22" rx="4" fill="url(#cbPipePink)" stroke="#f5d0fe" strokeWidth="2.2" />

      {/* Collectible Gold Coins */}
      {[
        [205, 192],
        [395, 174],
        [472, 168],
      ].map(([cx, cy], idx) => (
        <g key={idx} transform={`translate(${cx}, ${cy})`}>
          <circle r="15" fill="#b45309" />
          <circle r="13" fill="#facc15" stroke="#fef08a" strokeWidth="1.6" />
          <text x="0" y="5" textAnchor="middle" fill="#92400e" fontSize="14" fontWeight="900">★</text>
        </g>
      ))}

      {/* Frost Crystal Collectible */}
      <g transform="translate(556, 206)">
        <circle r="20" fill="#22d3ee" fillOpacity="0.2" />
        <polygon points="0,-15 4,-4 15,0 4,4 0,15 -4,4 -15,0 -4,-4" fill="#a5f3fc" stroke="#ecfeff" strokeWidth="1.8" />
      </g>

      {/* Speed Feather Trail */}
      <path d="M180 198C215 190 245 182 278 186" stroke="#fde047" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.65" />
      <path d="M196 214C228 206 254 202 280 202" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.6" />

      {/* Crazy Bird + Shield Dome */}
      <g transform="translate(310, 184) rotate(-8)">
        <circle r="58" fill="url(#cbShield)" />
        <circle r="52" stroke="#22d3ee" strokeWidth="2.2" strokeDasharray="8 6" strokeOpacity="0.85" />
        {/* Crown */}
        <path d="M-12 -24L-14 -40L-5 -31L0 -42L5 -31L14 -40L12 -24Z" fill="#fbbf24" stroke="#92400e" strokeWidth="1.8" />
        {/* Body */}
        <ellipse cx="0" cy="0" rx="28" ry="25" fill="url(#cbBirdBody)" stroke="#0f172a" strokeWidth="2.5" />
        {/* Wing */}
        <path d="M-22 2C-22 -10 -4 -14 4 -2C4 10 -12 16 -22 2Z" fill="#fef08a" stroke="#b45309" strokeWidth="1.8" />
        {/* Eye */}
        <ellipse cx="13" cy="-8" rx="8.5" ry="9.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
        <circle cx="15.5" cy="-7.5" r="4" fill="#0f172a" />
        <circle cx="16.8" cy="-9" r="1.5" fill="#ffffff" />
        {/* Beak */}
        <path d="M21 -3L38 3L22 11Z" fill="#f97316" stroke="#7c2d12" strokeWidth="1.8" />
      </g>

      {/* Striped Arcade Ground */}
      <rect x="0" y="366" width="640" height="54" fill="#1e293b" />
      <rect x="0" y="366" width="640" height="10" fill="#22d3ee" fillOpacity="0.65" />
      <path d="M0 376H640" stroke="#0f172a" strokeWidth="3" />
    </svg>
  );
}

export function GameCardArtwork({ id }: { id: string }) {
  switch (id) {
    case 'crazy-chess':
      return <img src="/crazy-chess-cover.svg" alt="Crazy Chess" className="w-full h-full object-cover" />;
    case 'crazy-slide':
      return <img src="/crazy-slide-cover.svg" alt="Crazy Slide" className="w-full h-full object-cover" />;
    case 'crazy-bird':
      return <CrazyBirdHeroArt />;
    case 'neon-drift-x':
      return (
        <svg viewBox="0 0 400 260" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <defs>
            <linearGradient id="ndSky" x1="0" y1="0" x2="0" y2="260" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1e103c" />
              <stop offset="58%" stopColor="#4c1d95" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="400" height="260" fill="url(#ndSky)" />
          <circle cx="200" cy="118" r="52" fill="#f472b6" fillOpacity="0.82" />
          <rect x="140" y="114" width="120" height="6" fill="#1e103c" />
          <rect x="140" y="128" width="120" height="8" fill="#1e103c" />
          <path d="M0 148H400V260H0V148Z" fill="#090d1a" />
          <path d="M200 148L50 260M200 148L130 260M200 148L270 260M200 148L350 260" stroke="#22d3ee" strokeWidth="1.6" strokeOpacity="0.55" />
          <path d="M20 175H380M10 205H390M0 240H400" stroke="#f472b6" strokeWidth="1.5" strokeOpacity="0.45" />
          <g transform="translate(154, 178)">
            <rect x="8" y="16" width="76" height="22" rx="8" fill="#22d3ee" />
            <path d="M22 16L34 4H62L74 16H22Z" fill="#a5f3fc" />
            <circle cx="24" cy="40" r="8" fill="#0f172a" stroke="#f472b6" strokeWidth="3" />
            <circle cx="70" cy="40" r="8" fill="#0f172a" stroke="#f472b6" strokeWidth="3" />
          </g>
        </svg>
      );
    case 'starlight-breaker':
      return (
        <svg viewBox="0 0 400 260" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <rect width="400" height="260" fill="#0b1024" />
          {[0, 1, 2, 3, 4].map(col =>
            [0, 1, 2].map(row => (
              <rect
                key={`${col}-${row}`}
                x={42 + col * 65}
                y={34 + row * 28}
                width="56"
                height="18"
                rx="5"
                fill={row === 0 ? '#a78bfa' : row === 1 ? '#38bdf8' : '#f472b6'}
                fillOpacity={0.9}
              />
            ))
          )}
          <path d="M190 218L246 135L172 95" stroke="#fde047" strokeWidth="2.5" strokeDasharray="6 5" />
          <circle cx="172" cy="95" r="9" fill="#fef08a" />
          <rect x="135" y="218" width="110" height="14" rx="7" fill="#22d3ee" />
        </svg>
      );
    case 'pixel-dungeon-dash':
      return (
        <svg viewBox="0 0 400 260" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <rect width="400" height="260" fill="#150f1e" />
          <rect x="0" y="195" width="400" height="65" fill="#291d3a" />
          <rect x="64" y="88" width="42" height="107" rx="4" fill="#3b2754" />
          <rect x="296" y="70" width="48" height="125" rx="4" fill="#3b2754" />
          <circle cx="85" cy="70" r="14" fill="#fb923c" fillOpacity="0.8" />
          <rect x="172" y="140" width="40" height="48" rx="8" fill="#f97316" />
          <rect x="180" y="150" width="24" height="12" rx="3" fill="#fef08a" />
          <path d="M220 156L264 134L250 174Z" fill="#38bdf8" />
        </svg>
      );
    case 'cozy-tile-stack':
      return (
        <svg viewBox="0 0 400 260" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <rect width="400" height="260" fill="#0d1e22" />
          {[
            [140, 125, '#34d399'],
            [200, 125, '#22d3ee'],
            [170, 92, '#fde047'],
            [230, 92, '#a78bfa'],
            [200, 62, '#fb7185'],
          ].map(([x, y, col], idx) => (
            <g key={idx} transform={`translate(${x}, ${y})`}>
              <polygon points="0,-24 34,-8 0,8 -34,-8" fill={String(col)} />
              <polygon points="-34,-8 0,8 0,32 -34,16" fill={String(col)} fillOpacity="0.7" />
              <polygon points="34,-8 0,8 0,32 34,16" fill={String(col)} fillOpacity="0.48" />
            </g>
          ))}
        </svg>
      );
    case 'orbit-hopper':
      return (
        <svg viewBox="0 0 400 260" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <rect width="400" height="260" fill="#081326" />
          <circle cx="145" cy="145" r="44" fill="#0284c7" />
          <circle cx="145" cy="145" r="64" stroke="#38bdf8" strokeWidth="1.8" strokeDasharray="6 6" />
          <circle cx="275" cy="100" r="32" fill="#7c3aed" />
          <circle cx="275" cy="100" r="50" stroke="#c084fc" strokeWidth="1.8" strokeDasharray="5 5" />
          <circle cx="204" cy="108" r="10" fill="#facc15" />
        </svg>
      );
    case 'bubble-pop-reef':
      return (
        <svg viewBox="0 0 400 260" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <rect width="400" height="260" fill="#062834" />
          {[
            [115, 92, 24, '#2dd4bf'],
            [168, 92, 24, '#38bdf8'],
            [221, 92, 24, '#f472b6'],
            [274, 92, 24, '#2dd4bf'],
            [142, 138, 24, '#facc15'],
            [195, 138, 24, '#2dd4bf'],
            [248, 138, 24, '#38bdf8'],
          ].map(([cx, cy, r, c], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r={r} fill={String(c)} fillOpacity="0.82" stroke="#ecfeff" strokeWidth="1.6" />
              <circle cx={Number(cx) - 7} cy={Number(cy) - 7} r="5" fill="#ffffff" fillOpacity="0.55" />
            </g>
          ))}
        </svg>
      );
    case 'cyber-arena-2099':
    default:
      return (
        <svg viewBox="0 0 400 260" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <rect width="400" height="260" fill="#120c1c" />
          <circle cx="200" cy="130" r="76" stroke="#fb7185" strokeWidth="2" strokeOpacity="0.45" />
          <circle cx="200" cy="130" r="44" stroke="#22d3ee" strokeWidth="2" strokeDasharray="6 4" />
          <polygon points="200,104 222,148 178,148" fill="#22d3ee" />
          <circle cx="104" cy="84" r="10" fill="#fb7185" />
          <circle cx="298" cy="176" r="10" fill="#fb7185" />
          <circle cx="292" cy="76" r="8" fill="#facc15" />
        </svg>
      );
  }
}
