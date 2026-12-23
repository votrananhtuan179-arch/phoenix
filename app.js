const navLinks = [...document.querySelectorAll('[data-page]')];
const pages = [...document.querySelectorAll('.page')];
function showPage(id) {
  const pageId = pages.some(page => page.id === id) ? id : 'home';
  pages.forEach(page => page.classList.toggle('active', page.id === pageId));
  navLinks.forEach(link => link.classList.toggle('active', link.dataset.page === pageId && link.classList.contains('nav-link')));
  history.replaceState(null, '', `#${pageId}`);
  window.scrollTo({top: 0, behavior: 'smooth'});
  if (pageId === 'home' && !historyChartInitialized) scheduleHistoryScrollToYesterday();
}
navLinks.forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  showPage(link.dataset.page);
}));
showPage(location.hash.slice(1) || 'home');

const planList = document.getElementById('plan-list');
const todayTasks = document.getElementById('today-tasks');
const timelineList = document.querySelector('.timeline');
function addTaskActions(row) {
  const en = localStorage.getItem('phoenix.language.v1') === 'en';
  const actions = document.createElement('span');
  actions.className = 'task-actions';
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.className = 'edit-task';
  edit.setAttribute('aria-label', en ? 'Edit task' : 'Chỉnh sửa nhiệm vụ');
  edit.title = en ? 'Edit task' : 'Chỉnh sửa nhiệm vụ';
  edit.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16.5-.8 4.3 4.3-.8L19.7 7.8a2.3 2.3 0 0 0-3.2-3.2L4 16.5Z"/><path d="m14.8 6.3 3.1 3.1"/></svg>';
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'delete-task';
  remove.setAttribute('aria-label', en ? 'Delete task' : 'Xóa nhiệm vụ');
  remove.title = en ? 'Delete task' : 'Xóa nhiệm vụ';
  remove.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"/></svg>';
  actions.append(edit, remove);
  row.append(actions);
}
function addTaskInfoButton(row) {
  const en = localStorage.getItem('phoenix.language.v1') === 'en';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'task-info-button';
  button.setAttribute('aria-label', en ? 'View task details' : 'Xem thông tin nhiệm vụ');
  button.title = en ? 'Task details' : 'Thông tin nhiệm vụ';
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg>';
  const titleGroup = row.querySelector('.task-name-group');
  if (titleGroup) titleGroup.append(button);
  else row.append(button);
}
function renumberTasks() {
  [...planList.querySelectorAll('.plan-row')].forEach((row, index) => {
    row.querySelector('.number').textContent = String(index + 1).padStart(2, '0');
  });
}
const initialPlanRows = [...planList.querySelectorAll('.plan-row')];
const initialTodayRows = [...todayTasks.querySelectorAll('.task-row')];
const initialTimelineRows = [...timelineList.querySelectorAll('.time-slot')];
initialPlanRows.forEach((row, index) => {
  const id = `task-${index + 1}`;
  row.dataset.taskId = id;
  initialTodayRows[index].dataset.taskId = id;
  initialTimelineRows[index].dataset.taskId = id;
  addTaskActions(row);
});
function formatTaskTimeHtml(start, end) {
  return end ? `${start} <i>—</i> ${end}` : start;
}
function formatTaskTimeText(start, end) {
  return end ? `${start} — ${end}` : start;
}
function sortTasksByTime() {
  const planRows = [...planList.querySelectorAll('.plan-row')];
  planRows.sort((a, b) => {
    const startDiff = (a.dataset.start || '').localeCompare(b.dataset.start || '');
    if (startDiff !== 0) return startDiff;
    const endA = a.dataset.end || '99:99';
    const endB = b.dataset.end || '99:99';
    const endDiff = endA.localeCompare(endB);
    if (endDiff !== 0) return endDiff;
    return (a.querySelector('label span:last-child')?.textContent || '').localeCompare(b.querySelector('label span:last-child')?.textContent || '');
  });
  planRows.forEach(row => {
    planList.append(row);
    const id = row.dataset.taskId;
    const todayRow = todayTasks.querySelector(`[data-task-id="${id}"]`);
    if (todayRow) todayTasks.append(todayRow);
    const slot = timelineList.querySelector(`[data-task-id="${id}"]`);
    if (slot) timelineList.append(slot);
  });
  renumberTasks();
}
function renderTask(task) {
  const end = task.end || '';
  const row = document.createElement('div');
  row.className = 'plan-row';
  row.dataset.taskId = task.id;
  row.dataset.start = task.start;
  row.dataset.end = end;
  row.dataset.createdAt = task.createdAt || '';
  row.dataset.createdBy = task.createdBy || 'Chưa đăng nhập';
  row.innerHTML = '<span class="number"></span><div class="task-name-group"><label><input type="checkbox"><span class="check"></span><span></span></label></div><time></time>';
  row.querySelector('.number').textContent = String(planList.querySelectorAll('.plan-row').length + 1).padStart(2, '0');
  row.querySelector('label span:last-child').textContent = task.title;
  row.querySelector('input').checked = Boolean(task.done);
  row.querySelector('time').innerHTML = formatTaskTimeHtml(task.start, end);
  addTaskInfoButton(row);
  addTaskActions(row);
  planList.append(row);

  const today = document.createElement('label');
  today.className = 'task-row';
  today.dataset.taskId = task.id;
  today.innerHTML = '<input type="checkbox"><span class="check"></span><span class="task-title"></span><time></time>';
  today.querySelector('input').checked = Boolean(task.done);
  today.querySelector('.task-title').textContent = task.title;
  today.querySelector('time').textContent = task.start;
  today.classList.toggle('done', Boolean(task.done));
  todayTasks.append(today);

  const slot = document.createElement('div');
  slot.className = 'time-slot';
  slot.dataset.taskId = task.id;
  slot.dataset.start = task.start;
  slot.innerHTML = `<time>${task.start}</time><span class="timeline-dot ${task.done ? '' : 'muted'}"></span><div class="time-event"><strong></strong><span>${formatTaskTimeText(task.start, end)}</span></div>`;
  slot.querySelector('.time-event strong').textContent = task.title;
  timelineList.append(slot);
  sortTasksByTime();
}
var activeTaskDayKey = streakDateKey(new Date());
var renderDayView = null;
var midnightResetTimer = null;
function clearDailyTasksUI() {
  planList.replaceChildren();
  timelineList.replaceChildren();
  todayTasks.querySelectorAll('.task-row').forEach(item => item.remove());
}
function persistTasks() {
  const todayKey = streakDateKey(new Date());
  activeTaskDayKey = todayKey;
  const tasks = [...planList.querySelectorAll('.plan-row')].map(row => ({
    id: row.dataset.taskId,
    title: row.querySelector('label span:last-child').textContent,
    start: row.dataset.start || row.querySelector('time').textContent.split('—')[0].trim(),
    end: row.dataset.end !== undefined ? row.dataset.end : (row.querySelector('time').textContent.split('—')[1]?.trim() || ''),
    done: row.querySelector('input').checked,
    createdAt: row.dataset.createdAt || '',
    createdBy: row.dataset.createdBy || 'Chưa đăng nhập'
  }));
  if (!tasks.length) {
    localStorage.removeItem('phoenix.tasks.v1');
    return;
  }
  localStorage.setItem('phoenix.tasks.v1', JSON.stringify({date: todayKey, tasks}));
}
function streakDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function shiftStreakDate(key, amount) {
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + amount);
  return streakDateKey(date);
}
function updateStreak(done, total, threshold) {
  const storageKey = 'phoenix.streak-days.v1';
  let days = {};
  try {
    days = JSON.parse(localStorage.getItem(storageKey) || '{}') || {};
  } catch {
    days = {};
  }
  const todayKey = streakDateKey(new Date());
  const pastDates = Object.keys(days).filter(key => key < todayKey).sort();
  if (pastDates.length) {
    let key = shiftStreakDate(pastDates[pastDates.length - 1], 1);
    let guard = 0;
    while (key < todayKey && guard < 3660) {
      if (!days[key]) days[key] = 'gray';
      key = shiftStreakDate(key, 1);
      guard++;
    }
  }
  const todayStatus = total > 0 && done / total >= threshold ? 'red' : 'gray';
  days[todayKey] = todayStatus;
  const sortedDays = Object.keys(days).filter(key => key < todayKey).sort();
  let current = 0;
  let best = 0;
  let gray = 0;
  for (const key of sortedDays) {
    if (days[key] === 'red') {
      if (gray >= 3) current = 0;
      gray = 0;
      current++;
      best = Math.max(best, current);
    } else {
      gray++;
      if (gray >= 3) current = 0;
    }
  }
  if (todayStatus === 'red') {
    if (gray >= 3) current = 0;
    gray = 0;
    current++;
    best = Math.max(best, current);
  }
  localStorage.setItem(storageKey, JSON.stringify(days));
  document.getElementById('current-streak').textContent = String(current);
  document.getElementById('best-streak').textContent = String(best);
  document.getElementById('gray-streak').textContent = String(gray);
  const currentStreakCard = document.querySelector('.streak-current');
  const currentStreakImg = currentStreakCard?.querySelector('.phoenix-display > img');
  const isIncomplete = todayStatus !== 'red';
  if (currentStreakCard) currentStreakCard.classList.toggle('is-incomplete', isIncomplete);
  if (currentStreakImg) {
    const nextSrc = isIncomplete ? 'assets/phoenix-gray.png' : 'assets/phoenix-transparent.png';
    if (!currentStreakImg.getAttribute('src')?.endsWith(nextSrc)) currentStreakImg.src = nextSrc;
    const en = localStorage.getItem('phoenix.language.v1') === 'en';
    currentStreakImg.alt = isIncomplete
      ? (en ? 'Ash gray phoenix (today’s goal not reached yet)' : 'Phượng hoàng xám (chưa hoàn thành nhiệm vụ hôm nay)')
      : (en ? 'Fire phoenix' : 'Phượng hoàng lửa');
  }
}
var historyChartInitialized = false;
var historyUserInteracted = false;
var historyScrollRaf = null;
var historyScrollTimer = null;
var historySuppressClick = false;
var historySuppressClickTimer = null;
function scrollHistoryToYesterday() {
  if (historyUserInteracted) return false;
  const scrollContainer = document.getElementById('history-scroll');
  const grid = document.getElementById('history-grid');
  const homePage = document.getElementById('home');
  if (!scrollContainer || !grid || !homePage?.classList.contains('active') || scrollContainer.clientWidth === 0) return false;
  const yesterdayDay = grid.querySelector('.history-day.yesterday');
  if (!yesterdayDay) return false;
  const offset = yesterdayDay.getBoundingClientRect().left - grid.getBoundingClientRect().left;
  scrollContainer.scrollLeft = Math.max(0, Math.round(offset));
  historyChartInitialized = true;
  return true;
}
function scheduleHistoryScrollToYesterday() {
  if (historyUserInteracted) return;
  cancelAnimationFrame(historyScrollRaf);
  clearTimeout(historyScrollTimer);
  historyScrollRaf = requestAnimationFrame(() => {
    scrollHistoryToYesterday();
    historyScrollTimer = setTimeout(scrollHistoryToYesterday, 120);
  });
}
function readDailyHistory() {
  try {
    const history = JSON.parse(localStorage.getItem('phoenix.dailyProgress.v1') || '{}');
    return history && typeof history === 'object' && !Array.isArray(history) ? history : {};
  } catch {
    return {};
  }
}
function recordDailyProgress(rows) {
  const key = streakDateKey(new Date());
  const tasks = rows.map(row => ({
    title: row.querySelector('label span:last-child').textContent,
    done: row.querySelector('input').checked
  }));
  const total = tasks.length;
  const done = tasks.filter(task => task.done).length;
  const history = readDailyHistory();
  if (total === 0) {
    delete history[key];
  } else {
    history[key] = {total, done, percent: Math.round(done / total * 100), tasks};
  }
  localStorage.setItem('phoenix.dailyProgress.v1', JSON.stringify(history));
  renderDailyProgressChart();
}
function showDailyProgressDetails(key, data) {
  const en = localStorage.getItem('phoenix.language.v1') === 'en';
  const date = new Date(`${key}T12:00:00`);
  document.getElementById('daily-detail-title').textContent = new Intl.DateTimeFormat(en ? 'en-US' : 'vi-VN', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}).format(date);
  const list = document.getElementById('daily-detail-list');
  list.replaceChildren();
  if (!data) {
    const isFuture = key > streakDateKey(new Date());
    document.getElementById('daily-detail-summary').textContent = isFuture
      ? (en ? 'This day is in the future. Progress will appear after the day begins.' : 'Ngày này chưa đến. Tiến độ sẽ được ghi nhận khi ngày bắt đầu.')
      : (en ? 'No task data was recorded for this day.' : 'Chưa có dữ liệu nhiệm vụ cho ngày này.');
  } else {
    document.getElementById('daily-detail-summary').textContent = en
      ? `${data.percent}% complete · ${data.done} of ${data.total} tasks`
      : `Hoàn thành ${data.percent}% · ${data.done}/${data.total} nhiệm vụ`;
    if (!data.tasks.length) {
      const empty = document.createElement('li');
      empty.className = 'daily-detail-empty';
      empty.textContent = en ? 'No tasks recorded.' : 'Không có nhiệm vụ được ghi nhận.';
      list.append(empty);
    } else data.tasks.forEach(task => {
      const item = document.createElement('li');
      item.className = `daily-detail-item${task.done ? ' is-done' : ''}`;
      const mark = document.createElement('span');
      mark.className = 'daily-detail-check';
      mark.textContent = task.done ? '✓' : '○';
      const title = document.createElement('span');
      title.textContent = task.title;
      item.append(mark, title);
      list.append(item);
    });
  }
  document.getElementById('daily-detail-dialog').showModal();
}
function renderDailyProgressChart() {
  const grid = document.getElementById('history-grid');
  if (!grid) return;
  const en = localStorage.getItem('phoenix.language.v1') === 'en';
  const history = readDailyHistory();
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const todayKey = streakDateKey(today);
  const recordedDays = Object.keys(history).filter(key => /^\d{4}-\d{2}-\d{2}$/.test(key) && key <= todayKey).sort();
  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() - 30);
  if (recordedDays.length) {
    const firstRecordedDate = new Date(`${recordedDays[0]}T12:00:00`);
    if (firstRecordedDate < startDate) startDate.setTime(firstRecordedDate.getTime());
  }
  const endDate = new Date(today);
  endDate.setDate(endDate.getDate() + 30);
  const shortDate = date => `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
  const scrollContainer = document.getElementById('history-scroll');
  const prevScrollLeft = historyChartInitialized && scrollContainer ? scrollContainer.scrollLeft : 0;
  grid.replaceChildren();
  for (let date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
    const dayDate = new Date(date);
    const key = streakDateKey(dayDate);
    const data = history[key];
    const isFuture = key > streakDateKey(new Date());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday = key === streakDateKey(yesterday);
    const day = document.createElement('div');
    day.className = `history-day${data ? ' has-data' : ' no-data'}${isFuture ? ' future' : ''}${isYesterday ? ' yesterday' : ''}`;
    const bar = document.createElement('button');
    bar.type = 'button';
    bar.className = 'history-bar';
    bar.dataset.day = key;
    bar.dataset.tooltip = data
      ? `${shortDate(dayDate)}: ${data.percent}% (${data.done}/${data.total})`
      : `${shortDate(dayDate)}: —`;
    bar.style.setProperty('--bar-height', `${data?.percent || 0}%`);
    bar.setAttribute('aria-label', data
      ? (en ? `${key}, ${data.percent}% complete, ${data.total} tasks` : `${key}, hoàn thành ${data.percent}%, ${data.total} nhiệm vụ`)
      : (isFuture
        ? (en ? `${key}, upcoming day` : `${key}, ngày sắp tới`)
        : (en ? `${key}, no recorded tasks` : `${key}, chưa có dữ liệu`)));
    const clip = document.createElement('span');
    clip.className = 'history-bar-clip';
    const fill = document.createElement('span');
    fill.className = 'history-bar-fill';
    clip.append(fill);
    bar.append(clip);
    const percent = document.createElement('span');
    percent.className = 'history-day-percent';
    percent.textContent = data ? `${data.percent}%` : '—';
    const label = document.createElement('span');
    label.className = 'history-day-label';
    label.textContent = shortDate(dayDate);
    day.append(bar, percent, label);
    grid.append(day);
  }
  if (!historyChartInitialized) {
    scrollHistoryToYesterday();
    scheduleHistoryScrollToYesterday();
  } else if (scrollContainer) {
    scrollContainer.scrollLeft = prevScrollLeft;
  }
  const srSummary = document.getElementById('history-sr-summary');
  if (srSummary) {
    if (recordedDays.length) {
      const latestKey = recordedDays[recordedDays.length - 1];
      const latest = history[latestKey];
      srSummary.textContent = en
        ? `${recordedDays.length} recorded days. Latest ${latestKey}: ${latest.percent}% complete.`
        : `Có ${recordedDays.length} ngày được ghi nhận. Gần nhất ${latestKey}: hoàn thành ${latest.percent}%.`;
    } else {
      srSummary.textContent = en ? 'No daily progress recorded yet.' : 'Chưa có dữ liệu tiến độ theo ngày.';
    }
  }
  if (typeof updateHistoryNavButtons === 'function') updateHistoryNavButtons();
}
document.getElementById('history-grid').addEventListener('click', event => {
  if (historySuppressClick) { historySuppressClick = false; return; }
  const bar = event.target.closest('.history-bar');
  if (bar) showDailyProgressDetails(bar.dataset.day, readDailyHistory()[bar.dataset.day]);
});
document.getElementById('close-daily-detail').addEventListener('click', () => document.getElementById('daily-detail-dialog').close());
document.getElementById('dismiss-daily-detail').addEventListener('click', () => document.getElementById('daily-detail-dialog').close());
const historyScroll = document.getElementById('history-scroll');
let historyPointerStart = null;
const markHistoryUserInteracted = () => {
  historyUserInteracted = true;
  cancelAnimationFrame(historyScrollRaf);
  clearTimeout(historyScrollTimer);
};
historyScroll.addEventListener('wheel', markHistoryUserInteracted, {passive: true});
historyScroll.addEventListener('touchstart', markHistoryUserInteracted, {passive: true});
historyScroll.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  markHistoryUserInteracted();
  historyPointerStart = {x: event.clientX, scrollLeft: historyScroll.scrollLeft, moved: false};
});
historyScroll.addEventListener('pointermove', event => {
  if (!historyPointerStart) return;
  const delta = event.clientX - historyPointerStart.x;
  if (Math.abs(delta) > 8 && !historyPointerStart.moved) {
    historyPointerStart.moved = true;
    historyScroll.classList.add('is-dragging');
    historyScroll.setPointerCapture(event.pointerId);
  }
  if (historyPointerStart.moved) {
    historyScroll.scrollLeft = historyPointerStart.scrollLeft - delta;
    historySuppressClick = true;
  }
});
const finishHistoryDrag = () => {
  historyPointerStart = null;
  historyScroll.classList.remove('is-dragging');
  clearTimeout(historySuppressClickTimer);
  historySuppressClickTimer = setTimeout(() => { historySuppressClick = false; }, 250);
};
historyScroll.addEventListener('pointerup', finishHistoryDrag);
historyScroll.addEventListener('pointercancel', finishHistoryDrag);
const historyPrevBtn = document.getElementById('history-prev');
const historyNextBtn = document.getElementById('history-next');
function updateHistoryNavButtons() {
  if (!historyPrevBtn || !historyNextBtn) return;
  const maxScroll = Math.max(0, historyScroll.scrollWidth - historyScroll.clientWidth);
  historyPrevBtn.disabled = historyScroll.scrollLeft <= 2;
  historyNextBtn.disabled = historyScroll.scrollLeft >= maxScroll - 2;
}
function scrollHistoryBy(direction) {
  markHistoryUserInteracted();
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const step = Math.max(168, Math.round(historyScroll.clientWidth * 0.6));
  historyScroll.scrollBy({left: direction * step, behavior: prefersReduced ? 'auto' : 'smooth'});
}
historyPrevBtn?.addEventListener('click', () => scrollHistoryBy(-1));
historyNextBtn?.addEventListener('click', () => scrollHistoryBy(1));
historyScroll.addEventListener('scroll', updateHistoryNavButtons, {passive: true});
historyScroll.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    scrollHistoryBy(-0.5);
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    scrollHistoryBy(0.5);
  }
});
window.addEventListener('resize', updateHistoryNavButtons);
function syncTasks() {
  const planRows = [...planList.querySelectorAll('.plan-row')];
  const done = planRows.filter(row => row.querySelector('input').checked).length;
  const total = planRows.length;
  const ratio = total ? done / total : 0;
  const threshold = total >= 10 ? .7 : .8;
  const en = localStorage.getItem('phoenix.language.v1') === 'en';
  document.getElementById('plan-count').textContent = `${total} ${en ? 'tasks' : 'nhiệm vụ'}`;
  document.getElementById('task-summary').textContent = en
    ? `Completed ${done} of ${total} tasks to keep your streak.`
    : `Hoàn thành ${done} trên ${total} việc để giữ chuỗi đỏ.`;
  document.getElementById('today-progress').style.width = `${Math.round(ratio * 100)}%`;
  document.getElementById('progress-label').textContent = `${Math.round(ratio * 100)}%`;
  document.querySelector('.threshold-count').textContent = `${Math.ceil(total * threshold)} / ${total} ${en ? 'tasks' : 'việc'}`;
  document.querySelector('.threshold strong').textContent = en ? 'Streak target' : 'Mốc giữ chuỗi';
  document.querySelector('.threshold>span:nth-child(2)').innerHTML = `<strong>${en ? 'Streak target' : 'Mốc giữ chuỗi'}</strong> — ${en ? `Complete at least ${Math.round(threshold * 100)}% of today’s tasks.` : `Hoàn thành ít nhất ${Math.round(threshold * 100)}% nhiệm vụ hôm nay.`}`;
  const tasks = [...todayTasks.querySelectorAll('.task-row')];
  tasks.forEach((task, index) => {
    if (planRows[index]) task.querySelector('input').checked = planRows[index].querySelector('input').checked;
    task.classList.toggle('done', task.querySelector('input').checked);
  });
  updateStreak(done, total, threshold);
  recordDailyProgress(planRows);
  document.getElementById('plan-empty').hidden = total > 0;
  document.getElementById('timeline-empty').hidden = total > 0;
  document.getElementById('timeline-empty').textContent = en ? 'Your timeline will show tasks after you add them to the plan.' : 'Timeline sẽ hiện nhiệm vụ sau khi bạn thêm vào kế hoạch.';
  todayTasks.querySelector('.empty-state').hidden = total > 0;
  todayTasks.querySelector('.empty-state').textContent = en ? 'No tasks for today. Add your first task to the plan.' : 'Chưa có nhiệm vụ hôm nay. Hãy thêm việc đầu tiên vào kế hoạch.';
  persistTasks();
}
const taskDialog = document.getElementById('task-dialog');
const taskForm = document.getElementById('task-form');
let editingTaskId = null;
function setTaskTimeFields(prefix, value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value || '').trim());
  const rawHour = match ? Number(match[1]) : 9;
  const rawMinute = match ? Number(match[2]) : 0;
  const period = rawHour >= 12 ? 'PM' : 'AM';
  const hour12 = rawHour % 12 || 12;
  taskForm.elements[`${prefix}Hour`].value = String(hour12).padStart(2, '0');
  taskForm.elements[`${prefix}Minute`].value = String(Math.min(59, Math.max(0, rawMinute))).padStart(2, '0');
  taskForm.elements[`${prefix}Period`].value = period;
}
function readTaskTimeFields(prefix) {
  const hourRaw = String(taskForm.elements[`${prefix}Hour`].value || '').trim();
  const minuteRaw = String(taskForm.elements[`${prefix}Minute`].value || '').trim();
  const period = taskForm.elements[`${prefix}Period`].value === 'PM' ? 'PM' : 'AM';
  if (!hourRaw || !minuteRaw) return null;
  const hour12 = Number(hourRaw);
  const minute = Number(minuteRaw);
  if (!Number.isInteger(hour12) || hour12 < 1 || hour12 > 12 || !Number.isInteger(minute) || minute < 0 || minute > 59) return null;
  const hour24 = (hour12 % 12) + (period === 'PM' ? 12 : 0);
  return `${String(hour24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}
['startHour', 'startMinute', 'endHour', 'endMinute'].forEach(name => {
  taskForm.elements[name].addEventListener('change', event => {
    const val = event.target.value.trim();
    if (!val || !/^\d+$/.test(val)) return;
    const min = name.endsWith('Hour') ? 1 : 0;
    const max = name.endsWith('Hour') ? 12 : 59;
    const clamped = Math.min(max, Math.max(min, Number(val)));
    event.target.value = String(clamped).padStart(2, '0');
  });
});
const endUnknownCheckbox = document.getElementById('task-end-unknown');
const endTimeSpinner = document.getElementById('end-time-spinner');
function setEndUnknown(unknown) {
  endUnknownCheckbox.checked = Boolean(unknown);
  ['endHour', 'endMinute', 'endPeriod'].forEach(name => {
    taskForm.elements[name].disabled = Boolean(unknown);
  });
  taskForm.elements.endHour.required = !unknown;
  taskForm.elements.endMinute.required = !unknown;
  endTimeSpinner.classList.toggle('is-disabled', Boolean(unknown));
}
endUnknownCheckbox.addEventListener('change', () => {
  setEndUnknown(endUnknownCheckbox.checked);
  if (endUnknownCheckbox.checked) document.getElementById('task-form-error').textContent = '';
});
function addTask() {
  if (typeof checkDayRollover === 'function') checkDayRollover();
  editingTaskId = null;
  taskForm.reset();
  setTaskTimeFields('start', '09:00');
  setTaskTimeFields('end', '09:30');
  setEndUnknown(false);
  document.getElementById('task-dialog-title').textContent = localStorage.getItem('phoenix.language.v1') === 'en' ? 'Add task' : 'Thêm nhiệm vụ';
  document.getElementById('task-form-error').textContent = '';
  taskDialog.showModal();
  taskForm.elements.title.focus();
}
function formatTime(time) {
  return time;
}
function formatCreatedAt(value, en) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return en ? 'Creation time unavailable' : 'Chưa lưu thời điểm tạo';
  const time = new Intl.DateTimeFormat(en ? 'en-US' : 'vi-VN', {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).format(date);
  const fullDate = new Intl.DateTimeFormat(en ? 'en-US' : 'vi-VN', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}).format(date);
  return en ? `At ${time}, ${fullDate}` : `Lúc ${time}, ${fullDate}`;
}
function saveTask(event) {
  event.preventDefault();
  const rolledOver = typeof checkDayRollover === 'function' && checkDayRollover();
  if (rolledOver && editingTaskId) {
    editingTaskId = null;
    taskForm.reset();
    taskDialog.close();
    return;
  }
  const formData = new FormData(taskForm);
  const title = String(formData.get('title') || '').trim();
  const isEndUnknown = Boolean(endUnknownCheckbox.checked);
  const start = readTaskTimeFields('start');
  const end = isEndUnknown ? '' : readTaskTimeFields('end');
  const en = localStorage.getItem('phoenix.language.v1') === 'en';
  if (!title) return;
  if (!start || (!isEndUnknown && !end)) {
    document.getElementById('task-form-error').textContent = en ? 'Hours must be 1–12 and minutes 0–59.' : 'Giờ cần từ 1–12 và phút từ 0–59.';
    return;
  }
  if (!isEndUnknown && end <= start) {
    document.getElementById('task-form-error').textContent = en ? 'The end time must be after the start time.' : 'Giờ kết thúc cần sau giờ bắt đầu.';
    return;
  }
  const overlapsExisting = !isEndUnknown && [...planList.querySelectorAll('.plan-row')].some(row => {
    if (editingTaskId && row.dataset.taskId === editingTaskId) return false;
    const oldStart = row.dataset.start || row.querySelector('time').textContent.split('—')[0].trim();
    const oldEnd = row.dataset.end !== undefined ? row.dataset.end : (row.querySelector('time').textContent.split('—')[1]?.trim() || '');
    return oldStart && oldEnd && start < oldEnd && oldStart < end;
  });
  if (overlapsExisting) {
    document.getElementById('task-form-error').textContent = en ? 'This time overlaps with another task.' : 'Khoảng thời gian này bị trùng với một nhiệm vụ khác.';
    return;
  }
  if (editingTaskId) {
    const id = editingTaskId;
    const row = planList.querySelector(`[data-task-id="${id}"]`);
    const todayRow = todayTasks.querySelector(`[data-task-id="${id}"]`);
    const slot = timelineList.querySelector(`[data-task-id="${id}"]`);
    if (row && todayRow && slot) {
      row.querySelector('label span:last-child').textContent = title;
      row.dataset.start = start;
      row.dataset.end = end;
      row.querySelector('time').innerHTML = formatTaskTimeHtml(start, end);
      todayRow.querySelector('.task-title').textContent = title;
      todayRow.querySelector('time').textContent = start;
      slot.dataset.start = start;
      slot.querySelector(':scope > time').textContent = start;
      slot.querySelector('.time-event strong').textContent = title;
      slot.querySelector('.time-event span').textContent = formatTaskTimeText(start, end);
      sortTasksByTime();
    }
    editingTaskId = null;
  } else {
  let createdBy = 'Chưa đăng nhập';
  try {
    const account = JSON.parse(localStorage.getItem('phoenix.currentUser.v1') || 'null');
    if (account?.username) createdBy = account.username;
  } catch {}
  renderTask({id: `task-${Date.now()}`, title, start: formatTime(start), end: isEndUnknown ? '' : formatTime(end), done: false, createdAt: new Date().toISOString(), createdBy});
  }
  syncTasks();
  taskForm.reset();
  taskDialog.close();
}
document.getElementById('add-task').addEventListener('click', addTask);
document.getElementById('add-task-inline').addEventListener('click', addTask);
taskForm.addEventListener('submit', saveTask);
document.getElementById('close-task-dialog').addEventListener('click', () => taskDialog.close());
document.getElementById('cancel-task').addEventListener('click', () => taskDialog.close());
document.getElementById('close-task-info').addEventListener('click', () => document.getElementById('task-info-dialog').close());
document.getElementById('dismiss-task-info').addEventListener('click', () => document.getElementById('task-info-dialog').close());
document.getElementById('close-goal-info').addEventListener('click', () => document.getElementById('goal-info-dialog').close());
document.getElementById('dismiss-goal-info').addEventListener('click', () => document.getElementById('goal-info-dialog').close());
planList.addEventListener('change', () => {
  if (typeof checkDayRollover === 'function' && checkDayRollover()) return;
  syncTasks();
});
const deleteDialog = document.getElementById('delete-dialog');
let pendingDeleteId = null;
planList.addEventListener('click', event => {
  const infoButton = event.target.closest('.task-info-button');
  if (infoButton) {
    const row = infoButton.closest('.plan-row');
    const createdAt = row.dataset.createdAt;
    const en = localStorage.getItem('phoenix.language.v1') === 'en';
    document.getElementById('task-created-at').textContent = createdAt
      ? formatCreatedAt(createdAt, en)
      : (en ? 'Creation time unavailable (older task)' : 'Chưa lưu thời điểm tạo (nhiệm vụ cũ)');
    document.getElementById('task-created-by').textContent = row.dataset.createdBy || (createdAt ? (en ? 'Not signed in' : 'Chưa đăng nhập') : (en ? 'Account not recorded' : 'Chưa ghi nhận tài khoản'));
    document.getElementById('task-info-dialog').showModal();
    return;
  }
  const editButton = event.target.closest('.edit-task');
  if (editButton) {
    const row = editButton.closest('.plan-row');
    const id = row.dataset.taskId;
    editingTaskId = id;
    taskForm.elements.title.value = row.querySelector('label span:last-child').textContent;
    setTaskTimeFields('start', row.dataset.start || row.querySelector('time').textContent.split('—')[0].trim());
    const savedEnd = row.dataset.end !== undefined ? row.dataset.end : (row.querySelector('time').textContent.split('—')[1]?.trim() || '');
    if (!savedEnd) {
      setTaskTimeFields('end', '09:30');
      setEndUnknown(true);
    } else {
      setTaskTimeFields('end', savedEnd);
      setEndUnknown(false);
    }
    document.getElementById('task-dialog-title').textContent = localStorage.getItem('phoenix.language.v1') === 'en' ? 'Edit task' : 'Chỉnh sửa nhiệm vụ';
    document.getElementById('task-form-error').textContent = '';
    taskDialog.showModal();
    taskForm.elements.title.focus();
    return;
  }
  const button = event.target.closest('.delete-task');
  if (!button) return;
  const row = button.closest('.plan-row');
  pendingDeleteId = row.dataset.taskId;
  deleteDialog.showModal();
});
function closeDeleteDialog() {
  pendingDeleteId = null;
  deleteDialog.close();
}
document.getElementById('cancel-delete').addEventListener('click', closeDeleteDialog);
document.getElementById('close-delete-dialog').addEventListener('click', closeDeleteDialog);
document.getElementById('confirm-delete').addEventListener('click', () => {
  if (!pendingDeleteId) return closeDeleteDialog();
  const taskId = pendingDeleteId;
  planList.querySelector(`[data-task-id="${taskId}"]`)?.remove();
  todayTasks.querySelector(`[data-task-id="${taskId}"]`)?.remove();
  timelineList.querySelector(`[data-task-id="${taskId}"]`)?.remove();
  renumberTasks();
  syncTasks();
  closeDeleteDialog();
});
todayTasks.addEventListener('change', event => {
  const rows = [...todayTasks.querySelectorAll('.task-row')];
  const index = rows.indexOf(event.target.closest('.task-row'));
  const planRows = [...planList.querySelectorAll('.plan-row')];
  if (index >= 0 && planRows[index]) planRows[index].querySelector('input').checked = event.target.checked;
  syncTasks();
});
function attachGoalEditor(row) {
  if (row.querySelector('.goal-actions')) return;
  const actions = document.createElement('span');
  actions.className = 'goal-actions';
  const button = document.createElement('button');
  const en = localStorage.getItem('phoenix.language.v1') === 'en';
  button.type = 'button';
  button.className = 'edit-goal';
  button.setAttribute('aria-label', en ? 'Edit goal' : 'Chỉnh sửa mục tiêu');
  button.title = en ? 'Edit goal' : 'Chỉnh sửa mục tiêu';
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16.5-.8 4.3 4.3-.8L19.7 7.8a2.3 2.3 0 0 0-3.2-3.2L4 16.5Z"/><path d="m14.8 6.3 3.1 3.1"/></svg>';
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'delete-goal';
  remove.setAttribute('aria-label', en ? 'Delete goal' : 'Xóa mục tiêu');
  remove.title = en ? 'Delete goal' : 'Xóa mục tiêu';
  remove.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"/></svg>';
  actions.append(button, remove);
  row.append(actions);
}
function showGoalInfo(row) {
  const dialog = document.getElementById('goal-info-dialog');
  const en = localStorage.getItem('phoenix.language.v1') === 'en';
  const createdAt = row.dataset.createdAt;
  document.querySelector('#goal-info-dialog h2').textContent = en ? 'Goal details' : 'Thông tin mục tiêu';
  document.querySelector('#goal-info-dialog .task-metadata > div:first-child dt').textContent = en ? 'Added on' : 'Thời điểm thêm mục tiêu';
  document.querySelector('#goal-info-dialog .task-metadata > div:last-child dt').textContent = en ? 'Added by' : 'Tài khoản thêm';
  document.getElementById('goal-created-at').textContent = createdAt
    ? formatCreatedAt(createdAt, en)
    : (en ? 'Creation time unavailable (older goal)' : 'Chưa lưu thời điểm tạo (mục tiêu cũ)');
  document.getElementById('goal-created-by').textContent = row.dataset.createdBy || (createdAt ? (en ? 'Not signed in' : 'Chưa đăng nhập') : (en ? 'Account not recorded' : 'Chưa ghi nhận tài khoản'));
  if (!dialog.open) dialog.showModal();
}
function attachGoalInfo(row) {
  const name = row.querySelector('.goal-name');
  if (!name || name.querySelector('.goal-info-button')) return;
  const strong = name.querySelector('strong');
  if (!strong) return;
  const en = localStorage.getItem('phoenix.language.v1') === 'en';
  const titleLine = document.createElement('span');
  titleLine.className = 'goal-title-line';
  const info = document.createElement('button');
  info.type = 'button';
  info.className = 'goal-info-button';
  info.setAttribute('aria-label', en ? 'View goal details' : 'Xem thông tin mục tiêu');
  info.title = en ? 'Goal details' : 'Thông tin mục tiêu';
  info.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg>';
  info.onclick = event => {
    event.preventDefault();
    event.stopPropagation();
    showGoalInfo(row);
  };
  strong.replaceWith(titleLine);
  titleLine.append(strong, info);
}
function persistGoals() {
  const goals = [...document.querySelectorAll('.goal-row')].map(row => ({
    id: row.dataset.goalId,
    title: row.querySelector('.goal-name strong').textContent,
    month: row.dataset.goalMonth,
    percent: row.querySelector('.goal-progress .progress-track span').style.width,
    createdAt: row.dataset.createdAt || '',
    createdBy: row.dataset.createdBy || ''
  }));
  localStorage.setItem('phoenix.goals.v1', JSON.stringify(goals));
}
function monthLabel(month) {
  const [year, number] = month.split('-').map(Number);
  const en = localStorage.getItem('phoenix.language.v1') === 'en';
  const locale = en ? 'en-US' : 'vi-VN';
  const text = new Intl.DateTimeFormat(locale, {month: 'long', year: 'numeric'}).format(new Date(year, number - 1, 1));
  return en ? text : text.charAt(0).toLocaleUpperCase('vi-VN') + text.slice(1);
}
const goalRows = [...document.querySelectorAll('.goal-row')];
goalRows.forEach((row, index) => {
  row.dataset.goalId = `goal-${index + 1}`;
  attachGoalInfo(row);
  attachGoalEditor(row);
});
function buildGoalRow(goal, index) {
  const row = document.createElement('div');
  row.className = 'goal-row';
  row.dataset.goalId = goal.id || `goal-${Date.now()}-${index}`;
  row.dataset.goalMonth = goal.month || '2026-12';
  row.dataset.createdAt = goal.createdAt || '';
  row.dataset.createdBy = goal.createdBy || '';
  const percent = Math.min(100, Math.max(0, parseInt(goal.percent, 10) || 0));
  row.innerHTML = '<span class="goal-number"></span><div class="goal-name"><strong></strong></div><time></time><div class="goal-progress"><div class="progress-track"><span></span></div><b></b></div>';
  row.querySelector('.goal-number').textContent = String(index + 1).padStart(2, '0');
  row.querySelector('.goal-name strong').textContent = goal.title || 'Mục tiêu mới';
  row.querySelector('time').textContent = monthLabel(row.dataset.goalMonth);
  row.querySelector('.goal-progress .progress-track span').style.width = `${percent}%`;
  row.querySelector('.goal-progress b').textContent = `${percent}%`;
  attachGoalInfo(row);
  attachGoalEditor(row);
  return row;
}
try {
  const storedGoals = localStorage.getItem('phoenix.goals.v1');
  if (storedGoals !== null) {
    const savedGoals = JSON.parse(storedGoals);
    if (!Array.isArray(savedGoals)) throw new Error('Invalid saved goals');
    document.querySelectorAll('.goal-row').forEach(row => row.remove());
    savedGoals.forEach((goal, index) => document.querySelector('.goals-card').append(buildGoalRow(goal, index)));
  }
  document.querySelectorAll('.goal-row').forEach((row, index) => {
    row.querySelector('.goal-number').textContent = String(index + 1).padStart(2, '0');
  });
  document.querySelector('.goals-card .count-pill').textContent = `${document.querySelectorAll('.goal-row').length} mục tiêu`;
  if (storedGoals === null) persistGoals();
} catch {
  localStorage.removeItem('phoenix.goals.v1');
}
const goalEditDialog = document.getElementById('goal-edit-dialog');
const goalEditForm = document.getElementById('goal-edit-form');
let goalBeingEdited = null;
document.querySelector('.goals-card').addEventListener('click', event => {
  const deleteButton = event.target.closest('.delete-goal');
  if (deleteButton) {
    goalBeingDeleted = deleteButton.closest('.goal-row');
    goalDeleteDialog.showModal();
    return;
  }
  const button = event.target.closest('.edit-goal');
  if (!button) return;
  const row = button.closest('.goal-row');
  goalBeingEdited = row;
  const form = goalEditForm.elements;
  form.title.value = row.querySelector('.goal-name strong').textContent;
  form.month.value = row.dataset.goalMonth || '2026-12';
  form.percent.value = parseInt(row.querySelector('.goal-progress .progress-track span').style.width, 10) || 0;
  document.getElementById('goal-dialog-title').textContent = localStorage.getItem('phoenix.language.v1') === 'en' ? 'Edit monthly goal' : 'Chỉnh sửa mục tiêu tháng';
  goalEditDialog.showModal();
});
const goalDeleteDialog = document.getElementById('goal-delete-dialog');
let goalBeingDeleted = null;
function closeGoalDelete() {
  goalBeingDeleted = null;
  goalDeleteDialog.close();
}
document.getElementById('cancel-goal-delete').addEventListener('click', closeGoalDelete);
document.getElementById('close-goal-delete').addEventListener('click', closeGoalDelete);
document.getElementById('confirm-goal-delete').addEventListener('click', () => {
  if (goalBeingDeleted) {
    goalBeingDeleted.remove();
    [...document.querySelectorAll('.goal-row')].forEach((row, index) => {
      row.querySelector('.goal-number').textContent = String(index + 1).padStart(2, '0');
    });
    const count = document.querySelectorAll('.goal-row').length;
    document.querySelector('.goals-card .count-pill').textContent = `${count} ${localStorage.getItem('phoenix.language.v1') === 'en' ? 'goals' : 'mục tiêu'}`;
    persistGoals();
  }
  closeGoalDelete();
});
goalEditForm.addEventListener('submit', event => {
  event.preventDefault();
  const form = new FormData(goalEditForm);
  const title = String(form.get('title') || '').trim();
  const month = String(form.get('month') || '');
  const percent = Math.min(100, Math.max(0, Number(form.get('percent')) || 0));
  if (!title || !month) return;
  let row = goalBeingEdited;
  if (!row) {
    row = document.createElement('div');
    row.className = 'goal-row';
    row.dataset.goalId = `goal-${Date.now()}`;
    row.dataset.createdAt = new Date().toISOString();
    try {
      const account = JSON.parse(localStorage.getItem('phoenix.currentUser.v1') || 'null');
      row.dataset.createdBy = account?.username || '';
    } catch { row.dataset.createdBy = ''; }
    row.innerHTML = '<span class="goal-number"></span><div class="goal-name"><strong></strong></div><time></time><div class="goal-progress"><div class="progress-track"><span></span></div><b></b></div>';
    attachGoalInfo(row);
    attachGoalEditor(row);
    document.querySelector('.goals-card').append(row);
  }
  row.dataset.goalMonth = month;
  row.querySelector('.goal-name strong').textContent = title;
  row.querySelector('time').textContent = monthLabel(month);
  row.querySelector('.goal-progress b').textContent = `${percent}%`;
  row.querySelector('.goal-progress .progress-track span').style.width = `${percent}%`;
  [...document.querySelectorAll('.goal-row')].forEach((item, index) => {
    item.querySelector('.goal-number').textContent = String(index + 1).padStart(2, '0');
  });
  document.querySelector('.goals-card .count-pill').textContent = `${document.querySelectorAll('.goal-row').length} ${localStorage.getItem('phoenix.language.v1') === 'en' ? 'goals' : 'mục tiêu'}`;
  persistGoals();
  goalEditDialog.close();
  goalBeingEdited = null;
});
document.getElementById('close-goal-edit').addEventListener('click', () => goalEditDialog.close());
document.getElementById('cancel-goal-edit').addEventListener('click', () => goalEditDialog.close());

