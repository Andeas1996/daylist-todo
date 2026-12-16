'use strict';

// The same storage key is kept so existing DAYLIST tasks remain available.
const STORAGE_KEY = 'daylist.tasks.v1';

const taskForm = document.querySelector('#task-form');
const taskInput = document.querySelector('#task-input');
const taskList = document.querySelector('#task-list');
const taskSummary = document.querySelector('#task-summary');
const emptyState = document.querySelector('#empty-state');
const emptyTitle = document.querySelector('#empty-title');
const emptyDescription = document.querySelector('#empty-description');
const clearCompletedButton = document.querySelector('#clear-completed');
const formHint = document.querySelector('#form-hint');
const todayLabel = document.querySelector('#today-label');
const filterButtons = document.querySelectorAll('.filter-button');

const totalCount = document.querySelector('#total-count');
const activeCount = document.querySelector('#active-count');
const completedCountElement = document.querySelector('#completed-count');
const navAllCount = document.querySelector('#nav-all-count');
const navActiveCount = document.querySelector('#nav-active-count');
const navCompletedCount = document.querySelector('#nav-completed-count');
const progressRing = document.querySelector('#progress-ring');
const progressPercent = document.querySelector('#progress-percent');
const progressTitle = document.querySelector('#progress-title');
const progressCopy = document.querySelector('#progress-copy');
const progressBar = document.querySelector('#progress-bar');
const progressFraction = document.querySelector('#progress-fraction');

let tasks = loadTasks();
let currentFilter = 'all';

function loadTasks() {
  try {
    const savedTasks = localStorage.getItem(STORAGE_KEY);
    if (!savedTasks) return [];

    const parsedTasks = JSON.parse(savedTasks);
    if (!Array.isArray(parsedTasks)) return [];

    return parsedTasks.filter((task) =>
      task &&
      typeof task.id === 'string' &&
      typeof task.text === 'string' &&
      typeof task.completed === 'boolean'
    );
  } catch (error) {
    console.error('Не удалось загрузить сохранённые задачи:', error);
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    formHint.textContent = 'Нажмите Enter, чтобы добавить задачу.';
    formHint.classList.remove('is-error');
    return true;
  } catch (error) {
    console.error('Не удалось сохранить задачи:', error);
    formHint.textContent = 'Не удалось сохранить данные. Проверьте настройки браузера.';
    formHint.classList.add('is-error');
    return false;
  }
}

