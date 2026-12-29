(() => {
  if (!window.Capacitor?.isNativePlatform?.()) return;

  const page = location.pathname.split('/').pop() || 'index.html';
  const guide = page === 'index.html';
  if (guide && !new URLSearchParams(location.search).has('guide')) {
    location.replace('lobby.html' + location.search);
    return;
  }

  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = 'native.css';
  document.head.append(style);
  document.addEventListener('DOMContentLoaded', () => {
    const brand = document.querySelector('.brand');
    if (brand) brand.href = 'lobby.html';
    if (page === 'play.html') return;

    if (guide) document.body.classList.add('guide');
    const nav = document.createElement('nav');
    nav.className = 'app-tabs';
    nav.setAttribute('aria-label', 'Main navigation');
    for (const [file, title, icon] of [
      ['lobby.html', 'Play', '♞'],
      ['index.html?guide', 'How to play', '♔'],
      ['privacy.html', 'Privacy', '♜']
    ]) {
      const link = document.createElement('a');
      link.href = file;
      link.innerHTML = '<span aria-hidden="true">' + icon + '</span>' + title;
      if (file.split('?')[0] === page) link.setAttribute('aria-current', 'page');
      nav.append(link);
    }
    document.body.append(nav);
  });
})();
