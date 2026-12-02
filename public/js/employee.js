/* ===== Личный кабинет сотрудника: «Мои заявки» и «Новая заявка» ===== */

const Employee = {
  /* ---------- Мои заявки: счётчики по статусам, поиск, фильтры, таблица ---------- */
  list(main) {
    const mine = () => API.db.tickets.filter(t => t.authorId === App.user.id);
    const count = s => mine().filter(t => t.statusId === s).length;
    ticketsPage(main, {
      title: 'Мои заявки', sub: 'Здесь видно, на каком этапе каждая ваша заявка',
      button: `<button class="btn" data-go="new">${icon('plus')} Новая заявка</button>`,
      kpis: [['k-new', 'Новые', count(STATUS.NEW)], ['k-work', 'В работе', count(STATUS.WORK)],
        ['k-wait', 'Ожидают ответа', count(STATUS.WAIT)], ['k-done', 'Выполнены', count(STATUS.DONE)]],
      getTickets: mine, author: false
    });
  },

  /* ---------- Новая заявка: форма ---------- */
  form(main) {
    main.innerHTML = `
      ${pageHead('Новая заявка', 'Опишите проблему — специалист IT-отдела возьмёт её в работу')}
      <div class="card" style="max-width:760px">
        <form id="ticket-form" novalidate>
          ${field('Тема заявки *', '<input class="input" name="title" maxlength="100" placeholder="Например: Не печатает принтер в кабинете 105">')}
          <div class="form-row">
            ${field('Категория *', `<select class="input" name="categoryId">${options('categories', 'Выберите категорию')}</select>`, '<div class="hint" id="cat-hint"></div>')}
            ${field('Приоритет *', `<select class="input" name="priorityId">${options('priorities', 'Выберите приоритет', 2)}</select>`, '<div class="hint" id="prio-hint"></div>')}
          </div>
          ${field('Описание проблемы *', '<textarea class="input" name="description" maxlength="1000" placeholder="Что случилось, когда началось, номер кабинета или компьютера"></textarea>')}
          ${field('Файл или скриншот', '<input class="input" name="file" type="file" accept="image/*,.pdf">', '<div class="hint">JPG, PNG или PDF, не больше 5 МБ</div>')}
          <div class="form-actions">
            <button class="btn" type="submit">Отправить заявку</button>
            <button class="btn btn-ghost" type="button" data-go="tickets">Отмена</button>
          </div>
        </form>
      </div>`;
    const form = $('#ticket-form', main);
    const f = form.elements;

    // Подсказки под списками: описание категории и срок по приоритету
    const showHints = () => {
      $('#cat-hint').textContent = find('categories', +f.categoryId.value)?.description ?? '';
      const prio = find('priorities', +f.priorityId.value);
      $('#prio-hint').textContent = prio ? `Срок выполнения — до ${prio.deadlineHours} ч.` : '';
    };
    form.addEventListener('change', showHints);
    showHints();

    // Отправка: проверка полей → POST заявки → первая запись в истории статусов
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const ok = validate(form, {
        title: v => !v ? 'Укажите тему заявки' : v.length < 5 ? 'Тема должна быть не короче 5 символов' : '',
        categoryId: v => !v ? 'Выберите категорию' : '',
        priorityId: v => !v ? 'Выберите приоритет' : '',
        description: v => !v ? 'Опишите проблему' : v.length < 10 ? 'Опишите подробнее (минимум 10 символов)' : '',
        file: (v, input) => input.files[0]?.size > 5 * 1024 * 1024 ? 'Файл больше 5 МБ' : ''
      });
      if (!ok) return;
      const now = nowIso();
      const me = App.user.id;
      const ticket = await API.create('tickets', {
        title: f.title.value.trim(), description: f.description.value.trim(),
        createdAt: now, updatedAt: now, authorId: me, executorId: null,
        categoryId: +f.categoryId.value, priorityId: +f.priorityId.value, statusId: STATUS.NEW
      });
      await API.create('statusHistory', { ticketId: ticket.id, statusId: STATUS.NEW, userId: me, changedAt: now });
      // Сам файл json-server принять не может, поэтому в комментарии сохраняется его название
      const file = f.file.files[0];
      if (file) await API.create('comments', { ticketId: ticket.id, userId: me, text: `Прикреплён файл: ${file.name}`, createdAt: now });
      toast(`Заявка ${ticketNo(ticket.id)} отправлена`);
      App.show('tickets');
    });
  }
};
