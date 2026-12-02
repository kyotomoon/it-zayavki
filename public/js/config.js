/* ===== Адрес сервера с данными (json-server) =====
 * На Netlify своего сервера нет, поэтому сайт берёт данные с json-server на Render.
 * В остальных случаях (свой компьютер или Render) адрес выбирает api.js, здесь пусто.
 */
const API_URL = location.hostname.endsWith('netlify.app') ? 'https://it-zayavki.onrender.com/api' : '';
