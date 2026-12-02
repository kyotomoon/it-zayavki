/* ===== Личный кабинет администратора: статистика, все заявки, пользователи, справочники ===== */

const Admin = {
  /* ---------- Статистика ---------- */
  stats(main) {
    const { tickets, statuses, categories, users, statusHistory } = API.db;
    const total = tickets.length;
    const pct = (n, of = total) => of ? Math.round(n / of * 100) : 0;
    const specialists = users.filter(u => u.roleId === ROLE.SPECIALIST);
    const open = tickets.filter(isOpen);
    const unassigned = open.filter(t => !t.executorId);

    // Расчёты по формулам (1)–(4) пояснительной записки.
    // Время выполнения: от создания до перехода в статус «Выполнена» (по истории статусов)
    const done = tickets.filter(t => t.statusId === STATUS.DONE);
    const doneAt = t => statusHistory.filter(h => h.ticketId === t.id && h.statusId === STATUS.DONE)
      .map(h => new Date(h.changedAt)).sort((a, b) => b - a)[0] || new Date(t.updatedAt);
    const avgTime = list => {
      if (!list.length) return '—';
      const h = list.reduce((sum, t) => sum + (doneAt(t) - new Date(t.createdAt)) / 3600000, 0) / list.length;
      return h >= 24 ? `${(h / 24).toFixed(1)} дн.` : `${h.toFixed(1)} ч`;
    };
    const onTime = done.filter(t => doneAt(t) <= deadline(t)).length;
    const metrics = [
      ['Выполнено заявок', `${pct(done.length)} %`, `${done.length} из ${total}`],
      ['Выполнено в срок', `${pct(onTime, done.length)} %`, `${onTime} из ${done.length} выполненных`],
      ['Среднее время выполнения', avgTime(done), 'от создания до статуса «Выполнена»'],
      ['Средняя нагрузка', (open.length / Math.max(1, specialists.length)).toFixed(1), 'активных заявок на одного специалиста']
    ];

    // Полоска диаграммы: название, длина в процентах, число
    const bar = (name, width, n, cls = '') =>
      `<div class="bar-row"><span>${esc(name)}</span><div class="bar"><i class="${cls}" style="width:${width}%"></i></div><b>${n}</b></div>`;
    const count = (key, id) => tickets.filter(t => t[key] === id).length;
    // Заявки каждого специалиста
    const work = specialists.map(u => {
      const mine = tickets.filter(t => t.executorId === u.id);
      return { u, mine, open: mine.filter(isOpen).length, done: mine.filter(t => t.statusId === STATUS.DONE) };
    });
    const maxLoad = Math.max(1, ...work.map(s => s.open));

    main.innerHTML = `
      ${pageHead('Статистика', 'Общая картина по заявкам IT-отдела')}
      ${kpis([['', 'Всего заявок', total], ['k-new', 'Без исполнителя', unassigned.length],
        ['k-work', 'В работе', open.length], ['k-red', 'Просрочено', tickets.filter(isOverdue).length]])}
      <div class="card"><h2>Показатели работы отдела</h2>
        <div class="metrics">${metrics.map(([name, value, note]) => `<div><span>${name}</span><b>${value}</b><small>${note}</small></div>`).join('')}</div>
      </div>
      <div class="grid-2">
        <div class="card"><h2>По статусам</h2>${statuses.map(s => bar(s.name, pct(count('statusId', s.id)), count('statusId', s.id), 'c-' + STATUS_CLASS[s.id])).join('')}</div>
        <div class="card"><h2>По категориям</h2>${categories.map(c => bar(c.name, pct(count('categoryId', c.id)), count('categoryId', c.id))).join('')}</div>
      </div>
      <div class="grid-2">
        <div class="card"><h2>Загрузка специалистов</h2>
          ${work.map(s => bar(shortName(s.u.fullName), Math.round(s.open / maxLoad * 100), s.open, 'c-work')).join('')}
          <p class="muted" style="margin:0;font-size:13px">Число активных заявок у каждого специалиста</p>
        </div>
        <div class="card"><h2>Ждут назначения</h2>
          ${unassigned.length ? `<ul class="list">${unassigned.sort(byNewest).map(t => `
            <li><div class="grow"><b>${ticketNo(t.id)} ${esc(t.title)}</b><span>${esc(shortName(userName(t.authorId)))} · ${fmtDate(t.createdAt)}</span></div>
            ${priorityBadge(t.priorityId)}<button class="btn btn-sm" data-ticket="${t.id}">Назначить</button></li>`).join('')}</ul>`
            : emptyState('Все заявки распределены')}
        </div>
      </div>
      <h2 class="section-h">Работа специалистов</h2>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>Специалист</th><th>Всего</th><th>Активных</th><th>Выполнено</th><th>Среднее время</th><th>Просрочено</th></tr></thead>
        <tbody>${work.map(s => `<tr><td class="t-title"><b>${esc(s.u.fullName)}</b></td>
          <td data-label="Всего">${s.mine.length}</td><td data-label="Активных">${s.open}</td>
          <td data-label="Выполнено">${s.done.length}</td><td data-label="Среднее время">${avgTime(s.done)}</td>
          <td data-label="Просрочено">${s.mine.filter(isOverdue).length}</td></tr>`).join('')}</tbody>
      </table></div>`;
  },

  /* ---------- Все заявки: назначение исполнителей ---------- */
  tickets(main) {
    ticketsPage(main, {
      title: 'Все заявки', sub: 'Назначение исполнителей и контроль статусов',
      hint: 'Нажмите на заявку, чтобы назначить исполнителя',
      getTickets: () => API.db.tickets, byExecutor: true
    });
  },

  /* ---------- Пользователи: поиск, смена роли, удаление, добавление ---------- */
  users(main) {
    main.innerHTML = `
      ${pageHead('Пользователи', 'Учётные записи и роли', `<button class="btn" id="add-user">${icon('plus')} Добавить пользователя</button>`)}
      <form class="filters" style="grid-template-columns:2fr 1fr" autocomplete="off">
        <input class="input search" name="q" type="search" placeholder="Поиск по ФИО или почте">
        <select class="input" name="role">${options('roles', 'Все роли')}</select>
      </form>
      <div class="users-box"></div>`;
    const form = $('.filters', main);

    // Таблица пользователей с учётом поиска и фильтра по роли
    const render = () => {
      const q = form.elements.q.value.toLowerCase().trim();
      const role = +form.elements.role.value;
      const list = API.db.users.filter(u => (!q || (u.fullName + u.email).toLowerCase().includes(q)) && (!role || u.roleId === role));
      $('.users-box', main).innerHTML = !list.length ? `<div class="table-wrap">${emptyState('Никого не найдено')}</div>` : `
        <div class="table-wrap"><table class="table">
          <thead><tr><th>ФИО</th><th>Почта</th><th>Телефон</th><th>Отдел</th><th>Роль</th><th></th></tr></thead>
          <tbody>${list.map(u => {
            const me = u.id === App.user.id; // свою роль менять и себя удалять нельзя
            return `<tr>
              <td class="t-title"><b>${esc(u.fullName)}</b></td>
              <td data-label="Почта">${esc(u.email)}</td>
              <td data-label="Телефон">${esc(u.phone || '—')}</td>
              <td data-label="Отдел">${esc(nameOf('departments', u.departmentId))}</td>
              <td data-label="Роль"><select class="input" data-role="${u.id}" ${me ? 'disabled' : ''}>${options('roles', null, u.roleId)}</select></td>
              <td data-label="">${me ? '<span class="muted">Это вы</span>' : `<button class="btn btn-sm btn-ghost" data-del="${u.id}">Удалить</button>`}</td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>`;

      // Смена роли: PATCH /api/users/:id
      $$('[data-role]', main).forEach(sel => sel.addEventListener('change', async () => {
        await API.update('users', +sel.dataset.role, { roleId: +sel.value });
        toast('Роль изменена');
      }));
      // Удаление: DELETE /api/users/:id (нельзя, если у пользователя есть заявки)
      $$('[data-del]', main).forEach(btn => btn.addEventListener('click', async () => {
        const id = +btn.dataset.del;
        if (API.db.tickets.some(t => t.authorId === id || t.executorId === id)) return toast('Нельзя удалить: у пользователя есть заявки');
        if (!confirm(`Удалить пользователя ${userName(id)}?`)) return;
        await API.remove('users', id);
        toast('Пользователь удалён');
        render();
      }));
    };
    form.addEventListener('input', render);
    form.addEventListener('submit', e => e.preventDefault());
    render();
    $('#add-user', main).addEventListener('click', () => Admin.userForm(() => Admin.users(main)));
  },

  /* ---------- Окно «Новый пользователь» ---------- */
  userForm(onSave) {
    const modal = openModal(`
      <div class="modal-head"><div><h2>Новый пользователь</h2><div class="muted">Пароль по умолчанию сотрудник сменит при входе</div></div>
        <button class="modal-close" data-close aria-label="Закрыть">&times;</button></div>
      <div class="modal-body">
        <form id="user-form" novalidate>
          ${field('ФИО *', '<input class="input" name="fullName" placeholder="Фамилия Имя Отчество">')}
          <div class="form-row">
            ${field('Почта *', '<input class="input" name="email" type="email" placeholder="name@firma.ru">')}
            ${field('Телефон', '<input class="input" name="phone" placeholder="+7 (900) 000-00-00">')}
          </div>
          <div class="form-row">
            ${field('Отдел *', `<select class="input" name="departmentId">${options('departments', 'Выберите отдел')}</select>`)}
            ${field('Роль *', `<select class="input" name="roleId">${options('roles', 'Выберите роль', ROLE.EMPLOYEE)}</select>`)}
          </div>
          ${field('Пароль *', '<input class="input" name="password" type="text" value="test123">')}
          <div class="form-actions"><button class="btn" type="submit">Сохранить</button><button class="btn btn-ghost" type="button" data-close>Отмена</button></div>
        </form>
      </div>`);

    // Проверка полей и POST /api/users
    $('#user-form', modal).addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target.elements;
      const ok = validate(e.target, {
        fullName: v => v.split(/\s+/).length < 2 ? 'Укажите фамилию и имя' : '',
        email: v => !isEmail(v) ? 'Неверный формат почты' : API.db.users.some(u => u.email === v) ? 'Такая почта уже есть' : '',
        departmentId: v => !v ? 'Выберите отдел' : '',
        roleId: v => !v ? 'Выберите роль' : '',
        password: v => v.length < 6 ? 'Минимум 6 символов' : ''
      });
      if (!ok) return;
      await API.create('users', {
        fullName: f.fullName.value.trim(), email: f.email.value.trim(), password: f.password.value,
        phone: f.phone.value.trim(), roleId: +f.roleId.value, departmentId: +f.departmentId.value
      });
      closeModal();
      toast('Пользователь добавлен');
      onSave();
    });
  },

  /* ---------- Справочники: категории, приоритеты, отделы ---------- */
  dicts(main) {
    const { categories, priorities, departments, tickets, users } = API.db;
    const addForm = (id, placeholder) => `
      <form class="inline-form" id="${id}" novalidate>
        <div class="field" style="flex:1;margin:0"><input class="input" name="name" placeholder="${placeholder}"></div>
        <button class="btn" type="submit">Добавить</button>
      </form>`;
    main.innerHTML = `
      ${pageHead('Справочники', 'Категории заявок, приоритеты и отделы')}
      <div class="grid-2">
        <div class="card">
          <h2>Категории заявок</h2>
          <ul class="list">${categories.map(c => `
            <li><div class="grow"><b>${esc(c.name)}</b><span>${esc(c.description)}</span></div>
            <span class="tag">${tickets.filter(t => t.categoryId === c.id).length} заяв.</span>
            <button class="btn btn-sm btn-ghost" data-del-cat="${c.id}">Удалить</button></li>`).join('')}</ul>
          ${addForm('cat-form', 'Новая категория')}
        </div>
        <div>
          <div class="card">
            <h2>Приоритеты</h2>
            <ul class="list">${priorities.map(p => `
              <li><div class="grow">${priorityBadge(p.id)}</div><span class="muted">срок ${p.deadlineHours} ч.</span></li>`).join('')}</ul>
          </div>
          <div class="card">
            <h2>Отделы</h2>
            <ul class="list">${departments.map(d => `
              <li><div class="grow"><b>${esc(d.name)}</b></div><span class="tag">${users.filter(u => u.departmentId === d.id).length} чел.</span></li>`).join('')}</ul>
            ${addForm('dep-form', 'Новый отдел')}
          </div>
        </div>
      </div>`;

    // Добавление категории или отдела (название не пустое и не повторяется)
    const onAdd = (formId, table, extra = {}) => $('#' + formId, main).addEventListener('submit', async e => {
      e.preventDefault();
      const ok = validate(e.target, {
        name: v => !v ? 'Введите название' : API.db[table].some(r => r.name.toLowerCase() === v.toLowerCase()) ? 'Такое название уже есть' : ''
      });
      if (!ok) return;
      await API.create(table, { name: e.target.elements.name.value.trim(), ...extra });
      toast('Добавлено');
      Admin.dicts(main);
    });
    onAdd('cat-form', 'categories', { description: 'Новая категория' });
    onAdd('dep-form', 'departments');

    // Удаление категории, если по ней нет заявок
    $$('[data-del-cat]', main).forEach(btn => btn.addEventListener('click', async () => {
      const id = +btn.dataset.delCat;
      if (tickets.some(t => t.categoryId === id)) return toast('Нельзя удалить: есть заявки этой категории');
      await API.remove('categories', id);
      toast('Категория удалена');
      Admin.dicts(main);
    }));
  }
};
