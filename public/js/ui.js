/* ===== Общие функции интерфейса =====
 * Подключается на обеих страницах. Здесь константы, иконки, форматирование,
 * проверка форм, страница со списком заявок, карточка заявки и профиль.
 */

/* ---------- Короткие записи для поиска элементов на странице ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ---------- Константы: номера статусов и ролей из базы, классы цветных меток ---------- */
const STATUS = { NEW: 1, WORK: 2, WAIT: 3, DONE: 4, REJECTED: 5 };
const ROLE = { EMPLOYEE: 1, SPECIALIST: 2, ADMIN: 3 };
const STATUS_CLASS = { 1: 'new', 2: 'work', 3: 'wait', 4: 'done', 5: 'rejected' };
const PRIORITY_CLASS = { 1: 'low', 2: 'medium', 3: 'high', 4: 'critical' };

/* ---------- Иконки (рисунки SVG, без сторонних библиотек) ---------- */
const ICONS = {
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  chart: '<path d="M18 20V10M12 20V4M6 20v-6"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z"/>',
  tool: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/>',
  send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  // иконки категорий на главной странице
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  chip: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 9h6v6H9z"/>',
  wifi: '<path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01"/>',
  printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="M21 2l-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>'
};
const icon = (name, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;

/* ---------- Форматирование текста и дат ---------- */
// Экранирование: текст пользователя не может сломать разметку страницы
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const fmtDate = iso => iso
  ? new Date(iso).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  : '—';

// Текущее местное время в формате базы: 2026-10-05T08:15:00
const nowIso = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 19);

const ticketNo = id => '№ ' + String(id).padStart(4, '0');
const initials = fullName => fullName.split(' ').slice(0, 2).map(w => w[0]).join('');
const shortName = fullName => {
  if (!fullName) return 'Не назначен';
  const [last, first, middle] = fullName.split(' ');
  return [last, first && first[0] + '.', middle && middle[0] + '.'].filter(Boolean).join(' ');
};

/* ---------- Поиск записей в загруженных таблицах ---------- */
const find = (table, id) => API.db[table].find(r => r.id === id);
const nameOf = (table, id) => find(table, id)?.name ?? '—';
const userName = id => find('users', id)?.fullName ?? 'Не назначен';

/* ---------- Сроки и состояние заявки ---------- */
// Открытая заявка: «Новая», «В работе» или «Ожидает ответа»
const isOpen = t => [STATUS.NEW, STATUS.WORK, STATUS.WAIT].includes(t.statusId);
// Крайний срок = дата создания + норматив приоритета в часах
const deadline = t => new Date(new Date(t.createdAt).getTime() + (find('priorities', t.priorityId)?.deadlineHours ?? 24) * 3600000);
const isOverdue = t => isOpen(t) && deadline(t) < new Date();
const byNewest = (a, b) => b.createdAt.localeCompare(a.createdAt);

/* ---------- Готовые куски разметки ---------- */
const statusBadge = id => `<span class="badge status-${STATUS_CLASS[id]}">${esc(nameOf('statuses', id))}</span>`;
const priorityBadge = id => `<span class="badge prio prio-${PRIORITY_CLASS[id]}">${esc(nameOf('priorities', id))}</span>`;
const emptyState = (title, text = '') => `<div class="empty">${icon('inbox', 40)}<b>${esc(title)}</b>${esc(text)}</div>`;
// Заголовок раздела кабинета (и кнопка справа, если нужна)
const pageHead = (title, sub, button = '') => `<div class="page-head"><div><h1>${title}</h1><p>${sub}</p></div>${button}</div>`;
// Плашки-счётчики: [['k-new', 'Новые', 3], ...]
const kpis = list => `<div class="kpis">${list.map(([cls, name, n]) => `<div class="kpi ${cls}"><span>${name}</span><b>${n}</b></div>`).join('')}</div>`;
// Поле формы: подпись + элемент ввода (+ подсказка)
const field = (label, control, hint = '') => `<div class="field"><label>${label}</label>${control}${hint}</div>`;
// Варианты выпадающего списка из таблицы базы (placeholder = null — без пустого варианта)
const options = (table, placeholder, selected) =>
  (placeholder === null ? '' : `<option value="">${placeholder}</option>`) +
  API.db[table].map(r => `<option value="${r.id}" ${r.id === selected ? 'selected' : ''}>${esc(r.name ?? r.fullName)}</option>`).join('');

