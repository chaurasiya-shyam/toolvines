export function getSymbolSvg(symbolNameOrEmoji: string, color: string): string {
  const strokeColor = color || '#000000';
  const cleanSymbol = symbolNameOrEmoji.trim().replace(/[\ufe0f\ufe0e]/g, '');

  if (cleanSymbol === 'ganesha' || cleanSymbol === 'गणेश') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="${strokeColor}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M42,12 L58,12 L55,4 L45,4 Z M45,12 L42,20 L58,20 L55,12" />
      <path d="M35,20 C28,20 20,24 20,34 C20,44 30,44 35,42 C37,32 40,27 50,27 C60,27 63,32 65,42 C70,44 80,44 80,34 C80,24 72,20 65,20" />
      <path d="M47,22 Q50,16 53,22 Q50,28 47,22 Z" fill="${strokeColor}" />
      <path d="M45,24 L55,24 M44,26 L56,26" />
      <path d="M38,32 Q42,30 44,33" />
      <path d="M62,32 Q58,30 56,33" />
      <path d="M50,27 C45,37 44,50 48,57 C52,64 58,64 60,60 C62,56 58,50 55,50 C51,50 49,54 50,58 C52,64 48,74 40,80 C32,86 25,84 28,76 C30,70 38,70 40,74 C42,77 38,80 35,78" />
      <path d="M43,40 L38,41 L42,43 Z" fill="${strokeColor}" />
    </svg>`;
  }

  if (cleanSymbol === '🕉' || cleanSymbol === '🕉️') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="${strokeColor}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M45,30 C30,30 22,45 32,55 C42,65 20,78 35,85 C50,92 65,80 60,65 C55,50 68,48 52,38" />
      <path d="M52,38 C58,36 68,36 72,44 C76,52 68,60 58,60 M48,52 C55,54 62,52 68,46" />
      <path d="M42,22 C50,25 60,25 68,22" />
      <circle cx="55" cy="12" r="3.5" fill="${strokeColor}" />
    </svg>`;
  }

  if (cleanSymbol === '🪔') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="${strokeColor}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M15,55 C15,75 35,85 50,85 C65,85 85,75 85,55 C85,55 75,60 50,60 C25,60 15,55 15,55 Z" fill="${strokeColor}" />
      <path d="M50,15 C42,32 45,50 50,52 C55,50 58,32 50,15 Z" fill="#FF8C00" stroke="#FF4500" stroke-width="2" />
      <path d="M50,25 C46,35 47,45 50,47 C53,45 54,35 50,25 Z" fill="#FFD700" />
    </svg>`;
  }

  if (cleanSymbol === '🔱') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="${strokeColor}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M50,10 L50,85" />
      <path d="M30,30 C30,55 50,60 50,60 C50,60 70,55 70,30" />
      <path d="M28,33 L30,30 L32,33 M68,33 L70,30 L72,33 M47,13 L50,10 L53,13" />
      <path d="M42,65 L58,65 L42,75 L58,75 Z" fill="${strokeColor}" />
    </svg>`;
  }

  if (cleanSymbol === '🚩') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="${strokeColor}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M25,10 L25,90" />
      <path d="M25,15 L80,30 L45,45 L80,60 L25,68 Z" fill="#FF6F00" stroke="#E65100" stroke-width="2.5" />
    </svg>`;
  }

  if (cleanSymbol === '🌺') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="${strokeColor}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d="M50,50 C40,30 20,40 30,55 C40,70 50,50 50,50" fill="${strokeColor}" opacity="0.8" />
      <path d="M50,50 C60,30 80,40 70,55 C60,70 50,50 50,50" fill="${strokeColor}" opacity="0.8" />
      <path d="M50,50 C30,40 30,65 45,70 C60,75 50,50 50,50" fill="${strokeColor}" opacity="0.9" />
      <path d="M50,50 C70,40 70,65 55,70 C40,75 50,50 50,50" fill="${strokeColor}" opacity="0.9" />
      <path d="M50,50 C40,70 50,85 60,80 C70,75 50,50 50,50" fill="${strokeColor}" />
      <path d="M50,50 Q60,30 75,20" stroke="#FFD700" stroke-width="3.5" />
      <circle cx="75" cy="20" r="3.5" fill="#D2143A" />
    </svg>`;
  }

  if (cleanSymbol === '🙏') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="${strokeColor}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M42,80 C42,80 30,65 32,45 C33,35 48,20 48,20 L48,70" />
      <path d="M58,80 C58,80 70,65 68,45 C67,35 52,20 52,20 L52,70" />
      <path d="M35,80 L48,80 M52,80 L65,80" />
    </svg>`;
  }

  if (cleanSymbol === '✨') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="${strokeColor}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M50,10 Q50,50 10,50 Q50,50 50,90 Q50,50 90,50 Q50,50 50,10 Z" fill="${strokeColor}" />
      <path d="M75,20 Q75,35 60,35 Q75,35 75,50 Q75,35 90,35 Q75,35 75,20 Z" fill="${strokeColor}" opacity="0.75" />
    </svg>`;
  }

  if (cleanSymbol === '❤️') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="${strokeColor}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M50,30 C50,15 25,10 25,30 C25,55 50,80 50,85 C50,80 75,55 75,30 C75,10 50,15 50,30 Z" fill="${strokeColor}" />
    </svg>`;
  }

  if (cleanSymbol === '🌸') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="${strokeColor}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d="M50,50 C50,50 40,25 25,35 C10,45 30,60 50,50" fill="${strokeColor}" opacity="0.8" />
      <path d="M50,50 C50,50 60,25 75,35 C90,45 70,60 50,50" fill="${strokeColor}" opacity="0.8" />
      <path d="M50,50 C50,50 25,55 30,75 C35,95 55,75 50,50" fill="${strokeColor}" opacity="0.9" />
      <path d="M50,50 C50,50 75,55 70,75 C65,95 45,75 50,50" fill="${strokeColor}" opacity="0.9" />
      <path d="M50,50 C50,50 50,75 65,80 C80,85 75,65 50,50" fill="${strokeColor}" />
      <circle cx="50" cy="50" r="4" fill="#FFD700" />
    </svg>`;
  }

  if (cleanSymbol === '💼') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="${strokeColor}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
      <rect x="20" y="30" width="60" height="45" rx="5" />
      <path d="M38,30 L38,20 C38,18 40,16 42,16 L58,16 C60,16 62,18 62,20 L62,30" />
      <path d="M20,45 L80,45 M45,45 L45,52 L55,52 L55,45" />
    </svg>`;
  }

  if (cleanSymbol === '📱') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="${strokeColor}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
      <rect x="25" y="15" width="50" height="70" rx="8" />
      <circle cx="50" cy="76" r="3" fill="${strokeColor}" />
      <path d="M45,22 L55,22" />
    </svg>`;
  }

  if (cleanSymbol === '⚪') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="${strokeColor}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="50" cy="50" r="35" fill="none" />
    </svg>`;
  }

  if (cleanSymbol === '💠') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="${strokeColor}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M50,15 L85,50 L50,85 L15,50 Z" />
      <circle cx="50" cy="50" r="8" fill="${strokeColor}" />
    </svg>`;
  }

  if (cleanSymbol === '🔷') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="${strokeColor}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M50,15 L85,50 L50,85 L15,50 Z" fill="${strokeColor}" />
    </svg>`;
  }

  if (cleanSymbol === '❖') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="${strokeColor}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M50,15 L85,50 L50,85 L15,50 Z" />
      <path d="M50,30 L70,50 L50,70 L30,50 Z" fill="${strokeColor}" />
    </svg>`;
  }

  if (cleanSymbol === '✦') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="${strokeColor}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M50,15 L58,42 L85,50 L58,58 L50,85 L42,58 L15,50 L42,42 Z" fill="${strokeColor}" />
    </svg>`;
  }

  return '';
}