document.getElementById('add-goal').addEventListener('click', () => {
  goalBeingEdited = null;
  goalEditForm.reset();
  const now = new Date();
  goalEditForm.elements.month.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  goalEditForm.elements.percent.value = '0';
  document.getElementById('goal-dialog-title').textContent = localStorage.getItem('phoenix.language.v1') === 'en' ? 'Add monthly goal' : 'Thêm mục tiêu tháng';
  goalEditDialog.showModal();
});
function loadTodayTasks() {
  const todayKey = streakDateKey(new Date());
  activeTaskDayKey = todayKey;
  try {
    const raw = localStorage.getItem('phoenix.tasks.v1');
    if (!raw) return;
    const saved = JSON.parse(raw);
    let tasks = [];
    if (saved && !Array.isArray(saved) && typeof saved === 'object') {
      if (saved.date === todayKey && Array.isArray(saved.tasks)) {
        tasks = saved.tasks;
      } else {
        localStorage.removeItem('phoenix.tasks.v1');
        return;
      }
    } else if (Array.isArray(saved)) {
      tasks = saved.filter(task => {
        if (!task?.createdAt) return false;
        const created = new Date(task.createdAt);
        return !Number.isNaN(created.getTime()) && streakDateKey(created) === todayKey;
      });
      if (!tasks.length) {
        localStorage.removeItem('phoenix.tasks.v1');
        return;
      }
    } else {
      localStorage.removeItem('phoenix.tasks.v1');
      return;
    }
    tasks.forEach(task => {
      if (task && typeof task.title === 'string' && task.start) renderTask(task);
    });
  } catch {
    localStorage.removeItem('phoenix.tasks.v1');
  }
}
loadTodayTasks();
syncTasks();

