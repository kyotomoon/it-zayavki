/* ===== Личный кабинет специалиста IT-отдела: «Мои задачи» и «Все заявки» ===== */

const Specialist = {
  /* ---------- Мои задачи: заявки, где я исполнитель ---------- */
  list(main) {
    const mine = () => API.db.tickets.filter(t => t.executorId === App.user.id);
    const count = s => mine().filter(t => t.statusId === s).length;
    ticketsPage(main, {
      title: 'Мои задачи', sub: 'Заявки, которые администратор назначил вам',
      kpis: [['k-work', 'В работе', count(STATUS.WORK)], ['k-wait', 'Ожидают ответа', count(STATUS.WAIT)],
        ['k-red', 'Просрочено', mine().filter(isOverdue).length], ['k-done', 'Выполнено', count(STATUS.DONE)]],
      hint: 'Нажмите на заявку, чтобы изменить статус',
      getTickets: mine, executor: false
    });
  },

  /* ---------- Все заявки отдела: только просмотр и комментарии ---------- */
  queue(main) {
    ticketsPage(main, {
      title: 'Все заявки', sub: 'Общая очередь IT-отдела (только просмотр и комментарии)',
      getTickets: () => API.db.tickets, byExecutor: true
    });
  }
};
