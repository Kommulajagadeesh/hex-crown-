const ChessPieces = (() => {
  let defsMounted = false;
  function ensureDefs() {
    if (defsMounted || typeof document === 'undefined' || !document.body) return;
    defsMounted = true;
    const sprite = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    sprite.setAttribute('aria-hidden', 'true');
    sprite.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    sprite.innerHTML = `<defs>
      <linearGradient id="hc-w-lathe" x1="8%" y1="0%" x2="94%" y2="8%">
        <stop offset="0%" stop-color="#c49553"/>
        <stop offset="26%" stop-color="#fff8e8"/>
        <stop offset="48%" stop-color="#f3dcb0"/>
        <stop offset="78%" stop-color="#cca05e"/>
        <stop offset="100%" stop-color="#875d2a"/>
      </linearGradient>
      <linearGradient id="hc-w-ring" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#9e7238"/>
        <stop offset="30%" stop-color="#fff4d8"/>
        <stop offset="65%" stop-color="#dfb774"/>
        <stop offset="100%" stop-color="#7c5422"/>
      </linearGradient>
      <radialGradient id="hc-w-orb" cx="35%" cy="30%" r="68%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="38%" stop-color="#f9e6be"/>
        <stop offset="78%" stop-color="#cb9d58"/>
        <stop offset="100%" stop-color="#845a28"/>
      </radialGradient>
      <linearGradient id="hc-b-lathe" x1="8%" y1="0%" x2="94%" y2="8%">
        <stop offset="0%" stop-color="#19232c"/>
        <stop offset="28%" stop-color="#5a7080"/>
        <stop offset="48%" stop-color="#2a3641"/>
        <stop offset="80%" stop-color="#131a21"/>
        <stop offset="100%" stop-color="#070b0f"/>
      </linearGradient>
      <linearGradient id="hc-b-ring" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#11181f"/>
        <stop offset="32%" stop-color="#607787"/>
        <stop offset="68%" stop-color="#222d37"/>
        <stop offset="100%" stop-color="#090d11"/>
      </linearGradient>
      <radialGradient id="hc-b-orb" cx="34%" cy="28%" r="68%">
        <stop offset="0%" stop-color="#7e97a8"/>
        <stop offset="36%" stop-color="#354450"/>
        <stop offset="76%" stop-color="#151d25"/>
        <stop offset="100%" stop-color="#06090c"/>
      </radialGradient>
      <linearGradient id="hc-sheen" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity=".46"/>
        <stop offset="55%" stop-color="#ffffff" stop-opacity=".12"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="hc-shade" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#000000" stop-opacity="0"/>
        <stop offset="62%" stop-color="#000000" stop-opacity=".06"/>
        <stop offset="100%" stop-color="#000000" stop-opacity=".34"/>
      </linearGradient>
      <radialGradient id="hc-cast" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#040b08" stop-opacity=".58"/>
        <stop offset="70%" stop-color="#040b08" stop-opacity=".28"/>
        <stop offset="100%" stop-color="#040b08" stop-opacity="0"/>
      </radialGradient>
    </defs>`;
    document.body.prepend(sprite);
  }

  function shapes(type, p) {
    const edge = `stroke="${p.stroke}" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round"`;
    const fine = `fill="none" stroke="${p.detail}" stroke-width=".95" stroke-linecap="round" stroke-linejoin="round"`;
    const hi = `fill="none" stroke="${p.rim}" stroke-width=".85" stroke-linecap="round" opacity=".75"`;
    const shadow = `<ellipse cx="22.5" cy="40.9" rx="15.5" ry="2.4" fill="url(#hc-cast)"/>`;

    const pedestal = (topY = 33.6) => `
      ${shadow}
      <path d="M11,${topY} Q22.5,${topY - 1.5} 34,${topY} L35.6,36.2 Q22.5,34.7 9.4,36.2 Z" fill="${p.ring}" ${edge}/>
      <path d="M9.4,36.2 Q22.5,34.7 35.6,36.2 L36.4,38.4 Q22.5,37 8.6,38.4 Z" fill="${p.lathe}" ${edge}/>
      <rect x="8.2" y="38.1" width="28.6" height="2.7" rx="1.35" fill="${p.ring}" ${edge}/>
      <path d="M11.6,${topY + .8} Q22.5,${topY - .4} 33.4,${topY + .8}" ${hi}/>
      <path d="M10.8,37 Q22.5,35.8 34.2,37" ${fine}/>`;

    switch (type) {
      case 'p':
        return `
          ${pedestal(33.8)}
          <path d="M18.4,19.4 C17.6,24.8 14.8,29.5 12.6,33.8 L32.4,33.8 C30.2,29.5 27.4,24.8 26.6,19.4 Z" fill="${p.lathe}" ${edge}/>
          <path d="M23.5,19.6 C24.2,25 26.8,29.4 29,33.4 L31.8,33.4 C29.8,29.3 27.1,24.8 26.3,19.6 Z" fill="url(#hc-shade)"/>
          <path d="M19.5,20.4 C18.8,24.9 16.9,28.8 15.2,32.3 L17.5,32.3 C19,28.8 20.3,24.8 20.9,20.4 Z" fill="url(#hc-sheen)"/>
          <path d="M16.4,17.2 Q22.5,18.7 28.6,17.2 L27.3,19.5 Q22.5,20.5 17.7,19.5 Z" fill="${p.ring}" ${edge}/>
          <circle cx="22.5" cy="12.2" r="4.85" fill="${p.orb}" ${edge}/>
          <ellipse cx="20.6" cy="10.4" rx="1.8" ry="1.2" transform="rotate(-24 20.6 10.4)" fill="url(#hc-sheen)"/>
          <path d="M17.8,18.4 Q22.5,19.4 27.2,18.4" ${hi}/>`;

      case 'r':
        return `
          ${pedestal(33.8)}
          <path d="M15.2,18.5 L13.8,33.8 L31.2,33.8 L29.8,18.5 Z" fill="${p.lathe}" ${edge}/>
          <path d="M24.2,18.7 L25.2,33.4 L30.7,33.4 L29.5,18.7 Z" fill="url(#hc-shade)"/>
          <path d="M16.2,19.4 L15.1,32.6 L18.3,32.6 L19,19.4 Z" fill="url(#hc-sheen)"/>
          <path d="M12.2,15.4 L15.2,18.5 L29.8,18.5 L32.8,15.4 Z" fill="${p.ring}" ${edge}/>
          <path d="M12.2,8.8 L16.1,8.8 L16.1,12.2 L19.9,12.2 L19.9,8.8 L25.1,8.8 L25.1,12.2 L28.9,12.2 L28.9,8.8 L32.8,8.8 L32.8,15.4 L12.2,15.4 Z" fill="${p.lathe}" ${edge}/>
          <path d="M13.6,14.2 L31.4,14.2 M16,22.2 L29,22.2 M15.3,27.5 L29.7,27.5" ${fine}/>
          <path d="M14.2,17.2 L30.8,17.2" ${hi}/>`;

      case 'n':
        return `
          ${pedestal(34)}
          <path d="M21.8,8.6 C27.2,8.8 32.2,12.5 34.1,18.6 C35.7,23.6 35.4,29.6 34.2,34 L15.8,34 C15.9,29.2 18.8,25.6 22.1,22.5 C19.5,22.4 16.6,23.5 13.4,22.7 C11.3,22.2 10.2,20.2 11,18.2 L15.3,13.4 L16.7,9.2 L19.3,11.2 L21.2,8.6 Z" fill="${p.lathe}" ${edge}/>
          <path d="M25.8,10.2 C30.6,12.6 33.4,18.4 33.5,26 C33.5,29.8 32.8,32.2 32.4,33.5 L33.8,33.5 C34.8,29.4 35.1,23.6 33.6,18.6 C32.2,14.2 29.3,11.2 25.8,10.2 Z" fill="url(#hc-shade)"/>
          <path d="M12.2,18.6 L16.4,14.1 C19.8,11.3 24.4,10.8 27.6,13.2 C24.3,13.4 20.8,15.2 18.4,18.2 L14.4,20.6 Z" fill="url(#hc-sheen)"/>
          <path d="M24.4,11.6 C28.6,14.4 31.2,20.6 30.8,31.6 M26.5,14.8 C29.2,17.8 30.8,23.2 30.2,30.2" ${fine}/>
          <path d="M15.4,13.8 C17.4,13.2 19.2,13.8 20,15.2" ${hi}/>
          <circle cx="16.2" cy="15.4" r="1.2" fill="${p.detail}" stroke="none"/>
          <circle cx="16" cy="15.1" r=".42" fill="${p.rim}" stroke="none"/>
          <circle cx="13" cy="19.6" r=".85" fill="${p.detail}" stroke="none"/>
          <path d="M12.6,21.4 Q15,21.1 17.6,20.3" ${fine}/>`;

      case 'b':
        return `
          ${pedestal(33.8)}
          <path d="M17.3,28.5 L14.2,33.8 L30.8,33.8 L27.7,28.5 Z" fill="${p.lathe}" ${edge}/>
          <path d="M16.1,25.8 L28.9,25.8 L27.8,28.5 L17.2,28.5 Z" fill="${p.ring}" ${edge}/>
          <path d="M22.5,9.6 C16,13.3 14.5,20.2 17.5,25.8 L27.5,25.8 C30.5,20.2 29,13.3 22.5,9.6 Z" fill="${p.lathe}" ${edge}/>
          <path d="M24.8,11.2 C27.8,14.6 28.4,20.2 26.2,25.4 L27.2,25.4 C29.8,20.1 28.6,14.2 24.8,11.2 Z" fill="url(#hc-shade)"/>
          <path d="M21,11.6 C17.6,14.8 17.2,19.8 18.8,24.4 L21.1,24.4 C20.1,19.8 20.6,15.2 22.2,11.6 Z" fill="url(#hc-sheen)"/>
          <path d="M19.8,19.2 L25.2,14.2 M22.5,16.5 L22.5,21.5" stroke="${p.detail}" stroke-width="1.35" stroke-linecap="round"/>
          <circle cx="22.5" cy="7.1" r="2.35" fill="${p.orb}" ${edge}/>
          <path d="M17.5,27.1 L27.5,27.1" ${hi}/>`;

      case 'q':
        return `
          ${pedestal(33.8)}
          <path d="M9.2,14.4 L13.8,25 L15.2,11.2 L19.6,24.4 L22.5,9.6 L25.4,24.4 L29.8,11.2 L31.2,25 L35.8,14.4 L32.4,30 Q22.5,28 12.6,30 Z" fill="${p.lathe}" ${edge}/>
          <path d="M27.6,13.8 L29.6,29.2 L32.2,29.6 L35.2,15 L31,25 L29.6,12 Z" fill="url(#hc-shade)"/>
          <path d="M15.8,13 L18.4,26.8 L20.8,26.8 L22.2,12 Z" fill="url(#hc-sheen)"/>
          <path d="M12.4,30 Q22.5,28.1 32.6,30 L33.5,33.8 Q22.5,32 11.5,33.8 Z" fill="${p.ring}" ${edge}/>
          <path d="M13.8,26.8 Q22.5,24.9 31.2,26.8" ${fine}/>
          <path d="M13.5,31.6 Q22.5,30 31.5,31.6" ${hi}/>
          <circle cx="8" cy="12.6" r="1.95" fill="${p.orb}" ${edge}/>
          <circle cx="14.7" cy="9.2" r="2.05" fill="${p.orb}" ${edge}/>
          <circle cx="22.5" cy="7.6" r="2.15" fill="${p.orb}" ${edge}/>
          <circle cx="30.3" cy="9.2" r="2.05" fill="${p.orb}" ${edge}/>
          <circle cx="37" cy="12.6" r="1.95" fill="${p.orb}" ${edge}/>`;

      case 'k':
        return `
          ${pedestal(33.8)}
          <path d="M22.5,5 L22.5,11.2 M19.3,7.9 L25.7,7.9" stroke="${p.stroke}" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M22.5,5.3 L22.5,10.9 M19.6,7.9 L25.4,7.9" stroke="${p.rim}" stroke-width="1.15" stroke-linecap="round"/>
          <path d="M22.5,12 C16.2,11.2 10.6,16 11.5,23.2 C12.1,27.6 14.1,30.6 15,32 L30,32 C30.9,30.6 32.9,27.6 33.5,23.2 C34.4,16 28.8,11.2 22.5,12 Z" fill="${p.lathe}" ${edge}/>
          <path d="M26.8,13.4 C30.5,15.8 31.8,21.2 29.8,29.6 L28.2,31.6 L29.7,31.6 C32.3,27.4 33.4,22.4 32.4,18 C31.6,15.2 29.4,13.6 26.8,13.4 Z" fill="url(#hc-shade)"/>
          <path d="M15.2,14.8 C12.9,17.6 13.2,23.2 15.5,29.2 L18.4,29.2 C16.6,23.4 16.7,18 18.8,14.5 Z" fill="url(#hc-sheen)"/>
          <path d="M22.5,12.5 L22.5,29.4 M16.4,16.5 Q22.5,14 28.6,16.5 M15.4,29.4 Q22.5,27.3 29.6,29.4" ${fine}/>
          <path d="M14,32 Q22.5,30.1 31,32 L32,34.2 Q22.5,32.5 13,34.2 Z" fill="${p.ring}" ${edge}/>
          <path d="M15.2,33 Q22.5,31.5 29.8,33" ${hi}/>`;

      default:
        return '';
    }
  }

  function svg(type, side, style = 'solid') {
    ensureDefs();
    const isWhite = side === 'w';
    const isClassic = style === 'classic';
    const palette = isWhite
      ? {
          lathe: isClassic ? '#fff4d9' : 'url(#hc-w-lathe)',
          ring: isClassic ? '#e9cf9c' : 'url(#hc-w-ring)',
          orb: isClassic ? '#fff7e2' : 'url(#hc-w-orb)',
          stroke: '#463015',
          detail: '#745125',
          rim: '#fffdf7'
        }
      : {
          lathe: isClassic ? '#1d2732' : 'url(#hc-b-lathe)',
          ring: isClassic ? '#2d3a46' : 'url(#hc-b-ring)',
          orb: isClassic ? '#263340' : 'url(#hc-b-orb)',
          stroke: '#06090d',
          detail: isClassic ? '#c9dbd4' : '#8aa5b6',
          rim: isClassic ? '#dceae4' : '#a7c0cf'
        };
    return `<svg viewBox="0 0 45 45" class="piece-svg" aria-hidden="true">${shapes(type, palette)}</svg>`;
  }

  return {svg};
})();