/* ---------- Всплывающее сообщение внизу экрана ---------- */
function toast(message) {
  $('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  document.body.append(el);
  setTimeout(() => el.remove(), 2800);
}

/* ---------- Проверка форм ---------- */
// Показать (или убрать) ошибку под полем
function setError(input, message) {
  input.classList.toggle('invalid', !!message);
  let box = input.parentElement.querySelector('.error-text');
  if (!box) input.parentElement.append(box = Object.assign(document.createElement('div'), { className: 'error-text' }));
  box.textContent = message || '';
  return !message;
}
// rules: { имяПоля: значение => 'текст ошибки' или '' }. Возвращает true, если ошибок нет
function validate(form, rules) {
  let ok = true;
  for (const [name, check] of Object.entries(rules)) {
    const input = form.elements[name];
    const valid = setError(input, check(input.value.trim(), input));
    if (!valid && ok) input.focus();
    ok = ok && valid;
  }
  return ok;
}
const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

/* ---------- Таблица заявок ----------
 * author / executor: показывать ли столбцы «Автор» и «Исполнитель».
 * Строки с data-ticket открывают карточку заявки (обработчик в app.js).
 */
function ticketsTable(tickets, { author = true, executor = true } = {}) {
  if (!tickets.length) return `<div class="table-wrap">${emptyState('Заявок не найдено', 'Измените условия поиска или фильтры.')}</div>`;
  const rows = tickets.map(t => `
    <tr class="clickable" data-ticket="${t.id}">
      <td class="num" data-label="Номер">${ticketNo(t.id)}</td>
      <td class="t-title"><b>${esc(t.title)}</b><span>${esc(nameOf('categories', t.categoryId))}</span></td>
      ${author ? `<td data-label="Автор">${esc(shortName(userName(t.authorId)))}</td>` : ''}
      ${executor ? `<td data-label="Исполнитель">${t.executorId ? esc(shortName(userName(t.executorId))) : '<span class="muted">Не назначен</span>'}</td>` : ''}
      <td data-label="Приоритет">${priorityBadge(t.priorityId)}</td>
      <td data-label="Статус">${statusBadge(t.statusId)}</td>
      <td data-label="Создана" class="${isOverdue(t) ? 'overdue' : ''}">${fmtDate(t.createdAt)}</td>
    </tr>`).join('');
  return `
    <div class="table-wrap"><table class="table">
      <thead><tr><th>Номер</th><th>Тема</th>${author ? '<th>Автор</th>' : ''}${executor ? '<th>Исполнитель</th>' : ''}<th>Приоритет</th><th>Статус</th><th>Создана</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
}

/* ---------- Страница со списком заявок: счётчики, поиск, фильтры, таблица ----------
 * Общая для «Мои заявки», «Мои задачи» и «Все заявки».
 * o: title, sub, button, kpis, hint, getTickets (откуда брать заявки),
 *    byExecutor (фильтр по исполнителю вместо даты), author/executor (столбцы таблицы).
 */
function ticketsPage(main, o) {
  const specialists = API.db.users.filter(u => u.roleId === ROLE.SPECIALIST);
  main.innerHTML = `
    ${pageHead(o.title, o.sub, o.button)}
    ${o.kpis ? kpis(o.kpis) : ''}
    <form class="filters" autocomplete="off">
      <input class="input search" name="q" type="search" placeholder="Поиск по номеру или теме">
      <select class="input" name="status">${options('statuses', 'Все статусы')}</select>
      <select class="input" name="priority">${options('priorities', 'Все приоритеты')}</select>
      <select class="input" name="category">${options('categories', 'Все категории')}</select>
      ${o.byExecutor
        ? `<select class="input" name="executor"><option value="">Все исполнители</option><option value="none">Без исполнителя</option>
           ${specialists.map(u => `<option value="${u.id}">${esc(shortName(u.fullName))}</option>`).join('')}</select>`
        : '<input class="input" name="date" type="date" title="Дата создания">'}
    </form>
    <div class="filters-actions"><span class="found"></span>${o.hint ? `<span>${o.hint}</span>` : ''}</div>
    <div class="tickets-box"></div>`;

  // Фильтрация: срабатывает при любом изменении полей формы
  const form = $('.filters', main);
  const render = () => {
    const f = Object.fromEntries(new FormData(form));
    const q = f.q.toLowerCase().replace('№', '').trim();
    const list = o.getTickets().filter(t =>
      (!q || t.title.toLowerCase().includes(q) || String(t.id) === q.replace(/^0+/, '')) &&
      (!f.status || t.statusId === +f.status) &&
      (!f.priority || t.priorityId === +f.priority) &&
      (!f.category || t.categoryId === +f.category) &&
      (!f.date || t.createdAt.startsWith(f.date)) &&
      (!f.executor || (f.executor === 'none' ? !t.executorId : t.executorId === +f.executor))
    ).sort(byNewest);
    $('.tickets-box', main).innerHTML = ticketsTable(list, o);
    $('.found', main).textContent = `Найдено: ${list.length}`;
  };
  form.addEventListener('input', render);
  form.addEventListener('submit', e => e.preventDefault());
  render();
}

/* ---------- Модальное окно (закрывается крестиком, фоном или клавишей Esc) ---------- */
function openModal(html) {
  closeModal();
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  backdrop.addEventListener('click', e => { if (e.target === backdrop || e.target.closest('[data-close]')) closeModal(); });
  document.body.append(backdrop);
  document.body.style.overflow = 'hidden';
  return backdrop;
}
function closeModal() {
  $('.modal-backdrop')?.remove();
  document.body.style.overflow = '';
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

/* ---------- Карточка заявки ----------
 * Подробности, история статусов и комментарии. Администратор может назначить исполнителя,
 * администратор и исполнитель — сменить статус. Комментарий может написать любой.
 */
function openTicket(id) {
  const t = find('tickets', id);
  const me = App.user;
  const isAdmin = me.roleId === ROLE.ADMIN;
  const canEdit = isAdmin || (me.roleId === ROLE.SPECIALIST && t.executorId === me.id);
  const author = find('users', t.authorId);
  const byTime = key => (a, b) => a[key].localeCompare(b[key]);
  const history = API.db.statusHistory.filter(h => h.ticketId === id).sort(byTime('changedAt'));
  const comments = API.db.comments.filter(c => c.ticketId === id).sort(byTime('createdAt'));
  const specialists = API.db.users.filter(u => u.roleId === ROLE.SPECIALIST);

  // Форма смены исполнителя и статуса (только для тех, кому можно)
  const actions = !canEdit ? '' : `
    <form class="actions-box" id="ticket-actions">
      ${isAdmin ? field('Исполнитель', `<select class="input" name="executorId"><option value="">Не назначен</option>
        ${specialists.map(u => `<option value="${u.id}" ${u.id === t.executorId ? 'selected' : ''}>${esc(u.fullName)}</option>`).join('')}</select>`) : ''}
      ${field('Статус', `<select class="input" name="statusId">${options('statuses', null, t.statusId)}</select>`)}
      <button class="btn" type="submit">Сохранить</button>
    </form>`;

  const modal = openModal(`
    <div class="modal-head">
      <div>
        <div class="muted">${ticketNo(t.id)} · ${esc(nameOf('categories', t.categoryId))}</div>
        <h2>${esc(t.title)}</h2>
        <div class="badges">${statusBadge(t.statusId)} ${priorityBadge(t.priorityId)} ${isOverdue(t) ? '<span class="badge status-rejected">Просрочена</span>' : ''}</div>
      </div>
      <button class="modal-close" data-close aria-label="Закрыть">&times;</button>
    </div>
    <div class="modal-body">
      <div class="details">
        <div><span>Автор</span><b>${esc(author?.fullName)}</b></div>
        <div><span>Отдел</span><b>${esc(nameOf('departments', author?.departmentId))}</b></div>
        <div><span>Исполнитель</span><b>${esc(userName(t.executorId))}</b></div>
        <div><span>Создана</span><b>${fmtDate(t.createdAt)}</b></div>
        <div><span>Обновлена</span><b>${fmtDate(t.updatedAt)}</b></div>
        <div><span>Срок выполнения</span><b class="${isOverdue(t) ? 'overdue' : ''}">${fmtDate(deadline(t))}</b></div>
      </div>
      <h3>Описание</h3>
      <p class="description">${esc(t.description)}</p>
      ${actions}
      <h3>История статусов</h3>
      <ul class="timeline">
        ${history.map(h => `<li>${statusBadge(h.statusId)} <span>${fmtDate(h.changedAt)} · ${esc(shortName(userName(h.userId)))}</span></li>`).join('') || '<li class="muted">Нет записей</li>'}
      </ul>
      <h3>Комментарии (${comments.length})</h3>
      <div>
        ${comments.map(c => {
          const u = find('users', c.userId);
          return `<div class="comment ${c.userId === me.id ? 'mine' : ''}">
            <div class="avatar">${esc(initials(u.fullName))}</div>
            <div class="bubble"><div><b>${esc(shortName(u.fullName))}</b> · ${esc(nameOf('roles', u.roleId))} · ${fmtDate(c.createdAt)}</div><p>${esc(c.text)}</p></div>
          </div>`;
        }).join('') || '<p class="muted">Комментариев пока нет.</p>'}
      </div>
      <form id="comment-form" novalidate>
        ${field('Комментарий', '<textarea class="input" name="text" placeholder="Напишите комментарий…" rows="3"></textarea>')}
        <button class="btn btn-outline" type="submit">${icon('send')} Отправить комментарий</button>
      </form>
    </div>`);

  // После сохранения: обновить раздел кабинета и заново открыть карточку
  const done = message => { toast(message); App.show(App.section); openTicket(id); };

  // Сохранить исполнителя и статус. Новый статус ещё записывается в историю статусов
  $('#ticket-actions', modal)?.addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target.elements;
    const patch = { updatedAt: nowIso() };
    if (f.executorId) patch.executorId = +f.executorId.value || null;
    if (+f.statusId.value !== t.statusId) {
      patch.statusId = +f.statusId.value;
      await API.create('statusHistory', { ticketId: id, statusId: patch.statusId, userId: me.id, changedAt: patch.updatedAt });
    }
    await API.update('tickets', id, patch);
    done('Изменения сохранены');
  });

  // Добавить комментарий
  $('#comment-form', modal).addEventListener('submit', async e => {
    e.preventDefault();
    if (!validate(e.target, { text: v => v.length < 2 ? 'Введите текст комментария' : '' })) return;
    await API.create('comments', { ticketId: id, userId: me.id, text: e.target.elements.text.value.trim(), createdAt: nowIso() });
    await API.update('tickets', id, { updatedAt: nowIso() });
    done('Комментарий добавлен');
  });
}

/* ---------- Профиль (одинаковый для всех ролей) ---------- */
function renderProfile(main) {
  const u = App.user;
  const linked = API.db.tickets.filter(t => t.authorId === u.id || t.executorId === u.id).length;
  main.innerHTML = `
    ${pageHead('Профиль', 'Личные данные пользователя')}
    <div class="card">
      <div class="profile">
        <div class="avatar lg">${esc(initials(u.fullName))}</div>
        <div><h2>${esc(u.fullName)}</h2><span class="role-badge">${esc(nameOf('roles', u.roleId))}</span></div>
      </div>
      <div class="info-grid">
        <div><span>Электронная почта</span><b>${esc(u.email)}</b></div>
        <div><span>Телефон</span><b>${esc(u.phone || '—')}</b></div>
        <div><span>Отдел</span><b>${esc(nameOf('departments', u.departmentId))}</b></div>
        <div><span>Связанных заявок</span><b>${linked}</b></div>
      </div>
    </div>`;
}
