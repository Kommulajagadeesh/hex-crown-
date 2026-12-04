const ChessPieces = (() => {
  let defsMounted = false;
  function ensureDefs() {
    if (defsMounted || typeof document === 'undefined' || !document.body) return;
    defsMounted = true;
    const sprite = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    sprite.setAttribute('aria-hidden', 'true');
    sprite.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    sprite.innerHTML = `<defs>
      <linearGradient id="hc-w-body" x1="15%" y1="10%" x2="85%" y2="95%">
        <stop offset="0%" stop-color="#fffaf0"/>
        <stop offset="38%" stop-color="#f6e3ba"/>
        <stop offset="76%" stop-color="#d5ab6c"/>
        <stop offset="100%" stop-color="#a7783e"/>
      </linearGradient>
      <linearGradient id="hc-w-base" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#b98b4f"/>
        <stop offset="35%" stop-color="#f8e8c4"/>
        <stop offset="70%" stop-color="#dcb478"/>
        <stop offset="100%" stop-color="#9e7138"/>
      </linearGradient>
      <linearGradient id="hc-b-body" x1="15%" y1="8%" x2="85%" y2="95%">
        <stop offset="0%" stop-color="#5d7280"/>
        <stop offset="32%" stop-color="#2e3b46"/>
        <stop offset="75%" stop-color="#172028"/>
        <stop offset="100%" stop-color="#0b1016"/>
      </linearGradient>
      <linearGradient id="hc-b-base" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#141c24"/>
        <stop offset="35%" stop-color="#485a67"/>
        <stop offset="70%" stop-color="#232d37"/>
        <stop offset="100%" stop-color="#0a0f14"/>
      </linearGradient>
      <linearGradient id="hc-gloss" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity=".42"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
    </defs>`;
    document.body.prepend(sprite);
  }

  function shapes(type, stroke, detail, bodyFill, baseFill) {
    const common = `stroke="${stroke}" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round"`;
    const trim = `fill="none" stroke="${detail}" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"`;
    const gloss = `fill="url(#hc-gloss)" stroke="none"`;
    const base = (topY = 34) => `
      <path d="M10,${topY} Q22.5,${topY - 1.6} 35,${topY} L36.2,37.2 Q22.5,35.6 8.8,37.2 Z" fill="${baseFill}" ${common}/>
      <rect x="8.5" y="36.8" width="28" height="3.8" rx="1.8" fill="${baseFill}" ${common}/>
      <path d="M12.5,${topY + 1.2} Q22.5,${topY} 32.5,${topY + 1.2}" ${trim}/>`;

    switch (type) {
      case 'p':
        return `
          <circle cx="22.5" cy="12.5" r="4.6" fill="${bodyFill}" ${common}/>
          <ellipse cx="21" cy="11" rx="2.1" ry="1.5" ${gloss}/>
          <path d="M17.2,17.2 Q22.5,18.8 27.8,17.2 L26.6,19.4 Q22.5,20.5 18.4,19.4 Z" fill="${baseFill}" ${common}/>
          <path d="M18.6,19.5 C17.8,25 14.8,29.5 13,34 L32,34 C30.2,29.5 27.2,25 26.4,19.5 Z" fill="${bodyFill}" ${common}/>
          <path d="M19.6,20.6 C18.9,25.2 17,28.8 15.6,32.2 L18.4,32.2 C19.5,28.5 20.6,24.8 21.1,20.6 Z" ${gloss}/>
          ${base(34)}`;
      case 'r':
        return `
          <path d="M12.5,9.5 L16.2,9.5 L16.2,12.8 L20.2,12.8 L20.2,9.5 L24.8,9.5 L24.8,12.8 L28.8,12.8 L28.8,9.5 L32.5,9.5 L32.5,15.8 L12.5,15.8 Z" fill="${bodyFill}" ${common}/>
          <path d="M12.5,15.8 L15.4,18.6 L29.6,18.6 L32.5,15.8 Z" fill="${baseFill}" ${common}/>
          <path d="M15.4,18.6 L14.2,34 L30.8,34 L29.6,18.6 Z" fill="${bodyFill}" ${common}/>
          <path d="M16.5,19.6 L15.6,32.5 L19.2,32.5 L19.8,19.6 Z" ${gloss}/>
          <path d="M16.2,22.2 L28.8,22.2 M15.6,26.8 L29.4,26.8" ${trim}/>
          ${base(34)}`;
      case 'n':
        return `
          <path d="M22.2,9.2 C26.8,9.4 31.8,12.6 33.8,18.2 C35.5,23.2 35.4,29.5 34.4,34 L16.2,34 C16.3,29 19.2,25.5 22.3,22.5 C19.8,22.4 16.8,23.4 13.8,22.6 C11.8,22.1 10.6,20.2 11.4,18.2 L15.6,13.6 L17,9.8 L19.5,11.6 L21.4,9.2 Z" fill="${bodyFill}" ${common}/>
          <path d="M13,18.6 L16.8,14.5 C20,12.2 24.5,11.8 27.5,14.2 C24.2,14.5 20.8,16 18.5,18.8 L14.8,20.5 Z" ${gloss}/>
          <circle cx="16.2" cy="15.8" r="1.15" fill="${detail}" stroke="none"/>
          <circle cx="13.2" cy="19.6" r=".8" fill="${detail}" stroke="none"/>
          <path d="M24.8,12.6 C28.8,15.4 31.2,21.5 30.6,31.5" ${trim}/>
          ${base(34)}`;
      case 'b':
        return `
          <circle cx="22.5" cy="7.4" r="2.2" fill="${baseFill}" ${common}/>
          <path d="M22.5,9.6 C16.4,13.4 14.8,20.2 17.6,26 L27.4,26 C30.2,20.2 28.6,13.4 22.5,9.6 Z" fill="${bodyFill}" ${common}/>
          <path d="M21.4,11.5 C17.8,14.8 17.2,19.8 18.9,24.4 L21.4,24.4 C20.4,19.8 20.8,15.2 22.4,11.5 Z" ${gloss}/>
          <path d="M19.8,19.2 L25.2,14.2 M22.5,16.5 L22.5,21.5" ${trim}/>
          <path d="M16.4,26 L28.6,26 L27.6,28.6 L17.4,28.6 Z" fill="${baseFill}" ${common}/>
          <path d="M17.4,28.6 L14.5,34 L30.5,34 L27.6,28.6 Z" fill="${bodyFill}" ${common}/>
          ${base(34)}`;
      case 'q':
        return `
          <circle cx="8.2" cy="12.6" r="1.8" fill="${baseFill}" ${common}/>
          <circle cx="14.8" cy="9.4" r="1.9" fill="${baseFill}" ${common}/>
          <circle cx="22.5" cy="8" r="2" fill="${baseFill}" ${common}/>
          <circle cx="30.2" cy="9.4" r="1.9" fill="${baseFill}" ${common}/>
          <circle cx="36.8" cy="12.6" r="1.8" fill="${baseFill}" ${common}/>
          <path d="M9.4,14.2 L14,25.2 L15.4,11.4 L19.8,24.8 L22.5,10 L25.2,24.8 L29.6,11.4 L31,25.2 L35.6,14.2 L32.2,30.2 Q22.5,28.2 12.8,30.2 Z" fill="${bodyFill}" ${common}/>
          <path d="M16,13.5 L18.8,26.5 L21.2,26.5 L22.2,12.5 Z" ${gloss}/>
          <path d="M12.6,30.2 Q22.5,28.4 32.4,30.2 L33.2,34 Q22.5,32.2 11.8,34 Z" fill="${baseFill}" ${common}/>
          <path d="M14.2,27.2 Q22.5,25.4 30.8,27.2" ${trim}/>
          ${base(34)}`;
      case 'k':
        return `
          <path d="M22.5,5.5 L22.5,11.2 M19.6,8.2 L25.4,8.2" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/>
          <path d="M22.5,12.2 C16.5,11.6 11,16.4 11.8,23.2 C12.4,27.6 14.4,30.8 15.2,32.2 L29.8,32.2 C30.6,30.8 32.6,27.6 33.2,23.2 C34,16.4 28.5,11.6 22.5,12.2 Z" fill="${bodyFill}" ${common}/>
          <path d="M15.4,15.2 C13.2,17.8 13.4,23.2 15.6,29 L18.4,29 C16.8,23.5 16.8,18.2 18.8,14.8 Z" ${gloss}/>
          <path d="M22.5,12.8 L22.5,29.5 M16.6,16.8 Q22.5,14.4 28.4,16.8 M15.6,29.5 Q22.5,27.5 29.4,29.5" ${trim}/>
          <path d="M14.2,32.2 Q22.5,30.4 30.8,32.2 L31.8,34.4 Q22.5,32.8 13.2,34.4 Z" fill="${baseFill}" ${common}/>
          ${base(34)}`;
      default:
        return '';
    }
  }

  function svg(type, side, style = 'solid') {
    ensureDefs();
    const isWhite = side === 'w';
    const isClassic = style === 'classic';
    const bodyFill = isWhite ? (isClassic ? '#fff5dc' : 'url(#hc-w-body)') : (isClassic ? '#1d2732' : 'url(#hc-b-body)');
    const baseFill = isWhite ? (isClassic ? '#ead2a4' : 'url(#hc-w-base)') : (isClassic ? '#2d3a46' : 'url(#hc-b-base)');
    const stroke = isWhite ? '#4e371b' : '#0a0e14';
    const detail = isWhite ? '#7c592e' : (isClassic ? '#d2e0da' : '#89a3b3');
    return `<svg viewBox="0 0 45 45" class="piece-svg" aria-hidden="true">${shapes(type, stroke, detail, bodyFill, baseFill)}</svg>`;
  }

  return {svg};
})();

