(() => {
  const button = document.querySelector('[data-install]');
  if (!button) return;
  const en = document.documentElement.lang === 'en';
  const installed = matchMedia('(display-mode: standalone)');
  const hide = () => {button.hidden = installed.matches || !!navigator.standalone};
  hide();
  installed.addEventListener?.('change', hide);
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('./sw.js', {scope:'./', updateViaCache:'none'})
      .catch(() => {button.dataset.offline = 'unavailable'});
  }
  let pending;
  window.addEventListener('beforeinstallprompt', e => {e.preventDefault();pending=e});
  window.addEventListener('appinstalled', () => {pending=null;button.hidden=true});
  button.addEventListener('click', async () => {
    if (pending) {
      const offer = pending;
      pending = null;
      try { await offer.prompt(); return } catch {}
    }
    const dialog = document.createElement('dialog');
    dialog.className='install-dialog';
    const title=document.querySelector('meta[name="application-name"]').content;
    dialog.innerHTML = en ?
      '<h2>Install '+title+'</h2><p><b>iPhone or iPad</b><br>Open in Safari, tap Share → Add to Home Screen, then Add. Enable Open as Web App if shown.</p><p><b>Android</b><br>In Chrome, use the menu → Add to Home screen → Install.</p><p><b>Computer</b><br>Use Install in Chrome or Edge, or File → Add to Dock in Safari on recent macOS versions.</p><p>If installation is unavailable, create a shortcut or bookmark.</p><button>Close</button>' :
      '<h2>Установить '+title+'</h2><p><b>iPhone и iPad</b><br>В Safari нажмите «Поделиться» → «На экран Домой» → «Добавить». Если есть переключатель «Открывать как веб-приложение», включите его.</p><p><b>Android</b><br>В меню Chrome выберите «Добавить на главный экран» → «Установить».</p><p><b>Компьютер</b><br>В Chrome или Edge выберите «Установить» в меню браузера. В Safari на новых версиях macOS выберите «Файл» → «Добавить в Dock».</p><p>Если браузер не поддерживает установку, сохраните ярлык или закладку.</p><button>Закрыть</button>';
    dialog.setAttribute('aria-label',dialog.querySelector('h2').textContent);
    dialog.querySelector('button').onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
  });
})();
