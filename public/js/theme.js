/* ===== Светлая и тёмная тема =====
 * Тема — это класс "dark" на <html>, цвета заданы CSS-переменными в css/style.css.
 * Выбор не сохраняется в браузере: тема берётся из параметра ?theme= в адресе
 * (его добавляют ссылки между страницами) или из настройки системы.
 */
const Theme = {
  current: 'light',

  /* ---------- Запуск: выбрать тему и слушать нажатия на переключатель ---------- */
  init() {
    const param = new URLSearchParams(location.search).get('theme');
    const system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    this.set(['dark', 'light'].includes(param) ? param : system);
    document.addEventListener('click', e => {
      const btn = e.target.closest('[data-theme]');
      if (btn) this.set(btn.dataset.theme);
    });
  },

  /* ---------- Включить тему ---------- */
  set(theme) {
    this.current = theme;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.querySelectorAll('[data-theme]').forEach(b => b.classList.toggle('active', b.dataset.theme === theme));
    // Ссылкам на страницы сайта добавляется ?theme=..., чтобы тема не сбрасывалась при переходе
    document.querySelectorAll('a[href*=".html"]').forEach(a => {
      const url = new URL(a.getAttribute('href'), location.href);
      url.searchParams.set('theme', theme);
      a.setAttribute('href', url.pathname.split('/').pop() + url.search + url.hash);
    });
  },

  /* ---------- Разметка переключателя «солнце / луна» (иконки из ui.js) ---------- */
  switchHtml() {
    return `<div class="theme-switch">
      <button type="button" data-theme="light" title="Светлая тема">${icon('sun')}</button>
      <button type="button" data-theme="dark" title="Тёмная тема">${icon('moon')}</button>
    </div>`;
  }
};
