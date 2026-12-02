/* ===== Личный кабинет: вход, регистрация, шапка, меню и переключение разделов =====
 * Вошедший пользователь хранится только в переменной App.user (в памяти страницы),
 * поэтому после перезагрузки страницы нужно войти снова: браузерные хранилища не используются.
 */

/* ---------- Меню каждой роли: раздел → название, иконка, функция отрисовки ---------- */
const MENUS = {
  [ROLE.EMPLOYEE]: [
    { id: 'tickets', title: 'Мои заявки', icon: 'list', render: Employee.list },
    { id: 'new', title: 'Новая заявка', icon: 'plus', render: Employee.form },
    { id: 'profile', title: 'Профиль', icon: 'user', render: renderProfile }
  ],
  [ROLE.SPECIALIST]: [
    { id: 'tasks', title: 'Мои задачи', icon: 'tool', render: Specialist.list },
    { id: 'queue', title: 'Все заявки', icon: 'list', render: Specialist.queue },
    { id: 'profile', title: 'Профиль', icon: 'user', render: renderProfile }
  ],
  [ROLE.ADMIN]: [
    { id: 'stats', title: 'Статистика', icon: 'chart', render: Admin.stats },
    { id: 'all', title: 'Все заявки', icon: 'list', render: Admin.tickets },
    { id: 'users', title: 'Пользователи', icon: 'users', render: Admin.users },
    { id: 'dicts', title: 'Справочники', icon: 'book', render: Admin.dicts },
    { id: 'profile', title: 'Профиль', icon: 'user', render: renderProfile }
  ]
};

/* ---------- Почта тестовых пользователей для кнопок быстрого входа (пароль test123) ---------- */
const DEMO = { employee: 'ivanov@firma.ru', specialist: 'kozlov@firma.ru', admin: 'smirnova@firma.ru' };

/* ---------- Сессия входа (запрет повторного входа) ----------
 * Хранится не в браузере, а в базе: поле lastSeen у пользователя — время последней активности.
 * Пока кабинет открыт, раз в 30 секунд оно обновляется запросом PATCH /api/users/:id,
 * при выходе или закрытии вкладки очищается. Если lastSeen свежее 90 секунд —
 * пользователь уже авторизован, и повторно войти нельзя.
 */
const Session = {
  TTL: 90 * 1000,
  isActive(user) {
    return !!user.lastSeen && Date.now() - new Date(user.lastSeen).getTime() < this.TTL;
  },
  async start(id) {
    this.userId = id;
    const ping = () => API.update('users', id, { lastSeen: new Date().toISOString() }).catch(() => {});
    await ping();
    this.timer = setInterval(ping, 30 * 1000);
  },
  stop() {
    clearInterval(this.timer);
    API.update('users', this.userId, { lastSeen: null }).catch(() => {});
    this.userId = null;
  }
};
// Закрытие или перезагрузка вкладки — тоже выход. keepalive: запрос уйдёт, даже когда страница закроется
window.addEventListener('pagehide', () => {
  if (!Session.userId) return;
  fetch(`${API.baseUrl}/users/${Session.userId}`, {
    method: 'PATCH', keepalive: true,
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lastSeen: null })
  });
});