// Date and month navigation for the short-term and long-term planning views.
const dayBar = document.querySelector('.date-bar:not(.month-bar)');
const monthBar = document.querySelector('.month-bar');
const today = new Date();
today.setHours(0, 0, 0, 0);
let selectedDay = new Date(today);
let selectedMonth = new Date(today.getFullYear(), today.getMonth(), 1);
let selectedCalendarDate = new Date(today);
let calendarTasks = {};
try {
  const storedCalendarTasks = JSON.parse(localStorage.getItem('phoenix.calendarTasks.v1') || '{}');
  if (storedCalendarTasks && typeof storedCalendarTasks === 'object' && !Array.isArray(storedCalendarTasks)) calendarTasks = storedCalendarTasks;
} catch {
  localStorage.removeItem('phoenix.calendarTasks.v1');
}
const calendarGrid = document.getElementById('calendar-grid');
const calendarTaskList = document.getElementById('calendar-task-list');
let editingCalendarTaskId = null;
let pendingCalendarDeleteId = null;
function calendarDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function formatCalendarTime(time) {
  if (!time) return '';
  const [rawHour, minute] = time.split(':').map(Number);
  const period = rawHour >= 12 ? 'PM' : 'AM';
  const hour = rawHour % 12 || 12;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`;
}
function renderCalendar() {
  if (!calendarGrid) return;
  const year = selectedMonth.getFullYear();
  const month = selectedMonth.getMonth();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  calendarGrid.replaceChildren();
  for (let i = 0; i < firstWeekday; i++) {
    const blank = document.createElement('span');
    blank.className = 'calendar-blank';
    calendarGrid.append(blank);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    const key = calendarDateKey(date);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'calendar-date';
    button.textContent = String(day);
    button.classList.toggle('selected', key === calendarDateKey(selectedCalendarDate));
    button.classList.toggle('today', key === calendarDateKey(today));
    if ((calendarTasks[key] || []).length) button.classList.add('has-tasks');
    const en = localStorage.getItem('phoenix.language.v1') === 'en';
    button.setAttribute('aria-label', new Intl.DateTimeFormat(en ? 'en-US' : 'vi-VN', {dateStyle: 'full'}).format(date));
    button.addEventListener('click', () => {
      selectedCalendarDate = date;
      renderCalendar();
    });
    calendarGrid.append(button);
  }
  renderCalendarDay();
}
function renderCalendarDay() {
  const key = calendarDateKey(selectedCalendarDate);
  const en = localStorage.getItem('phoenix.language.v1') === 'en';
  document.getElementById('calendar-selected-date').textContent = new Intl.DateTimeFormat(en ? 'en-US' : 'vi-VN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  }).format(selectedCalendarDate);
  const tasks = calendarTasks[key] || [];
  document.getElementById('calendar-task-count').textContent = `${tasks.length} ${en ? 'tasks' : 'nhiệm vụ'}`;
  calendarTaskList.replaceChildren();
  if (!tasks.length) {
  const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = en ? 'No tasks for this day.' : 'Chưa có nhiệm vụ cho ngày này.';
    calendarTaskList.append(empty);
    return;
  }
  [...tasks].sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99')).forEach(task => {
    const item = document.createElement('div');
    item.className = 'calendar-task-item';
    item.dataset.calendarTaskId = task.id;
    const details = document.createElement('div');
    details.className = 'calendar-task-copy';
    const title = document.createElement('strong');
    title.textContent = task.title;
    details.append(title);
    if (task.time) {
      const time = document.createElement('time');
      time.textContent = formatCalendarTime(task.time);
      details.append(time);
    }
    const actions = document.createElement('span');
    actions.className = 'calendar-task-actions';
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'calendar-task-edit';
    edit.setAttribute('aria-label', en ? 'Edit task' : 'Chỉnh sửa nhiệm vụ');
    edit.title = en ? 'Edit task' : 'Chỉnh sửa nhiệm vụ';
    edit.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16.5-.8 4.3 4.3-.8L19.7 7.8a2.3 2.3 0 0 0-3.2-3.2L4 16.5Z"/><path d="m14.8 6.3 3.1 3.1"/></svg>';
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'calendar-task-delete';
    remove.setAttribute('aria-label', en ? 'Delete task' : 'Xóa nhiệm vụ');
    remove.title = en ? 'Delete task' : 'Xóa nhiệm vụ';
    remove.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"/></svg>';
    actions.append(edit, remove);
    item.append(details, actions);
    calendarTaskList.append(item);
  });
}
function openCalendarTaskEditor(task = null) {
  const form = document.getElementById('calendar-task-form');
  const en = localStorage.getItem('phoenix.language.v1') === 'en';
  editingCalendarTaskId = task?.id || null;
  form.reset();
  document.getElementById('calendar-time-error').textContent = '';
  document.querySelector('#calendar-task-dialog h2').textContent = task
    ? (en ? 'Edit task' : 'Chỉnh sửa nhiệm vụ')
    : (en ? 'Add task to date' : 'Thêm nhiệm vụ theo ngày');
  document.querySelector('#calendar-task-form button[type="submit"]').textContent = task
    ? (en ? 'Save changes' : 'Lưu thay đổi')
    : (en ? 'Save task' : 'Lưu nhiệm vụ');
  if (task) {
    form.elements.title.value = task.title;
    if (task.time) {
      const [hour24, minute] = task.time.split(':').map(Number);
      form.elements.hour.value = String(hour24 % 12 || 12);
      form.elements.minute.value = String(minute).padStart(2, '0');
      form.elements.period.value = hour24 >= 12 ? 'PM' : 'AM';
    }
  }
  document.getElementById('calendar-task-dialog').showModal();
  form.elements.title.focus();
}
document.getElementById('add-calendar-task').addEventListener('click', () => {
  openCalendarTaskEditor();
});
const calendarTaskDialog = document.getElementById('calendar-task-dialog');
const calendarTaskForm = document.getElementById('calendar-task-form');
calendarTaskForm.addEventListener('submit', event => {
  event.preventDefault();
  const form = new FormData(calendarTaskForm);
  const title = String(form.get('title') || '').trim();
  if (!title) return;
  const hour = String(form.get('hour') || '').trim();
  const minute = String(form.get('minute') || '').trim();
  const error = document.getElementById('calendar-time-error');
  error.textContent = '';
  if (Boolean(hour) !== Boolean(minute)) {
    error.textContent = localStorage.getItem('phoenix.language.v1') === 'en' ? 'Enter both hour and minute, or leave both blank.' : 'Nhập cả giờ và phút, hoặc để trống cả hai.';
    return;
  }
  if ((hour && (Number(hour) > 12 || Number(hour) < 1)) || (minute && (Number(minute) > 59 || Number(minute) < 0))) {
    error.textContent = localStorage.getItem('phoenix.language.v1') === 'en' ? 'Hours must be 1–12 and minutes 0–59.' : 'Giờ cần từ 1–12 và phút từ 0–59.';
    return;
  }
  const hour24 = hour ? (Number(hour) % 12) + (form.get('period') === 'PM' ? 12 : 0) : null;
  const time = hour && minute ? `${String(hour24).padStart(2, '0')}:${minute.padStart(2, '0')}` : '';
  const key = calendarDateKey(selectedCalendarDate);
  calendarTasks[key] ||= [];
  if (editingCalendarTaskId) {
    const task = calendarTasks[key].find(item => item.id === editingCalendarTaskId);
    if (task) Object.assign(task, {title, time});
  } else calendarTasks[key].push({id: `cal-${Date.now()}`, title, time});
  localStorage.setItem('phoenix.calendarTasks.v1', JSON.stringify(calendarTasks));
  editingCalendarTaskId = null;
  calendarTaskDialog.close();
  renderCalendar();
});
calendarTaskList.addEventListener('click', event => {
  const item = event.target.closest('.calendar-task-item');
  if (!item) return;
  const key = calendarDateKey(selectedCalendarDate);
  const task = (calendarTasks[key] || []).find(candidate => candidate.id === item.dataset.calendarTaskId);
  if (event.target.closest('.calendar-task-edit') && task) {
    openCalendarTaskEditor(task);
    return;
  }
  if (event.target.closest('.calendar-task-delete') && task) {
    pendingCalendarDeleteId = task.id;
    document.getElementById('calendar-delete-dialog').showModal();
  }
});
const calendarDeleteDialog = document.getElementById('calendar-delete-dialog');
function closeCalendarDeleteDialog() {
  pendingCalendarDeleteId = null;
  calendarDeleteDialog.close();
}
document.getElementById('cancel-calendar-delete').addEventListener('click', closeCalendarDeleteDialog);
document.getElementById('close-calendar-delete').addEventListener('click', closeCalendarDeleteDialog);
document.getElementById('confirm-calendar-delete').addEventListener('click', () => {
  if (!pendingCalendarDeleteId) return closeCalendarDeleteDialog();
  const key = calendarDateKey(selectedCalendarDate);
  calendarTasks[key] = (calendarTasks[key] || []).filter(task => task.id !== pendingCalendarDeleteId);
  if (!calendarTasks[key].length) delete calendarTasks[key];
  localStorage.setItem('phoenix.calendarTasks.v1', JSON.stringify(calendarTasks));
  closeCalendarDeleteDialog();
  renderCalendar();
});
document.getElementById('close-calendar-dialog').addEventListener('click', () => calendarTaskDialog.close());
document.getElementById('cancel-calendar-task').addEventListener('click', () => calendarTaskDialog.close());
renderCalendar();

if (dayBar) {
  const title = dayBar.querySelector('div strong');
  const caption = dayBar.querySelector('div span');
  const renderDay = () => {
    const isToday = selectedDay.getTime() === today.getTime();
    const lang = localStorage.getItem('phoenix.language.v1') === 'en' ? 'en-US' : 'vi-VN';
    title.textContent = new Intl.DateTimeFormat(lang, {
      weekday: 'long', day: 'numeric', month: 'long'
    }).format(selectedDay);
    caption.textContent = isToday ? (lang === 'en-US' ? 'TODAY' : 'HÔM NAY') : (lang === 'en-US' ? 'SELECTED DAY' : 'NGÀY ĐÃ CHỌN');
    dayBar.querySelector('.date-today').textContent = lang === 'en-US' ? 'Today' : 'Hôm nay';
    const shortPage = document.getElementById('short-term');
    shortPage.classList.toggle('day-unupdated', !isToday);
    document.getElementById('plan-unupdated').hidden = isToday;
    document.getElementById('timeline-unupdated').hidden = isToday;
    document.getElementById('plan-count').textContent = isToday
      ? `${planList.querySelectorAll('.plan-row').length} ${lang === 'en-US' ? 'tasks' : 'nhiệm vụ'}`
      : (lang === 'en-US' ? 'Not updated' : 'Chưa cập nhật');
    document.getElementById('add-task').disabled = !isToday;
    document.querySelector('.timeline-card .section-head p').textContent = isToday
      ? (lang === 'en-US' ? 'Today’s schedule' : 'Lịch trình hôm nay')
      : (lang === 'en-US' ? 'Selected day’s schedule' : 'Lịch trình ngày đã chọn');
  };
  renderDayView = renderDay;
  dayBar.querySelector('[aria-label="Ngày trước"]').addEventListener('click', () => {
    selectedDay.setDate(selectedDay.getDate() - 1);
    renderDay();
  });
  dayBar.querySelector('[aria-label="Ngày sau"]').addEventListener('click', () => {
    selectedDay.setDate(selectedDay.getDate() + 1);
    renderDay();
  });
  dayBar.querySelector('.date-today').addEventListener('click', () => {
    selectedDay = new Date(today);
    renderDay();
  });
  renderDay();
}

function checkDayRollover() {
  const currentDayKey = streakDateKey(new Date());
  if (currentDayKey === activeTaskDayKey) return false;
  const wasViewingToday = selectedDay.getTime() === today.getTime();
  activeTaskDayKey = currentDayKey;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  today.setTime(now.getTime());
  if (wasViewingToday) selectedDay = new Date(today);
  localStorage.removeItem('phoenix.tasks.v1');
  clearDailyTasksUI();
  historyChartInitialized = false;
  historyUserInteracted = false;
  syncTasks();
  if (typeof renderDayView === 'function') renderDayView();
  if (typeof renderCalendar === 'function') renderCalendar();
  scheduleMidnightReset();
  return true;
}
function scheduleMidnightReset() {
  clearTimeout(midnightResetTimer);
  const now = new Date();
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 100);
  const delay = Math.max(1000, nextMidnight.getTime() - now.getTime());
  midnightResetTimer = setTimeout(() => {
    checkDayRollover();
    scheduleMidnightReset();
  }, delay);
}
scheduleMidnightReset();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') checkDayRollover();
});
window.addEventListener('focus', checkDayRollover);
setInterval(checkDayRollover, 60000);

if (monthBar) {
  const title = monthBar.querySelector('div strong');
  const caption = monthBar.querySelector('div span');
  const renderMonth = () => {
    const en = localStorage.getItem('phoenix.language.v1') === 'en';
    const monthText = new Intl.DateTimeFormat(en ? 'en-US' : 'vi-VN', {month: 'long', year: 'numeric'}).format(selectedMonth);
    title.textContent = en ? monthText : monthText.charAt(0).toLocaleUpperCase('vi-VN') + monthText.slice(1);
    caption.textContent = selectedMonth.getFullYear() === today.getFullYear() && selectedMonth.getMonth() === today.getMonth()
      ? (en ? 'CURRENT MONTH' : 'THÁNG HIỆN TẠI')
      : (en ? 'SELECTED MONTH' : 'THÁNG ĐÃ CHỌN');
    monthBar.querySelector('.date-today').textContent = en ? 'This month' : 'Tháng này';
    renderCalendar();
  };
  monthBar.querySelector('[aria-label="Tháng trước"]').addEventListener('click', () => {
    selectedMonth.setMonth(selectedMonth.getMonth() - 1);
    selectedCalendarDate = new Date(selectedMonth);
    renderMonth();
  });
  monthBar.querySelector('[aria-label="Tháng sau"]').addEventListener('click', () => {
    selectedMonth.setMonth(selectedMonth.getMonth() + 1);
    selectedCalendarDate = new Date(selectedMonth);
    renderMonth();
  });
  monthBar.querySelector('.date-today').addEventListener('click', () => {
    selectedMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    selectedCalendarDate = new Date(today);
    renderMonth();
  });
  renderMonth();
}

document.querySelectorAll('[data-short-tab]').forEach(tab => {
  tab.addEventListener('click', () => {
    const selected = tab.dataset.shortTab;
    document.querySelectorAll('[data-short-tab]').forEach(item => {
      const active = item === tab;
      item.classList.toggle('active', active);
      item.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('[data-short-panel]').forEach(panel => {
      panel.hidden = panel.dataset.shortPanel !== selected;
    });
  });
});

const sidebar = document.querySelector('.sidebar');
function setSidebarCollapsed(collapsed) {
  document.body.classList.toggle('sidebar-collapsed', collapsed);
  localStorage.setItem('phoenix.sidebarCollapsed', collapsed ? '1' : '0');
  const toggle = document.getElementById('sidebar-toggle');
  const en = localStorage.getItem('phoenix.language.v1') === 'en';
  toggle.setAttribute('aria-label', en ? (collapsed ? 'Expand navigation' : 'Collapse navigation') : (collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'));
  toggle.title = en ? (collapsed ? 'Expand navigation' : 'Collapse navigation') : (collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng');
}
setSidebarCollapsed(localStorage.getItem('phoenix.sidebarCollapsed') === '1');
document.getElementById('sidebar-toggle').addEventListener('click', () => {
  setSidebarCollapsed(!document.body.classList.contains('sidebar-collapsed'));
});

const accountDialog = document.getElementById('account-dialog');
const authForm = document.getElementById('auth-form');
let authMode = 'login';
let authMethod = 'email';
function renderAccountGreeting() {
  let name = '...';
  try {
    let account = JSON.parse(localStorage.getItem('phoenix.currentUser.v1') || 'null');
    if (!account) {
      account = JSON.parse(localStorage.getItem('phoenix.localAccount.v1') || 'null');
      if (account) localStorage.setItem('phoenix.currentUser.v1', JSON.stringify(account));
    }
    if (account && typeof account.username === 'string' && account.username.trim()) name = account.username.trim();
  } catch {}
  const en = localStorage.getItem('phoenix.language.v1') === 'en';
  document.getElementById('hero-account-name').textContent = name;
  document.getElementById('sidebar-account-name').textContent = name === '...' ? (en ? 'Account' : 'Tài khoản') : name;
}
const eyeOpenSvg = '<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
const eyeClosedSvg = '<svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.1 4.1"/><path d="M6.6 6.6C4.1 8.3 2 12 2 12s3.5 7 10 7c1.7 0 3.2-.5 4.6-1.2"/></svg>';
function renderAuthForm() {
  const register = authMode === 'register';
  const en = localStorage.getItem('phoenix.language.v1') === 'en';
  document.querySelectorAll('.register-only').forEach(element => { element.hidden = !register; });
  document.querySelectorAll('[data-password-target]').forEach(button => { authForm.elements[button.dataset.passwordTarget].type = 'password'; button.innerHTML = eyeOpenSvg; button.setAttribute('aria-label', en ? 'Show password' : 'Hiện mật khẩu'); button.title = en ? 'Show password' : 'Hiện mật khẩu'; });
  document.querySelectorAll('.login-only').forEach(element => { element.hidden = register; });
  document.getElementById('auth-methods').hidden = !register;
  document.querySelectorAll('[data-auth-method]').forEach(button => button.classList.toggle('active', button.dataset.authMethod === authMethod));
  const identity = authForm.elements.identity;
  const label = document.getElementById('auth-identity-label');
  identity.type = !register ? 'text' : authMethod === 'phone' ? 'tel' : 'email';
  identity.autocomplete = !register ? 'username' : authMethod === 'phone' ? 'tel' : 'email';
  identity.placeholder = !register ? (en ? 'Enter email or phone number' : 'Nhập Gmail hoặc số điện thoại') : authMethod === 'phone' ? '0XXXXXXXXX' : 'name@gmail.com';
  identity.inputMode = register && authMethod === 'phone' ? 'numeric' : 'text';
  if (register && authMethod === 'phone') {
    identity.pattern = '0[0-9]{9}';
    identity.minLength = 10;
    identity.maxLength = 10;
    identity.title = en ? 'Enter exactly 10 digits, starting with 0.' : 'Số điện thoại phải có đúng 10 chữ số và bắt đầu bằng 0.';
  } else {
    identity.removeAttribute('pattern');
    identity.removeAttribute('maxlength');
    identity.removeAttribute('minlength');
    identity.removeAttribute('title');
  }
  label.firstChild.textContent = !register ? (en ? 'Email or phone number' : 'Gmail hoặc số điện thoại') : authMethod === 'phone' ? (en ? 'Phone number' : 'Số điện thoại') : (en ? 'Email' : 'Gmail');
  authForm.elements.username.required = register;
  authForm.elements.birthdate.required = register;
  const now = new Date();
  authForm.elements.birthdate.max = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  authForm.elements.confirmPassword.required = register;
  authForm.elements.password.autocomplete = register ? 'new-password' : 'current-password';
  document.querySelector('.auth-submit').textContent = register ? (en ? 'Create account' : 'Tạo tài khoản') : (en ? 'Sign in' : 'Đăng nhập');
  document.getElementById('auth-note').textContent = en ? 'This static demo needs an authentication service for real sign-in and registration.' : 'Đây là giao diện mẫu tĩnh; cần dịch vụ xác thực để đăng nhập hoặc đăng ký thật.';
  document.getElementById('auth-note').classList.remove('success');
}
const accountSessionDialog = document.getElementById('account-session-dialog');
document.getElementById('open-account').addEventListener('click', () => {
  const current = JSON.parse(localStorage.getItem('phoenix.currentUser.v1') || 'null');
  if (current) {
    document.getElementById('session-title').textContent = current.username;
    accountSessionDialog.showModal();
    return;
  }
  authMode = 'login';
  authForm.reset();
  renderAuthForm();
  accountDialog.showModal();
});
document.getElementById('close-account-session').addEventListener('click', () => accountSessionDialog.close());
document.getElementById('switch-account').addEventListener('click', () => {
  accountSessionDialog.close();
  authMode = 'login';
  authForm.reset();
  renderAuthForm();
  accountDialog.showModal();
});
document.getElementById('logout-account').addEventListener('click', () => {
  localStorage.removeItem('phoenix.currentUser.v1');
  renderAccountGreeting();
  accountSessionDialog.close();
});
document.getElementById('close-account').addEventListener('click', () => accountDialog.close());
document.getElementById('show-register').addEventListener('click', () => {
  authMode = 'register';
  authForm.reset();
  renderAuthForm();
});
document.getElementById('show-login').addEventListener('click', () => {
  authMode = 'login';
  authForm.reset();
  renderAuthForm();
});
document.querySelectorAll('[data-auth-method]').forEach(button => button.addEventListener('click', () => {
  authMethod = button.dataset.authMethod;
  renderAuthForm();
}));
document.querySelectorAll('[data-password-target]').forEach(button => button.addEventListener('click', () => {
  const input = authForm.elements[button.dataset.passwordTarget];
  const visible = input.type === 'password';
  const en = localStorage.getItem('phoenix.language.v1') === 'en';
  input.type = visible ? 'text' : 'password';
  button.innerHTML = visible ? eyeClosedSvg : eyeOpenSvg;
  button.setAttribute('aria-label', en ? (visible ? 'Hide password' : 'Show password') : (visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'));
  button.title = en ? (visible ? 'Hide password' : 'Show password') : (visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
}));
authForm.addEventListener('submit', event => {
  event.preventDefault();
  if (authMode === 'register' && authForm.elements.password.value !== authForm.elements.confirmPassword.value) {
    document.getElementById('auth-note').textContent = localStorage.getItem('phoenix.language.v1') === 'en' ? 'The passwords do not match.' : 'Hai lần nhập mật khẩu chưa khớp.';
    document.getElementById('auth-note').classList.remove('success');
    return;
  }
  if (authMode === 'register') {
    const localAccount = {
      username: authForm.elements.username.value.trim(),
      identity: authForm.elements.identity.value.trim(),
      birthdate: authForm.elements.birthdate.value
    };
    localStorage.setItem('phoenix.localAccount.v1', JSON.stringify(localAccount));
    localStorage.setItem('phoenix.currentUser.v1', JSON.stringify(localAccount));
    renderAccountGreeting();
    authForm.elements.password.value = '';
    authForm.elements.confirmPassword.value = '';
    document.getElementById('auth-note').textContent = localStorage.getItem('phoenix.language.v1') === 'en' ? 'Account created on this device.' : 'Tạo tài khoản thành công trên thiết bị này.';
    document.getElementById('auth-note').classList.add('success');
    return;
  }
  document.getElementById('auth-note').textContent = localStorage.getItem('phoenix.language.v1') === 'en' ? 'The form is ready. Real accounts require an authentication service.' : 'Biểu mẫu đã nhập. Để sử dụng tài khoản thật, trang cần kết nối dịch vụ xác thực.';
  document.getElementById('auth-note').classList.remove('success');
});
renderAuthForm();
renderAccountGreeting();

const settingsDialog = document.getElementById('settings-dialog');
const settingsForm = document.getElementById('settings-form');
const defaultMotivation = 'Giới hạn của mày là do chính mày đặt ra, chứ không phải do nguyên tắc hay bất cứ ai đặt cho mày cả.';
const defaultMotivationEn = 'Your limits are set by you, not by rules or anyone else.';
function setTheme(theme) {
  document.body.classList.toggle('theme-light', theme === 'light');
  const longestStreakPhoenix = document.querySelector('.streak-best .phoenix-display > img');
  if (longestStreakPhoenix) {
    longestStreakPhoenix.src = theme === 'light' ? 'assets/phoenix-red.png' : 'assets/phoenix-fire.png';
  }
  localStorage.setItem('phoenix.theme.v1', theme);
}
const translations = {
  en: {
    'nav.home': 'Home', 'nav.short': 'Short-term plan', 'nav.long': 'Long-term goals',
    'home.tasks': 'Today’s tasks', 'home.planLink': 'View plan', 'short.title': 'Short-term plan',
    'short.planTab': 'To-do plan',
    'short.timelineTab': 'Timeline', 'short.planTitle': 'To-do plan', 'short.planSubtitle': 'Tasks for the selected day',
    'short.add': '+ Add task', 'short.addInline': '+ Add a new task', 'short.time': 'TIME',
    'long.title': 'Long-term goals',
    'long.calendar': 'Task calendar', 'long.goals': 'Monthly goals', 'long.addGoal': '+ Add goal',
    'long.month': 'MONTH', 'long.progress': 'PROGRESS',
    'dialog.save': 'Save settings', 'settings.name': 'Account name', 'settings.quote': 'Motivational quote',
    'settings.theme': 'Theme', 'settings.language': 'Language'
  }
};
function applyLanguage(language) {
  const en = language === 'en';
  const tx = (selector, vi, english) => {
    const element = document.querySelector(selector);
    if (element) element.textContent = en ? english : vi;
  };
  const label = (selector, vi, english) => {
    const element = document.querySelector(selector);
    if (element) element.firstChild.textContent = en ? english : vi;
  };
  document.documentElement.lang = en ? 'en' : 'vi';
  tx('.nav-link[data-page="home"] .nav-label', 'Trang chủ', 'Home');
  tx('.nav-link[data-page="short-term"] .nav-label', 'Lập kế hoạch trong ngày', 'Short-term plan');
  tx('.nav-link[data-page="long-term"] .nav-label', 'Mục tiêu dài hạn', 'Long-term goals');
  document.querySelector('.nav-link[data-page="home"]')?.setAttribute('aria-label', en ? 'Home' : 'Trang chủ');
  document.querySelector('.nav-link[data-page="short-term"]')?.setAttribute('aria-label', en ? 'Short-term plan' : 'Lập kế hoạch trong ngày');
  document.querySelector('.nav-link[data-page="long-term"]')?.setAttribute('aria-label', en ? 'Long-term goals' : 'Mục tiêu dài hạn');
  document.getElementById('open-account')?.setAttribute('aria-label', en ? 'Account' : 'Tài khoản');
  tx('.sidebar-footer-label', 'Tài khoản', 'Account');
  document.querySelector('.sidebar-toggle')?.setAttribute('aria-label', document.body.classList.contains('sidebar-collapsed') ? (en ? 'Expand navigation' : 'Mở rộng thanh điều hướng') : (en ? 'Collapse navigation' : 'Thu gọn thanh điều hướng'));
  document.querySelector('.sidebar-toggle')?.setAttribute('title', document.body.classList.contains('sidebar-collapsed') ? (en ? 'Expand navigation' : 'Mở rộng thanh điều hướng') : (en ? 'Collapse navigation' : 'Thu gọn thanh điều hướng'));
  document.getElementById('open-settings')?.setAttribute('aria-label', en ? 'Settings' : 'Cài đặt');
  document.getElementById('open-settings')?.setAttribute('title', en ? 'Settings' : 'Cài đặt');
  document.querySelector('.brand')?.setAttribute('aria-label', en ? 'Phoenix home' : 'Phoenix, trang chủ');
  tx('#home .section-head h2', 'Việc cần làm hôm nay', 'Today’s tasks');
  tx('#home .text-link span', 'Xem kế hoạch', 'View plan');
  tx('#daily-progress-title', 'Tiến độ theo ngày', 'Daily completion');
  document.getElementById('history-scroll').setAttribute('aria-label', en ? 'Drag horizontally or use arrow keys to view other days' : 'Kéo ngang hoặc dùng phím mũi tên để xem các ngày');
  document.getElementById('history-prev')?.setAttribute('aria-label', en ? 'View earlier days' : 'Xem các ngày trước');
  document.getElementById('history-prev')?.setAttribute('title', en ? 'View earlier days' : 'Xem các ngày trước');
  document.getElementById('history-next')?.setAttribute('aria-label', en ? 'View later days' : 'Xem các ngày sau');
  document.getElementById('history-next')?.setAttribute('title', en ? 'View later days' : 'Xem các ngày sau');
  tx('#daily-detail-title', 'Tiến độ ngày', 'Daily progress');
  tx('#dismiss-daily-detail', 'Đóng', 'Close');
  document.getElementById('close-daily-detail').setAttribute('aria-label', en ? 'Close' : 'Đóng');
  renderDailyProgressChart();
  tx('.streak-current .card-label', 'Chuỗi hiện tại', 'Current streak');
  tx('.streak-best .card-label', 'Chuỗi dài nhất', 'Longest streak');
  tx('.streak-current .card-note', 'Bắt đầu chuỗi đầu tiên hôm nay.', 'Start your first streak today.');
  tx('#short-term h1', 'Kế hoạch trong ngày', 'Short-term plan');
  tx('#add-task', '+ Thêm nhiệm vụ', '+ Add task');
  tx('#short-term .short-tab[data-short-tab="plan"]', 'Kế hoạch cần làm', 'To-do plan');
  tx('#short-term .short-tab[data-short-tab="timeline"]', 'Timeline', 'Timeline');
  tx('#short-term .plan-card .section-head h2', 'Kế hoạch cần làm', 'To-do plan');
  tx('#short-term .plan-card .section-head p', 'Danh sách nhiệm vụ trong ngày', 'Tasks for the selected day');
  tx('#short-term .plan-head span:nth-child(2)', 'VIỆC CẦN LÀM', 'TASK');
  tx('#short-term .plan-head span:nth-child(3)', 'THỜI GIAN', 'TIME');
  tx('#add-task-inline', '+ Thêm nhiệm vụ mới', '+ Add a new task');
  tx('#plan-empty', 'Chưa có nhiệm vụ. Hãy thêm việc đầu tiên.', 'No tasks yet. Add your first task.');
  tx('#plan-unupdated', 'Nhiệm vụ chưa cập nhật cho ngày này.', 'Tasks have not been updated for this day.');
  tx('#timeline-unupdated', 'Nhiệm vụ chưa cập nhật cho ngày này.', 'Tasks have not been updated for this day.');
  tx('.timeline-card .section-head h2', 'Timeline', 'Timeline');
  tx('.timeline-card .section-head p', 'Lịch trình hôm nay', 'Today’s schedule');
  tx('.timeline-card .today-dot', '● Hôm nay', '● Today');
  tx('#long-term h1', 'Mục tiêu dài hạn', 'Long-term goals');
  tx('.month-bar .date-today', 'Tháng này', 'This month');
  tx('.calendar-card .section-head h2', 'Lịch nhiệm vụ', 'Task calendar');
  tx('#add-calendar-task', '+ Thêm nhiệm vụ', '+ Add task');
  const weekdays = [...document.querySelectorAll('.calendar-weekdays span')];
  const weekVi = ['Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7','Chủ nhật'];
  const weekEn = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  weekdays.forEach((item, index) => item.textContent = en ? weekEn[index] : weekVi[index]);
  const currentDateBar = document.querySelector('.date-bar:not(.month-bar)');
  if (currentDateBar && typeof selectedDay !== 'undefined') {
    currentDateBar.querySelector('div strong').textContent = new Intl.DateTimeFormat(en ? 'en-US' : 'vi-VN', {weekday: 'long', day: 'numeric', month: 'long'}).format(selectedDay);
    const todaySelected = selectedDay.getTime() === today.getTime();
    currentDateBar.querySelector('div span').textContent = todaySelected ? (en ? 'TODAY' : 'HÔM NAY') : (en ? 'SELECTED DAY' : 'NGÀY ĐÃ CHỌN');
    currentDateBar.querySelector('.date-today').textContent = en ? 'Today' : 'Hôm nay';
  }
  if (typeof selectedMonth !== 'undefined') {
    const monthText = new Intl.DateTimeFormat(en ? 'en-US' : 'vi-VN', {month: 'long', year: 'numeric'}).format(selectedMonth);
    const monthTitle = document.querySelector('.month-bar div strong');
    if (monthTitle) monthTitle.textContent = en ? monthText : monthText.charAt(0).toLocaleUpperCase('vi-VN') + monthText.slice(1);
    const monthCaption = document.querySelector('.month-bar div span');
    if (monthCaption) monthCaption.textContent = en ? 'SELECTED MONTH' : 'THÁNG ĐÃ CHỌN';
  }
  document.querySelectorAll('.date-bar:not(.month-bar) button[aria-label]').forEach((button, index) => {
    button.setAttribute('aria-label', en ? (index === 0 ? 'Previous day' : 'Next day') : (index === 0 ? 'Ngày trước' : 'Ngày sau'));
  });
  document.querySelectorAll('.month-bar button[aria-label]').forEach((button, index) => {
    button.setAttribute('aria-label', en ? (index === 0 ? 'Previous month' : 'Next month') : (index === 0 ? 'Tháng trước' : 'Tháng sau'));
  });
  document.querySelector('.date-bar:not(.month-bar)')?.setAttribute('aria-label', en ? 'Selected date' : 'Ngày đang chọn');
  document.querySelector('.short-tabs')?.setAttribute('aria-label', en ? 'Short-term plan sections' : 'Các phần kế hoạch trong ngày');
  document.querySelector('.calendar-time-field input[name="hour"]')?.setAttribute('aria-label', en ? 'Hour' : 'Giờ');
  document.querySelector('.calendar-time-field input[name="minute"]')?.setAttribute('aria-label', en ? 'Minute' : 'Phút');
  document.querySelector('.calendar-time-field select[name="period"]')?.setAttribute('aria-label', en ? 'AM or PM' : 'AM hoặc PM');
  document.querySelectorAll('[data-password-target]').forEach(button => {
    const visible = authForm.elements[button.dataset.passwordTarget].type === 'text';
    button.setAttribute('aria-label', en ? (visible ? 'Hide password' : 'Show password') : (visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'));
    button.title = en ? (visible ? 'Hide password' : 'Show password') : (visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
  });
  document.querySelectorAll('.plan-row .task-info-button').forEach(button => { button.setAttribute('aria-label', en ? 'View task details' : 'Xem thông tin nhiệm vụ'); button.title = en ? 'Task details' : 'Thông tin nhiệm vụ'; });
  document.querySelectorAll('.plan-row .edit-task').forEach(button => { button.setAttribute('aria-label', en ? 'Edit task' : 'Chỉnh sửa nhiệm vụ'); button.title = en ? 'Edit task' : 'Chỉnh sửa nhiệm vụ'; });
  document.querySelectorAll('.plan-row .delete-task').forEach(button => { button.setAttribute('aria-label', en ? 'Delete task' : 'Xóa nhiệm vụ'); button.title = en ? 'Delete task' : 'Xóa nhiệm vụ'; });
  document.querySelectorAll('.goal-row .edit-goal').forEach(button => { button.setAttribute('aria-label', en ? 'Edit goal' : 'Chỉnh sửa mục tiêu'); button.title = en ? 'Edit goal' : 'Chỉnh sửa mục tiêu'; });
  document.querySelectorAll('.goal-row .goal-info-button').forEach(button => { button.setAttribute('aria-label', en ? 'View goal details' : 'Xem thông tin mục tiêu'); button.title = en ? 'Goal details' : 'Thông tin mục tiêu'; });
  document.querySelectorAll('.goal-row .delete-goal').forEach(button => { button.setAttribute('aria-label', en ? 'Delete goal' : 'Xóa mục tiêu'); button.title = en ? 'Delete goal' : 'Xóa mục tiêu'; });
  if (typeof renderCalendar === 'function') renderCalendar();
  tx('.goals-card .section-head h2', 'Mục tiêu tháng', 'Monthly goals');
  tx('#add-goal', '+ Thêm mục tiêu', '+ Add goal');
  const goalCount = document.querySelector('.goals-card .count-pill');
  if (goalCount) goalCount.textContent = `${document.querySelectorAll('.goal-row').length} ${en ? 'goals' : 'mục tiêu'}`;
  tx('.goals-card .goal-head span:nth-child(2)', 'TÊN NHIỆM VỤ', 'TASK');
  tx('.goals-card .goal-head span:nth-child(3)', 'THÁNG', 'MONTH');
  tx('.goals-card .goal-head span:nth-child(4)', 'TIẾN ĐỘ', 'PROGRESS');
  tx('#goal-dialog-title', 'Thêm mục tiêu tháng', 'Add monthly goal');
  tx('#task-dialog-title', 'Thêm nhiệm vụ', 'Add task');
  label('#task-form > label:first-of-type', 'Tên nhiệm vụ', 'Task name');
  tx('#task-form .time-fields > div:first-child .task-time-label', 'Bắt đầu', 'Start');
  tx('#task-form .time-fields > div:last-child .task-time-label', 'Kết thúc', 'End');
  tx('.end-unknown-toggle span', 'Không xác định', 'Unspecified');
  planList.querySelectorAll('.plan-row').forEach(row => {
    const start = row.dataset.start || '';
    const end = row.dataset.end !== undefined ? row.dataset.end : '';
    row.querySelector('time').innerHTML = formatTaskTimeHtml(start, end);
    const slot = timelineList.querySelector(`[data-task-id="${row.dataset.taskId}"]`);
    if (slot) slot.querySelector('.time-event span').textContent = formatTaskTimeText(start, end);
  });
  document.querySelector('#task-form input[name="title"]').placeholder = en ? 'Example: Read a book' : 'Ví dụ: Đọc sách';
  document.querySelector('#task-form input[name="title"]').placeholder = en ? 'Example: Read a book' : 'Ví dụ: Đọc sách';
  tx('#close-task-dialog', '×', '×');
  tx('#cancel-task', 'Hủy', 'Cancel');
  tx('#task-form button[type="submit"]', 'Lưu nhiệm vụ', 'Save task');
  tx('#delete-dialog h2', 'Xóa nhiệm vụ?', 'Delete task?');
  tx('#delete-dialog p', 'Bạn có chắc muốn xóa nhiệm vụ này không?', 'Are you sure you want to delete this task?');
  tx('#cancel-delete', 'Hủy', 'Cancel');
  tx('#confirm-delete', 'Xóa nhiệm vụ', 'Delete task');
  tx('#task-info-dialog h2', 'Thông tin nhiệm vụ', 'Task details');
  tx('#task-info-dialog .task-metadata > div:first-child dt', 'Thời điểm nhập nhiệm vụ', 'Added on');
  tx('#task-info-dialog .task-metadata > div:last-child dt', 'Tài khoản nhập', 'Added by');
  tx('#dismiss-task-info', 'Đóng', 'Close');
  tx('#goal-info-dialog h2', 'Thông tin mục tiêu', 'Goal details');
  tx('#goal-info-dialog .task-metadata > div:first-child dt', 'Thời điểm thêm mục tiêu', 'Added on');
  tx('#goal-info-dialog .task-metadata > div:last-child dt', 'Tài khoản thêm', 'Added by');
  tx('#dismiss-goal-info', 'Đóng', 'Close');
  tx('#calendar-task-dialog h2', 'Thêm nhiệm vụ theo ngày', 'Add task to date');
  label('#calendar-task-form label', 'Tên nhiệm vụ', 'Task name');
  document.querySelector('#calendar-task-form input[name="title"]').placeholder = en ? 'Example: Review chapter 1' : 'Ví dụ: Ôn tập chương 1';
  const calendarLegend = document.querySelector('.calendar-time-field legend');
  if (calendarLegend) calendarLegend.textContent = en ? 'Time (optional)' : 'Thời gian (không bắt buộc)';
  tx('#cancel-calendar-task', 'Hủy', 'Cancel');
  tx('#calendar-task-form button[type="submit"]', 'Lưu nhiệm vụ', 'Save task');
  tx('#calendar-delete-dialog h2', 'Xóa nhiệm vụ?', 'Delete task?');
  tx('#calendar-delete-dialog p', 'Bạn có chắc muốn xóa nhiệm vụ này không?', 'Are you sure you want to delete this task?');
  tx('#cancel-calendar-delete', 'Hủy', 'Cancel');
  tx('#confirm-calendar-delete', 'Xóa nhiệm vụ', 'Delete task');
  document.getElementById('close-calendar-delete').setAttribute('aria-label', en ? 'Close' : 'Đóng');
  tx('#goal-dialog-title', 'Thêm mục tiêu tháng', 'Add monthly goal');
  label('#goal-edit-form label:nth-of-type(1)', 'Tên nhiệm vụ', 'Task name');
  label('#goal-edit-form label:nth-of-type(2)', 'Tháng thực hiện', 'Month');
  label('#goal-edit-form label:nth-of-type(3)', 'Tiến độ (%)', 'Progress (%)');
  document.querySelector('#goal-edit-form input[name="title"]').placeholder = en ? 'Example: Finish a course' : 'Ví dụ: Hoàn thành khóa học';
  tx('#cancel-goal-edit', 'Hủy', 'Cancel');
  tx('#goal-edit-form button[type="submit"]', 'Lưu thay đổi', 'Save changes');
  tx('#goal-delete-dialog h2', 'Xóa mục tiêu?', 'Delete goal?');
  tx('#goal-delete-dialog p', 'Bạn có chắc muốn xóa mục tiêu này không?', 'Are you sure you want to delete this goal?');
  tx('#cancel-goal-delete', 'Hủy', 'Cancel');
  tx('#confirm-goal-delete', 'Xóa mục tiêu', 'Delete goal');
  tx('#account-dialog h2', 'Tài khoản Phoenix', 'Phoenix account');
  tx('#show-register', 'Đăng ký', 'Sign up');
  tx('#show-login', 'Quay lại đăng nhập', 'Back to sign in');
  tx('.login-only p', 'Nếu chưa có tài khoản thì nhấn vào mục đăng ký.', 'Don’t have an account? Choose sign up.');
  tx('.register-only p', 'Đã có tài khoản?', 'Already have an account?');
  tx('.auth-submit', authMode === 'register' ? 'Tạo tài khoản' : 'Đăng nhập', authMode === 'register' ? 'Create account' : 'Sign in');
  tx('#session-question', 'Bạn muốn đăng xuất hay đăng nhập tài khoản khác?', 'Would you like to sign out or use another account?');
  tx('#switch-account', 'Đăng nhập tài khoản khác', 'Sign in with another account');
  tx('#logout-account', 'Đăng xuất', 'Sign out');
  tx('#auth-username', '', '');
  const usernameLabel = document.querySelector('label[for="auth-username"]');
  if (usernameLabel) usernameLabel.textContent = en ? 'Account name' : 'Tên tài khoản';
  label('#auth-identity-label', 'Gmail hoặc số điện thoại', 'Email or phone number');
  const authLabels = [...document.querySelectorAll('#auth-form > label.form-field')];
  if (authLabels[1]) authLabels[1].firstChild.textContent = en ? 'Date of birth' : 'Ngày tháng năm sinh';
  if (authLabels[2]) authLabels[2].firstChild.textContent = en ? 'Password' : 'Mật khẩu';
  if (authLabels[3]) authLabels[3].firstChild.textContent = en ? 'Confirm password' : 'Nhập lại mật khẩu';
  const authIdentity = authForm.elements.identity;
  authIdentity.placeholder = authMode !== 'register'
    ? (en ? 'Enter email or phone number' : 'Nhập Gmail hoặc số điện thoại')
    : authMethod === 'phone' ? '0XXXXXXXXX' : (en ? 'name@example.com' : 'ten@gmail.com');
  if (authMode === 'register' && authMethod === 'phone') authIdentity.title = en ? 'Enter exactly 10 digits, starting with 0.' : 'Số điện thoại phải có đúng 10 chữ số và bắt đầu bằng 0.';
  const birthdateInput = authForm.elements.birthdate;
  birthdateInput.setAttribute('aria-label', en ? 'Date of birth' : 'Ngày tháng năm sinh');
  tx('[data-auth-method="email"]', 'Gmail', 'Email');
  tx('[data-auth-method="phone"]', 'Số điện thoại', 'Phone number');
  tx('#account-session-dialog h2', 'Tài khoản', 'Account');
  tx('#close-account-session', '×', '×');
  tx('#close-account', '×', '×');
  document.querySelectorAll('.dialog-close').forEach(button => button.setAttribute('aria-label', en ? 'Close' : 'Đóng'));
  tx('#close-settings', '← Quay lại Phoenix', '← Back to Phoenix');
  tx('.settings-status', 'Đã lưu cài đặt.', 'Settings saved.');
  const settingsSections = document.querySelectorAll('.settings-section');
  const settingsHeads = ['Chi tiết tài khoản','Câu động lực','Giao diện','Ngôn ngữ','Thanh điều hướng'];
  const settingsHeadsEn = ['Account details','Motivational quote','Appearance','Language','Navigation bar'];
  settingsSections.forEach((section, index) => {
    const heading = section.querySelector('h2');
    if (heading) heading.textContent = en ? settingsHeadsEn[index] : settingsHeads[index];
  });
  const calendarAddTitle = document.querySelector('#calendar-task-dialog h2');
  if (calendarAddTitle) calendarAddTitle.textContent = en ? 'Add task to date' : 'Thêm nhiệm vụ theo ngày';
  const thresholdText = document.querySelector('.threshold>span:nth-child(2)');
  if (thresholdText) thresholdText.innerHTML = `<strong>${en ? 'Streak target' : 'Mốc giữ chuỗi'}</strong> — ${en ? 'Complete at least 80% of today’s tasks.' : 'Hoàn thành ít nhất 80% nhiệm vụ hôm nay.'}`;

  tx('.settings-back span', 'Quay lại Phoenix', 'Back to Phoenix');
  tx('.settings-sidebar h3', 'Hồ sơ', 'Profile');
  const settingGroups = [...document.querySelectorAll('.settings-sidebar h3')];
  if (settingGroups[1]) settingGroups[1].textContent = en ? 'App' : 'Ứng dụng';
  tx('[data-settings-target="settings-account"]', 'Tài khoản', 'Account');
  tx('[data-settings-target="settings-motivation"]', 'Câu động lực', 'Motivational quote');
  tx('[data-settings-target="settings-appearance"]', 'Giao diện', 'Appearance');
  tx('[data-settings-target="settings-language-section"]', 'Ngôn ngữ', 'Language');
  tx('[data-settings-target="settings-general"]', 'Tổng quát', 'General');
  tx('.settings-page-heading h1', 'Tài khoản', 'Account');
  tx('.settings-page-heading p', 'Xem và chỉnh sửa cài đặt Phoenix.', 'Review and change your Phoenix settings.');
  tx('#settings-account h2', 'Chi tiết tài khoản', 'Account details');
  tx('#settings-account strong', 'Tên tài khoản', 'Account name');
  tx('#settings-account p', 'Tên hiển thị trong Phoenix.', 'The name shown in Phoenix.');
  tx('#settings-motivation strong', 'Câu động lực', 'Motivational quote');
  tx('#settings-motivation p', 'Câu xuất hiện trên trang chủ.', 'The quote shown on the home page.');
  tx('#settings-appearance strong', 'Giao diện', 'Appearance');
  tx('#settings-appearance p', 'Chọn giao diện sáng hoặc tối.', 'Choose a light or dark theme.');
  tx('#settings-language-section strong', 'Ngôn ngữ', 'Language');
  tx('#settings-language-section p', 'Ngôn ngữ hiển thị của Phoenix.', 'The display language for Phoenix.');
  document.querySelector('.theme-picker')?.setAttribute('aria-label', en ? 'Choose theme' : 'Chọn giao diện');
  document.querySelector('[data-theme-choice="light"]')?.setAttribute('aria-label', en ? 'Light theme' : 'Giao diện sáng');
  document.querySelector('[data-theme-choice="light"]')?.setAttribute('title', en ? 'Light theme' : 'Giao diện sáng');
  document.querySelector('[data-theme-choice="dark"]')?.setAttribute('aria-label', en ? 'Dark theme' : 'Giao diện tối');
  document.querySelector('[data-theme-choice="dark"]')?.setAttribute('title', en ? 'Dark theme' : 'Giao diện tối');
  tx('#settings-general strong', 'Thanh điều hướng', 'Navigation bar');
  tx('#settings-general p', 'Thu gọn thanh điều hướng bên trái.', 'Collapse the left navigation bar.');
  tx('#close-settings', '← Quay lại Phoenix', '← Back to Phoenix');
  const nameField = document.getElementById('setting-account-name');
  if (!nameField.disabled) nameField.placeholder = en ? 'Display name' : 'Tên hiển thị';
  else nameField.placeholder = en ? 'Sign in to change your account name' : 'Đăng nhập để đổi tên tài khoản';
  document.querySelector('#setting-motivation').placeholder = en ? 'Your daily motivational quote' : 'Câu động lực mỗi ngày của bạn';
  const storedQuote = localStorage.getItem('phoenix.motivation.v1');
  if (storedQuote === null || storedQuote === defaultMotivation || storedQuote === defaultMotivationEn) {
    const localizedDefault = en ? defaultMotivationEn : defaultMotivation;
    document.querySelector('#home .hero-quote').textContent = `“${localizedDefault}”`;
    document.querySelector('#setting-motivation').value = localizedDefault;
  } else {
    document.querySelector('#home .hero-quote').textContent = storedQuote ? `“${storedQuote}”` : '';
    document.querySelector('#setting-motivation').value = storedQuote;
  }
  renderAccountGreeting();
  document.getElementById('settings-search').placeholder = en ? 'Search settings' : 'Tìm cài đặt';
  const settingStatus = document.getElementById('settings-status');
  if (settingStatus.textContent) settingStatus.textContent = en ? 'Settings saved.' : 'Đã lưu cài đặt.';
  document.querySelectorAll('.goal-row').forEach(row => {
    if (row.dataset.goalMonth) row.querySelector('time').textContent = monthLabel(row.dataset.goalMonth);
  });
  syncTasks();
  if (typeof selectedDay !== 'undefined' && selectedDay.getTime() !== today.getTime()) {
    document.getElementById('plan-count').textContent = en ? 'Not updated' : 'Chưa cập nhật';
  }
}
document.getElementById('open-settings').addEventListener('click', () => {
  document.getElementById('setting-sidebar-collapsed').checked = document.body.classList.contains('sidebar-collapsed');
  const current = JSON.parse(localStorage.getItem('phoenix.currentUser.v1') || 'null');
  const nameField = document.getElementById('setting-account-name');
  nameField.value = current?.username || '';
  nameField.disabled = !current;
  nameField.placeholder = current ? '' : 'Đăng nhập để đổi tên tài khoản';
  const storedQuote = localStorage.getItem('phoenix.motivation.v1');
  document.getElementById('setting-motivation').value = storedQuote === null ? (localStorage.getItem('phoenix.language.v1') === 'en' ? defaultMotivationEn : defaultMotivation) : storedQuote;
  document.getElementById('setting-theme').value = localStorage.getItem('phoenix.theme.v1') || 'dark';
  document.querySelectorAll('[data-theme-choice]').forEach(button => button.classList.toggle('active', button.dataset.themeChoice === document.getElementById('setting-theme').value));
  document.getElementById('setting-language').value = localStorage.getItem('phoenix.language.v1') || 'vi';
  settingsDialog.showModal();
});
document.getElementById('close-settings').addEventListener('click', () => settingsDialog.close());
document.getElementById('setting-sidebar-collapsed').addEventListener('change', event => setSidebarCollapsed(event.target.checked));
document.querySelectorAll('[data-settings-target]').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('[data-settings-target]').forEach(item => item.classList.toggle('active', item === button));
  document.getElementById(button.dataset.settingsTarget).scrollIntoView({behavior: 'smooth', block: 'start'});
}));
document.getElementById('settings-search').addEventListener('input', event => {
  const query = event.target.value.trim().toLocaleLowerCase();
  document.querySelectorAll('[data-settings-target]').forEach(button => {
    button.hidden = query && !button.textContent.toLocaleLowerCase().includes(query);
  });
});
document.querySelectorAll('[data-theme-choice]').forEach(button => button.addEventListener('click', () => {
  document.getElementById('setting-theme').value = button.dataset.themeChoice;
  document.querySelectorAll('[data-theme-choice]').forEach(item => item.classList.toggle('active', item === button));
  saveSettings();
}));
function saveSettings() {
  const data = new FormData(settingsForm);
  const accountName = String(data.get('accountName') || '').trim();
  const current = JSON.parse(localStorage.getItem('phoenix.currentUser.v1') || 'null');
  if (current && accountName) {
    current.username = accountName;
    localStorage.setItem('phoenix.currentUser.v1', JSON.stringify(current));
    localStorage.setItem('phoenix.localAccount.v1', JSON.stringify(current));
    renderAccountGreeting();
  }
  const language = String(data.get('language') || 'vi');
  const quote = String(data.get('motivation') || '').trim();
  localStorage.setItem('phoenix.motivation.v1', quote);
  document.querySelector('#home .hero-quote').textContent = quote ? `“${quote}”` : '';
  setTheme(String(data.get('theme') || 'dark'));
  localStorage.setItem('phoenix.language.v1', language);
  applyLanguage(language);
  document.getElementById('settings-status').textContent = language === 'en' ? 'Settings saved.' : 'Đã lưu cài đặt.';
}
let settingsSaveTimer;
settingsForm.addEventListener('input', () => {
  clearTimeout(settingsSaveTimer);
  settingsSaveTimer = setTimeout(saveSettings, 250);
});
settingsForm.addEventListener('change', saveSettings);
settingsForm.addEventListener('submit', event => event.preventDefault());
setTheme(localStorage.getItem('phoenix.theme.v1') || 'dark');
const savedQuote = localStorage.getItem('phoenix.motivation.v1');
if (savedQuote) document.querySelector('#home .hero-quote').textContent = `“${savedQuote}”`;
applyLanguage(localStorage.getItem('phoenix.language.v1') || 'vi');