function createTask(text) {
  return {
    id: createId(),
    text,
    completed: false,
    createdAt: new Date().toISOString()
  };
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function addTask(text) {
  tasks.unshift(createTask(text));
  saveTasks();
  renderTasks();
}

function toggleTask(id) {
  tasks = tasks.map((task) =>
    task.id === id ? { ...task, completed: !task.completed } : task
  );
  saveTasks();
  renderTasks();
}

function deleteTask(id) {
  tasks = tasks.filter((task) => task.id !== id);
  saveTasks();
  renderTasks();
}

function clearCompletedTasks() {
  tasks = tasks.filter((task) => !task.completed);
  saveTasks();
  renderTasks();
}

function getVisibleTasks() {
  if (currentFilter === 'active') return tasks.filter((task) => !task.completed);
  if (currentFilter === 'completed') return tasks.filter((task) => task.completed);
  return tasks;
}

function makeTaskElement(task) {
  const item = document.createElement('li');
  item.className = `task-item${task.completed ? ' is-completed' : ''}`;
  item.dataset.id = task.id;

  const checkButton = document.createElement('button');
  checkButton.className = 'check-button';
  checkButton.type = 'button';
  checkButton.setAttribute('aria-label', task.completed ? 'Вернуть задачу в активные' : 'Отметить задачу выполненной');
  checkButton.setAttribute('aria-pressed', String(task.completed));
  checkButton.innerHTML = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3 8 3.1 3.1L13 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  checkButton.addEventListener('click', () => toggleTask(task.id));

  const taskText = document.createElement('span');
  taskText.className = 'task-text';
  taskText.textContent = task.text;

  const deleteButton = document.createElement('button');
  deleteButton.className = 'delete-button';
  deleteButton.type = 'button';
  deleteButton.setAttribute('aria-label', `Удалить задачу: ${task.text}`);
  deleteButton.innerHTML = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.5 6h11M8 6V4.5h4V6m2.8 0-.6 9.2H5.8L5.2 6m3 3v3.5m3.6-3.5v3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  deleteButton.addEventListener('click', () => deleteTask(task.id));

  item.append(checkButton, taskText);
  if (task.completed) {
    const state = document.createElement('span');
    state.className = 'task-state';
    state.textContent = 'Готово';
    item.append(state);
  }
  item.append(deleteButton);
  return item;
}

function updateProgress(total, completed) {
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
  const degrees = percentage * 3.6;

  progressRing.style.setProperty('--progress', `${degrees}deg`);
  progressRing.setAttribute('aria-label', `Выполнено ${percentage} процентов`);
  progressPercent.textContent = `${percentage}%`;
  progressBar.style.width = `${percentage}%`;
  progressFraction.textContent = `${completed} из ${total}`;

  if (total === 0) {
    progressTitle.textContent = 'Всё начинается с малого';
    progressCopy.textContent = 'Добавьте первую задачу, чтобы увидеть свой прогресс.';
  } else if (percentage === 100) {
    progressTitle.textContent = 'Отличная работа!';
    progressCopy.textContent = 'Все задачи выполнены. Можно выдохнуть и похвалить себя.';
  } else if (percentage >= 60) {
    progressTitle.textContent = 'Вы хорошо продвинулись';
    progressCopy.textContent = 'Большая часть плана уже позади. Осталось совсем немного.';
  } else if (percentage > 0) {
    progressTitle.textContent = 'Хорошее начало';
    progressCopy.textContent = 'Каждая выполненная задача приближает вас к цели.';
  } else {
    progressTitle.textContent = 'Ваш план готов к старту';
    progressCopy.textContent = 'Выберите одну задачу и начните с неё.';
  }
}

function renderTasks() {
  const visibleTasks = getVisibleTasks();
  const completed = tasks.filter((task) => task.completed).length;
  const active = tasks.length - completed;

  taskList.replaceChildren(...visibleTasks.map(makeTaskElement));
  totalCount.textContent = String(tasks.length);
  activeCount.textContent = String(active);
  completedCountElement.textContent = String(completed);
  navAllCount.textContent = String(tasks.length);
  navActiveCount.textContent = String(active);
  navCompletedCount.textContent = String(completed);

  taskSummary.textContent = tasks.length === 0
    ? 'Здесь появятся ваши задачи'
    : `${active} в работе · ${completed} выполнено`;

  const shouldShowEmpty = visibleTasks.length === 0;
  emptyState.classList.toggle('is-visible', shouldShowEmpty);
  taskList.hidden = shouldShowEmpty;

  if (tasks.length === 0) {
    emptyTitle.textContent = 'Начните с первой задачи';
    emptyDescription.textContent = 'Запишите то, что важно сделать. Остальное станет понятнее.';
  } else if (currentFilter === 'active') {
    emptyTitle.textContent = 'Все задачи выполнены';
    emptyDescription.textContent = 'Отличная работа! Сейчас в списке нет активных задач.';
  } else if (currentFilter === 'completed') {
    emptyTitle.textContent = 'Пока ничего не выполнено';
    emptyDescription.textContent = 'Отмечайте задачи галочкой, когда закончите.';
  }

  clearCompletedButton.hidden = completed === 0;
  updateProgress(tasks.length, completed);
}

function setFilter(filter) {
  currentFilter = filter;
  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === filter;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });
  renderTasks();
}

taskForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = taskInput.value.trim();

  if (!text) {
    formHint.textContent = 'Введите название задачи.';
    formHint.classList.add('is-error');
    taskInput.focus();
    return;
  }

  addTask(text);
  taskInput.value = '';
  taskInput.focus();
});

filterButtons.forEach((button) => {
  button.addEventListener('click', () => setFilter(button.dataset.filter));
});

clearCompletedButton.addEventListener('click', clearCompletedTasks);

todayLabel.textContent = new Intl.DateTimeFormat('ru-RU', {
  weekday: 'long',
  day: 'numeric',
  month: 'long'
}).format(new Date());

renderTasks();