const App = {
  user: null,     // кто вошёл
  section: null,  // открытый раздел
  root: $('#app'),

  /* ---------- Запуск страницы и общие обработчики кликов ---------- */
  start() {
    Theme.init();
    document.addEventListener('click', e => {
      if (!App.user) return;
      // Кнопки с data-go="раздел" открывают раздел кабинета
      const go = e.target.closest('[data-go]');
      if (go) { e.preventDefault(); App.show(go.dataset.go); }
      // Строки и кнопки с data-ticket="номер" открывают карточку заявки
      const ticket = e.target.closest('[data-ticket]');
      if (ticket) openTicket(+ticket.dataset.ticket);
      // Клик мимо колокольчика закрывает список уведомлений
      if (!e.target.closest('#bell')) $('#bell-menu')?.classList.add('hidden');
    });
    // Кнопки браузера «Назад» и «Вперёд» переключают разделы
    window.addEventListener('hashchange', () => {
      const id = location.hash.slice(1);
      if (App.user && id && id !== App.section) App.show(id);
    });
    App.renderAuth();
  },

  /* ---------- Страница входа и регистрации (две вкладки) ---------- */
  renderAuth(tab = 'login') {
    const login = tab === 'login';
    App.root.innerHTML = `
      <header class="header">
        <div class="header-inner container">
          <a class="logo" href="index.html"><img src="img/logo.svg" alt=""><span>IT-Заявки<small>учёт заявок в IT-отдел</small></span></a>
          <div class="header-actions" style="margin-left:auto">${Theme.switchHtml()}<a class="back-link" href="index.html">← На главную</a></div>
        </div>
      </header>
      <main class="auth-page">
        <div class="auth-card">
          <h1>${login ? 'Вход в систему' : 'Регистрация'}</h1>
          <p class="auth-sub">${login ? 'Войдите под рабочей почтой' : 'Создайте учётную запись сотрудника'}</p>
          <div class="tabs">
            <button type="button" class="${login ? 'active' : ''}" data-tab="login">Вход</button>
            <button type="button" class="${login ? '' : 'active'}" data-tab="register">Регистрация</button>
          </div>
          <div id="auth-body"><div class="loader">Загрузка…</div></div>
        </div>
      </main>`;
    Theme.set(Theme.current);
    $$('[data-tab]').forEach(b => b.addEventListener('click', () => App.renderAuth(b.dataset.tab)));
    login ? App.loginForm() : App.registerForm();
  },

  // Показать ошибку над формой
  fail(message) {
    const box = $('.form-error');
    box.textContent = message;
    box.classList.remove('hidden');
  },

  /* ---------- Вход ---------- */
  loginForm() {
    $('#auth-body').innerHTML = `
      <form id="login-form" novalidate>
        <div class="form-error hidden"></div>
        ${field('Электронная почта', '<input class="input" name="email" type="email" placeholder="ivanov@firma.ru" autocomplete="username">')}
        ${field('Пароль', '<input class="input" name="password" type="password" placeholder="••••••" autocomplete="current-password">')}
        <div class="auth-row"><a href="#" id="forgot">Забыли пароль?</a></div>
        <button class="btn btn-block btn-lg" type="submit">Войти</button>
      </form>
      <div class="demo">
        <p>Быстрый вход для проверки (пароль test123)</p>
        <div class="demo-buttons">
          <button class="btn btn-outline btn-sm" type="button" data-demo="employee">Сотрудник</button>
          <button class="btn btn-outline btn-sm" type="button" data-demo="specialist">Специалист</button>
          <button class="btn btn-outline btn-sm" type="button" data-demo="admin">Админ</button>
        </div>
      </div>`;
    const form = $('#login-form');
    const f = form.elements;
    $('#forgot').addEventListener('click', e => { e.preventDefault(); toast('Для сброса пароля обратитесь в IT-отдел: доб. 100'); });
    // Быстрый вход: подставить почту и пароль тестового пользователя и отправить форму
    $$('[data-demo]').forEach(b => b.addEventListener('click', () => {
      f.email.value = DEMO[b.dataset.demo];
      f.password.value = 'test123';
      form.requestSubmit();
    }));

    // Проверка полей → есть ли такая почта → верный ли пароль → не вошёл ли уже → кабинет
    form.addEventListener('submit', async e => {
      e.preventDefault();
      $('.form-error').classList.add('hidden');
      const ok = validate(form, {
        email: v => !v ? 'Введите почту' : !isEmail(v) ? 'Неверный формат почты' : '',
        password: v => !v ? 'Введите пароль' : ''
      });
      if (!ok) return;
      const email = f.email.value.trim();
      try {
        if (!(await API.findUsers({ email })).length) return App.fail('Пользователь с такой почтой не зарегистрирован. Проверьте почту или пройдите регистрацию.');
        const [user] = await API.findUsers({ email, password: f.password.value });
        if (!user) return App.fail('Неверный пароль. Попробуйте ещё раз.');
        if (Session.isActive(user)) return App.fail('Этот пользователь уже авторизован. Сначала выйдите из личного кабинета, затем войдите снова.');
        App.enter(user);
        toast(`Добро пожаловать, ${user.fullName.split(' ').slice(1).join(' ') || user.fullName}!`);
      } catch (err) {
        App.fail(err.message);
      }
    });
  },

  /* ---------- Регистрация ---------- */
  async registerForm() {
    let departments;
    try { departments = await API.get('/departments'); }
    catch (err) { $('#auth-body').innerHTML = `<div class="form-error">${esc(err.message)}</div>`; return; }

    $('#auth-body').innerHTML = `
      <form id="reg-form" novalidate>
        <div class="form-error hidden"></div>
        ${field('ФИО *', '<input class="input" name="fullName" placeholder="Фамилия Имя Отчество" autocomplete="name">')}
        ${field('Рабочая почта *', '<input class="input" name="email" type="email" placeholder="name@firma.ru" autocomplete="email">')}
        <div class="form-row">
          ${field('Телефон', '<input class="input" name="phone" type="tel" placeholder="+7 (900) 000-00-00">')}
          ${field('Отдел *', `<select class="input" name="departmentId"><option value="">Выберите отдел</option>
            ${departments.map(d => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select>`)}
        </div>
        <div class="form-row">
          ${field('Пароль *', '<input class="input" name="password" type="password" placeholder="Не короче 6 символов" autocomplete="new-password">')}
          ${field('Повторите пароль *', '<input class="input" name="password2" type="password" autocomplete="new-password">')}
        </div>
        <button class="btn btn-block btn-lg" type="submit">Зарегистрироваться</button>
        <p class="hint center">Новые пользователи получают роль «Сотрудник». Роль специалиста назначает администратор.</p>
      </form>`;
    const form = $('#reg-form');
    const f = form.elements;

    // Проверка полей → почта не занята → POST /api/users → сразу в кабинет
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const ok = validate(form, {
        fullName: v => v.split(/\s+/).filter(Boolean).length < 2 ? 'Укажите фамилию и имя' : '',
        email: v => !isEmail(v) ? 'Неверный формат почты' : '',
        phone: v => v && v.replace(/\D/g, '').length < 10 ? 'Неверный номер телефона' : '',
        departmentId: v => !v ? 'Выберите отдел' : '',
        password: v => v.length < 6 ? 'Минимум 6 символов' : '',
        password2: v => v !== f.password.value ? 'Пароли не совпадают' : ''
      });
      if (!ok) return;
      try {
        const email = f.email.value.trim();
        if ((await API.findUsers({ email })).length) return setError(f.email, 'Пользователь с такой почтой уже есть');
        const user = await API.create('users', {
          fullName: f.fullName.value.trim().replace(/\s+/g, ' '), email, password: f.password.value,
          phone: f.phone.value.trim(), roleId: ROLE.EMPLOYEE, departmentId: +f.departmentId.value
        });
        App.enter(user);
        toast('Регистрация прошла успешно. Добро пожаловать!');
      } catch (err) {
        App.fail(err.message);
      }
    });
  },

  /* ---------- Вход в кабинет и выход ---------- */
  enter(user) {
    App.user = user;
    Session.start(user.id);
    App.renderLayout();
    App.show(location.hash.slice(1)); // раздел из адреса, если он есть у этой роли
  },

  logout() {
    if (!confirm('Выйти из личного кабинета?')) return;
    Session.stop();
    App.user = App.section = API.db = null;
    history.replaceState(null, '', location.pathname + location.search);
    App.renderAuth();
    toast('Вы вышли из системы');
  },

  /* ---------- Каркас кабинета: шапка и боковое меню ---------- */
  renderLayout() {
    const u = App.user;
    App.root.innerHTML = `
      <header class="header">
        <div class="header-inner cab-header">
          <a class="logo" href="#" data-go="${MENUS[u.roleId][0].id}"><img src="img/logo.svg" alt=""><span>IT-Заявки<small>учёт заявок в IT-отдел</small></span></a>
          <div class="header-user">
            ${Theme.switchHtml()}
            <div class="bell-wrap">
              <button class="icon-btn" id="bell" aria-label="Уведомления">${icon('bell', 20)}<i class="dot hidden"></i></button>
              <div class="bell-menu hidden" id="bell-menu"></div>
            </div>
            <div class="avatar">${esc(initials(u.fullName))}</div>
            <div class="who"><span class="name">${esc(u.fullName)}</span><span class="role" id="who-role"></span></div>
            <button class="btn btn-ghost btn-sm" id="logout">${icon('logout')}<span class="logout-text">Выйти</span></button>
          </div>
        </div>
      </header>
      <div class="cabinet">
        <aside class="sidebar">
          <div class="sidebar-title">Личный кабинет</div>
          <nav class="menu">
            ${MENUS[u.roleId].map(m => `<button type="button" data-go="${m.id}">${icon(m.icon)}<span>${m.title}</span><span class="count hidden"></span></button>`).join('')}
          </nav>
        </aside>
        <main class="main" id="main"></main>
      </div>`;
    Theme.set(Theme.current);
    $('#logout').addEventListener('click', App.logout);
    $('#bell').addEventListener('click', () => $('#bell-menu').classList.toggle('hidden'));
  },

  /* ---------- Показать раздел: свежие данные с сервера + отрисовка ---------- */
  async show(id) {
    const menu = MENUS[App.user.roleId];
    const item = menu.find(m => m.id === id) || menu[0];
    App.section = item.id;
    if (location.hash !== '#' + item.id) history.pushState(null, '', '#' + item.id);
    $$('.menu [data-go]').forEach(b => b.classList.toggle('active', b.dataset.go === item.id));
    const main = $('#main');
    if (!API.db) main.innerHTML = '<div class="loader">Загрузка данных…</div>';
    try {
      await API.load();
      App.user = find('users', App.user.id) || App.user; // роль могли изменить
      item.render(main);
      App.updateHeader();
      scrollTo(0, 0);
    } catch (err) {
      main.innerHTML = `<div class="server-error"><b>Нет связи с сервером</b>${esc(err.message)}
        <button class="btn btn-sm" onclick="App.show('${item.id}')">Повторить</button></div>`;
    }
  },

  /* ---------- Счётчик в меню и колокольчик уведомлений ----------
   * Сотрудник: заявки, которые ждут его ответа. Специалист: новые и просроченные задачи.
   * Администратор: заявки без исполнителя.
   */
  updateHeader() {
    const u = App.user;
    const tickets = API.db.tickets;
    $('#who-role').textContent = `${nameOf('roles', u.roleId)} · ${nameOf('departments', u.departmentId)}`;

    let menuId, count, notes, title;
    if (u.roleId === ROLE.EMPLOYEE) {
      const mine = tickets.filter(t => t.authorId === u.id);
      [menuId, count, title] = ['tickets', mine.filter(isOpen).length, 'Ждут вашего ответа'];
      notes = mine.filter(t => t.statusId === STATUS.WAIT);
    } else if (u.roleId === ROLE.SPECIALIST) {
      const mine = tickets.filter(t => t.executorId === u.id);
      [menuId, count, title] = ['tasks', mine.filter(isOpen).length, 'Новые и просроченные задачи'];
      notes = mine.filter(t => t.statusId === STATUS.NEW || isOverdue(t));
    } else {
      notes = tickets.filter(t => !t.executorId && isOpen(t));
      [menuId, count, title] = ['all', notes.length, 'Заявки без исполнителя'];
    }
    const box = $(`.menu [data-go="${menuId}"] .count`);
    box.textContent = count || '';
    box.classList.toggle('hidden', !count);
    $('#bell .dot').classList.toggle('hidden', !notes.length);
    $('#bell-menu').innerHTML = `<div class="bell-title">${title}</div>` + (notes.length
      ? notes.sort(byNewest).slice(0, 6).map(t => `
          <button type="button" class="bell-item" data-ticket="${t.id}">
            <b>${ticketNo(t.id)} ${esc(t.title)}</b><span>${esc(nameOf('statuses', t.statusId))} · ${fmtDate(t.createdAt)}</span>
          </button>`).join('')
      : '<div class="bell-empty">Новых уведомлений нет</div>');
  }
};

App.start();
