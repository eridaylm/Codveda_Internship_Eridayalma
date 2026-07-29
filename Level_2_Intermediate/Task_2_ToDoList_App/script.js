

(function () {
  'use strict';

  const STORAGE_KEY = 'taskzen_todos';

  const taskInput = document.getElementById('taskInput');
  const addBtn = document.getElementById('addBtn');
  const taskList = document.getElementById('taskList');
  const taskCount = document.getElementById('taskCount');
  const clearDoneBtn = document.getElementById('clearDoneBtn');
  const progressPercent = document.getElementById('progressPercent');
  const progressFill = document.getElementById('progressFill');
  const priorityBtns = document.querySelectorAll('.priority-btn');
  const filterBtns = document.querySelectorAll('.toolbar__filter');

  let todos = [];
  let currentFilter = 'all';
  let currentPriority = 'low';

  function saveTodos() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  }

  function loadTodos() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        todos = JSON.parse(stored);
      }
    } catch (e) {
      todos = [];
    }
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 7);
  }

  function formatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;

    if (diff < 60000) {
      return 'Just now';
    }

    if (diff < 3600000) {
      const mins = Math.floor(diff / 60000);
      return mins + 'm ago';
    }

    if (diff < 86400000) {
      const hrs = Math.floor(diff / 3600000);
      return hrs + 'h ago';
    }

    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function addTask() {
    const text = taskInput.value.trim();
    if (!text) {
      taskInput.focus();
      taskInput.classList.add('input-area__field--shake');
      setTimeout(() => taskInput.classList.remove('input-area__field--shake'), 400);
      return;
    }

    const newTask = {
      id: generateId(),
      text: text,
      done: false,
      priority: currentPriority,
      createdAt: Date.now()
    };

    todos.unshift(newTask);
    saveTodos();
    taskInput.value = '';
    taskInput.focus();
    renderTasks();
  }

  function toggleTask(id) {
    const task = todos.find(t => t.id === id);
    if (task) {
      task.done = !task.done;
      saveTodos();
      renderTasks();
    }
  }

  function deleteTask(id) {
    const taskEl = document.querySelector('[data-id="' + id + '"]');
    if (taskEl) {
      taskEl.classList.add('task-item--removing');
      taskEl.addEventListener('animationend', () => {
        todos = todos.filter(t => t.id !== id);
        saveTodos();
        renderTasks();
      }, { once: true });
    } else {
      todos = todos.filter(t => t.id !== id);
      saveTodos();
      renderTasks();
    }
  }

  function clearDoneTasks() {
    const doneTasks = todos.filter(t => t.done);
    if (doneTasks.length === 0) return;

    doneTasks.forEach(t => {
      const el = document.querySelector('[data-id="' + t.id + '"]');
      if (el) el.classList.add('task-item--removing');
    });

    setTimeout(() => {
      todos = todos.filter(t => !t.done);
      saveTodos();
      renderTasks();
    }, 260);
  }

  function getFilteredTasks() {
    switch (currentFilter) {
      case 'active':
        return todos.filter(t => !t.done);
      case 'done':
        return todos.filter(t => t.done);
      default:
        return todos;
    }
  }

  function createTaskElement(task) {
    const item = document.createElement('div');
    item.className = 'task-item' + (task.done ? ' task-item--done' : '');
    item.dataset.id = task.id;

    const priorityDot = document.createElement('div');
    priorityDot.className = 'task-item__priority task-item__priority--' + task.priority;
    priorityDot.title = task.priority.charAt(0).toUpperCase() + task.priority.slice(1) + ' priority';

    const checkbox = document.createElement('div');
    checkbox.className = 'task-item__checkbox';
    checkbox.setAttribute('role', 'checkbox');
    checkbox.setAttribute('aria-checked', task.done ? 'true' : 'false');
    checkbox.setAttribute('tabindex', '0');
    checkbox.setAttribute('aria-label', 'Mark task as ' + (task.done ? 'not done' : 'done'));

    if (task.done) {
      const checkIcon = document.createElement('i');
      checkIcon.className = 'fa-solid fa-check';
      checkbox.appendChild(checkIcon);
    }

    checkbox.addEventListener('click', () => toggleTask(task.id));
    checkbox.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleTask(task.id);
      }
    });

    const textSpan = document.createElement('span');
    textSpan.className = 'task-item__text';
    textSpan.textContent = task.text;

    const timeSpan = document.createElement('span');
    timeSpan.className = 'task-item__time';
    timeSpan.textContent = formatTime(task.createdAt);

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'task-item__delete';
    deleteBtn.setAttribute('aria-label', 'Delete task');
    deleteBtn.title = 'Delete task';

    const trashIcon = document.createElement('i');
    trashIcon.className = 'fa-solid fa-trash-can';
    deleteBtn.appendChild(trashIcon);

    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteTask(task.id);
    });

    item.appendChild(priorityDot);
    item.appendChild(checkbox);
    item.appendChild(textSpan);
    item.appendChild(timeSpan);
    item.appendChild(deleteBtn);

    return item;
  }

  function createEmptyState() {
    const empty = document.createElement('div');
    empty.className = 'empty-state';

    let iconClass, title, text;

    switch (currentFilter) {
      case 'active':
        iconClass = 'fa-solid fa-circle-check';
        title = 'All caught up!';
        text = 'No active tasks. Enjoy your free time.';
        break;
      case 'done':
        iconClass = 'fa-solid fa-clipboard-list';
        title = 'Nothing completed yet';
        text = 'Complete some tasks and they will appear here.';
        break;
      default:
        iconClass = 'fa-solid fa-inbox';
        title = 'Your task list is empty';
        text = 'Add a new task above to get started.';
    }

    empty.innerHTML =
      '<div class="empty-state__icon"><i class="' + iconClass + '"></i></div>' +
      '<div class="empty-state__title">' + title + '</div>' +
      '<div class="empty-state__text">' + text + '</div>';

    return empty;
  }

  function renderTasks() {
    const filtered = getFilteredTasks();

    taskList.innerHTML = '';

    if (filtered.length === 0) {
      taskList.appendChild(createEmptyState());
    } else {

      filtered.forEach((task, index) => {
        const el = createTaskElement(task);
        el.style.animationDelay = (index * 0.04) + 's';
        taskList.appendChild(el);
      });
    }

    updateStats();
  }

  function updateStats() {
    const total = todos.length;
    const done = todos.filter(t => t.done).length;
    const active = total - done;
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);

    let countText = total + ' task' + (total !== 1 ? 's' : '');
    if (total > 0) {
      countText += ' | ' + done + ' done, ' + active + ' active';
    }
    taskCount.innerHTML = '<i class="fa-solid fa-circle-info"></i> ' + countText;

    progressPercent.textContent = percent + '%';
    progressFill.style.width = percent + '%';

    clearDoneBtn.style.display = done > 0 ? 'flex' : 'none';
  }

  function setupPriorityButtons() {
    priorityBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        priorityBtns.forEach(b => b.classList.remove('priority-btn--active'));
        btn.classList.add('priority-btn--active');
        currentPriority = btn.dataset.priority;
      });
    });
  }

  function setupFilterButtons() {
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('toolbar__filter--active'));
        btn.classList.add('toolbar__filter--active');
        currentFilter = btn.dataset.filter;
        renderTasks();
      });
    });
  }

  function setupEventListeners() {

    addBtn.addEventListener('click', addTask);

    taskInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addTask();
      }
    });

    clearDoneBtn.addEventListener('click', clearDoneTasks);
  }

  function init() {
    loadTodos();
    setupPriorityButtons();
    setupFilterButtons();
    setupEventListeners();
    renderTasks();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
