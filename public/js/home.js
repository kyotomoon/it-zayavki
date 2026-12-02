/* ===== Главная страница: тема, меню-бургер, цифры, последние заявки и категории из базы ===== */

/* ---------- Переключатель темы в шапке ---------- */
$('#theme-slot').outerHTML = Theme.switchHtml();
Theme.init();

/* ---------- Меню-бургер на телефоне ---------- */
const nav = $('#nav');
const burger = $('#burger');
const toggleMenu = open => {
  nav.classList.toggle('open', open);
  burger.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
};
burger.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
// Выбор пункта меню: закрыть меню и подсветить пункт
nav.addEventListener('click', e => {
  if (e.target.tagName !== 'A') return;
  toggleMenu(false);
  $$('a', nav).forEach(a => a.classList.toggle('active', a === e.target));
});

/* ---------- Данные с сервера ---------- */
const CAT_ICONS = { 1: 'monitor', 2: 'chip', 3: 'wifi', 4: 'printer', 5: 'key', 6: 'help' }; // номер категории → иконка

async function loadHome() {
  try {
    const { tickets, users, categories } = await API.load();

    // Цифры: заявок всего, выполнено, специалистов, категорий
    const values = [tickets.length, tickets.filter(t => t.statusId === STATUS.DONE).length,
      users.filter(u => u.roleId === ROLE.SPECIALIST).length, categories.length];
    $$('#stats b').forEach((b, i) => { b.textContent = values[i]; });

    // Три последние заявки
    $('#last-tickets').innerHTML = [...tickets].sort(byNewest).slice(0, 3).map(t => {
      const author = find('users', t.authorId);
      return `<div class="mini-ticket">
        <div class="avatar sm">${esc(initials(author.fullName))}</div>
        <div><b>${esc(t.title)}</b><span class="muted">${ticketNo(t.id)} · ${esc(nameOf('departments', author.departmentId))}</span></div>
        ${statusBadge(t.statusId)}
      </div>`;
    }).join('');

    // Категории проблем
    $('#cat-grid').innerHTML = categories.map(c => `
      <div class="cat"><div class="icon">${icon(CAT_ICONS[c.id] || 'help', 20)}</div>
      <div><b>${esc(c.name)}</b><p>${esc(c.description)}</p></div></div>`).join('');
  } catch (err) {
    // Сервер недоступен — вместо данных сообщение
    $('#last-tickets').innerHTML = $('#cat-grid').innerHTML = `<div class="server-error">${esc(err.message)}</div>`;
  }
}
loadHome();
