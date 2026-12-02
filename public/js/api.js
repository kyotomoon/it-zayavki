/* ===== Работа с данными через REST API (json-server) =====
 * Все данные сайт получает с сервера запросами fetch (адреса из routes.json):
 *   GET /api/tickets — список,  GET /api/users?email=... — поиск по полю,
 *   POST — добавить запись,  PATCH — изменить,  DELETE — удалить.
 * localStorage, sessionStorage и cookie не используются.
 */
const API = {
  /* ---------- Адрес сервера ----------
   * 1) адрес из config.js (сайт на Netlify);
   * 2) сайт открыт через Live Server или файлом — json-server на этом же компьютере;
   * 3) сайт открыт с самого json-server (порт 3000 или Render) — тот же сайт, путь /api.
   */
  baseUrl: API_URL || (['localhost', '127.0.0.1', ''].includes(location.hostname) && location.port !== '3000'
    ? 'http://127.0.0.1:3000/api' : '/api'),

  tables: ['roles', 'departments', 'users', 'categories', 'priorities', 'statuses', 'tickets', 'comments', 'statusHistory'],
  db: null, // загруженные таблицы: API.db.tickets, API.db.users и т. д.

  /* ---------- Один запрос к серверу ---------- */
  async request(method, path, body) {
    const res = await fetch(this.baseUrl + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    }).catch(() => {
      throw new Error('Сервер недоступен. Запустите start.bat');
    });
    if (!res.ok) throw new Error(`Ошибка запроса ${method} ${path}`);
    return res.status === 204 ? null : res.json();
  },

  get(path) { return this.request('GET', path); },

  /* ---------- Загрузка всех таблиц ----------
   * Вызывается при каждом переходе по разделам, поэтому на экране всегда свежие данные.
   */
  async load() {
    const parts = await Promise.all(this.tables.map(t => this.get('/' + t)));
    this.db = Object.fromEntries(this.tables.map((t, i) => [t, parts[i]]));
    return this.db;
  },

  /* ---------- Добавить, изменить, удалить запись ----------
   * После ответа сервера та же правка вносится в API.db, чтобы не загружать всё заново.
   */
  async create(table, data) {
    const row = await this.request('POST', `/${table}`, data);
    this.db?.[table]?.push(row);
    return row;
  },

  async update(table, id, patch) {
    const row = await this.request('PATCH', `/${table}/${id}`, patch);
    Object.assign(this.db?.[table]?.find(r => r.id === id) || {}, row);
    return row;
  },

  async remove(table, id) {
    await this.request('DELETE', `/${table}/${id}`);
    if (this.db?.[table]) this.db[table] = this.db[table].filter(r => r.id !== id);
  },

  /* ---------- Поиск пользователей: GET /api/users?email=...&password=... ---------- */
  findUsers(params) {
    return this.get('/users?' + new URLSearchParams(params));
  }
};
