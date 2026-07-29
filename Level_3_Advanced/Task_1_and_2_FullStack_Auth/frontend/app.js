

(function () {
  'use strict';

  const API_BASE = 'http://localhost:5000/api';

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const loginPage = $('#loginPage');
  const registerPage = $('#registerPage');
  const dashboardPage = $('#dashboardPage');

  const loginForm = $('#loginForm');
  const loginEmail = $('#loginEmail');
  const loginPassword = $('#loginPassword');
  const loginAlert = $('#loginAlert');
  const loginAlertText = $('#loginAlertText');
  const loginBtn = $('#loginBtn');

  const registerForm = $('#registerForm');
  const registerName = $('#registerName');
  const registerEmail = $('#registerEmail');
  const registerPassword = $('#registerPassword');
  const registerAlert = $('#registerAlert');
  const registerAlertText = $('#registerAlertText');
  const registerBtn = $('#registerBtn');

  const navUserName = $('#navUserName');
  const dashGreeting = $('#dashGreeting');
  const logoutBtn = $('#logoutBtn');
  const newTaskInput = $('#newTaskInput');
  const addTaskBtn = $('#addTaskBtn');
  const taskList = $('#taskList');
  const dashAlert = $('#dashAlert');
  const dashAlertText = $('#dashAlertText');
  const dashSuccess = $('#dashSuccess');
  const dashSuccessText = $('#dashSuccessText');

  const statTotal = $('#statTotal');
  const statDone = $('#statDone');
  const statPending = $('#statPending');

  const editModal = $('#editModal');
  const editForm = $('#editForm');
  const editTitle = $('#editTitle');
  const editDesc = $('#editDesc');
  const modalClose = $('#modalClose');
  const modalCancel = $('#modalCancel');

  let tasks = [];
  let currentFilter = 'all';
  let currentPriority = 'medium';
  let editingTaskId = null;
  let editPriority = 'medium';

  function getToken() {
    return localStorage.getItem('taskzen_token');
  }

  function getUser() {
    try {
      return JSON.parse(localStorage.getItem('taskzen_user'));
    } catch {
      return null;
    }
  }

  function saveAuth(token, user) {
    localStorage.setItem('taskzen_token', token);
    localStorage.setItem('taskzen_user', JSON.stringify(user));
  }

  function clearAuth() {
    localStorage.removeItem('taskzen_token');
    localStorage.removeItem('taskzen_user');
  }

  function authHeaders() {
    return {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + getToken(),
    };
  }

  async function apiRequest(endpoint, options = {}) {
    try {
      const res = await fetch(API_BASE + endpoint, options);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Request failed');
      }

      return data;
    } catch (error) {
      if (error.message === 'Failed to fetch') {
        throw new Error('Cannot connect to server. Make sure the backend is running on ' + API_BASE);
      }
      throw error;
    }
  }

  function showPage(page) {
    [loginPage, registerPage, dashboardPage].forEach((p) => {
      p.classList.remove('page--active');
    });
    page.classList.add('page--active');
  }

  function showAlert(alertEl, textEl, message) {
    textEl.textContent = message;
    alertEl.classList.add('alert--visible');
    setTimeout(() => alertEl.classList.remove('alert--visible'), 5000);
  }

  function showDashError(message) {
    showAlert(dashAlert, dashAlertText, message);
  }

  function showDashSuccess(message) {
    showAlert(dashSuccess, dashSuccessText, message);
  }

  async function handleRegister(e) {
    e.preventDefault();
    registerBtn.disabled = true;
    registerBtn.innerHTML = '<div class="spinner"></div> Creating...';
    registerAlert.classList.remove('alert--visible');

    try {
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: registerName.value.trim(),
          email: registerEmail.value.trim(),
          password: registerPassword.value,
        }),
      });

      saveAuth(data.data.token, data.data.user);
      registerForm.reset();
      enterDashboard();
    } catch (error) {
      showAlert(registerAlert, registerAlertText, error.message);
    } finally {
      registerBtn.disabled = false;
      registerBtn.innerHTML = '<i class="fa-solid fa-user-plus"></i> Create Account';
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    loginBtn.disabled = true;
    loginBtn.innerHTML = '<div class="spinner"></div> Signing in...';
    loginAlert.classList.remove('alert--visible');

    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail.value.trim(),
          password: loginPassword.value,
        }),
      });

      saveAuth(data.data.token, data.data.user);
      loginForm.reset();
      enterDashboard();
    } catch (error) {
      showAlert(loginAlert, loginAlertText, error.message);
    } finally {
      loginBtn.disabled = false;
      loginBtn.innerHTML = '<i class="fa-solid fa-arrow-right-to-bracket"></i> Sign In';
    }
  }

  function handleLogout() {
    clearAuth();
    tasks = [];
    showPage(loginPage);
  }

  function enterDashboard() {
    const user = getUser();
    if (!user) {
      showPage(loginPage);
      return;
    }

    navUserName.textContent = user.name;
    dashGreeting.textContent = user.name + "'s Tasks";
    showPage(dashboardPage);
    fetchTasks();
  }

  async function fetchTasks() {
    try {
      const data = await apiRequest('/tasks', {
        headers: authHeaders(),
      });
      tasks = data.data;
      renderTasks();
    } catch (error) {
      if (error.message.includes('token') || error.message.includes('Access denied')) {
        clearAuth();
        showPage(loginPage);
        return;
      }
      showDashError(error.message);
    }
  }

  async function handleAddTask() {
    const title = newTaskInput.value.trim();
    if (!title) {
      newTaskInput.focus();
      return;
    }

    addTaskBtn.disabled = true;

    try {
      await apiRequest('/tasks', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          title: title,
          priority: currentPriority,
        }),
      });

      newTaskInput.value = '';
      showDashSuccess('Task added successfully.');
      await fetchTasks();
    } catch (error) {
      showDashError(error.message);
    } finally {
      addTaskBtn.disabled = false;
      newTaskInput.focus();
    }
  }

  async function handleToggleTask(id) {
    const task = tasks.find((t) => t._id === id);
    if (!task) return;

    try {
      await apiRequest('/tasks/' + id, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ completed: !task.completed }),
      });
      await fetchTasks();
    } catch (error) {
      showDashError(error.message);
    }
  }

  async function handleDeleteTask(id) {

    const el = document.querySelector('[data-task-id="' + id + '"]');
    if (el) {
      el.style.animation = 'slideOut 0.25s var(--ease) forwards';
      el.style.setProperty('--ease', 'cubic-bezier(0.25, 1, 0.5, 1)');
    }

    try {
      await apiRequest('/tasks/' + id, {
        method: 'DELETE',
        headers: authHeaders(),
      });

      showDashSuccess('Task deleted.');
      await fetchTasks();
    } catch (error) {
      showDashError(error.message);
    }
  }

  function openEditModal(id) {
    const task = tasks.find((t) => t._id === id);
    if (!task) return;

    editingTaskId = id;
    editTitle.value = task.title;
    editDesc.value = task.description || '';
    editPriority = task.priority;

    const editPriorityBtns = $$('#editPriorityGroup .priority-btn');
    editPriorityBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.priority === editPriority);
    });

    editModal.classList.add('modal-overlay--visible');
    editTitle.focus();
  }

  function closeEditModal() {
    editModal.classList.remove('modal-overlay--visible');
    editingTaskId = null;
    editForm.reset();
  }

  async function handleEditTask(e) {
    e.preventDefault();
    if (!editingTaskId) return;

    try {
      await apiRequest('/tasks/' + editingTaskId, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          title: editTitle.value.trim(),
          description: editDesc.value.trim(),
          priority: editPriority,
        }),
      });

      showDashSuccess('Task updated.');
      closeEditModal();
      await fetchTasks();
    } catch (error) {
      showDashError(error.message);
    }
  }

  function getFilteredTasks() {
    switch (currentFilter) {
      case 'active':
        return tasks.filter((t) => !t.completed);
      case 'done':
        return tasks.filter((t) => t.completed);
      default:
        return tasks;
    }
  }

  function renderTasks() {
    const filtered = getFilteredTasks();
    taskList.innerHTML = '';

    if (filtered.length === 0) {
      let icon, title, text;
      if (currentFilter === 'active') {
        icon = 'fa-solid fa-circle-check';
        title = 'All caught up!';
        text = 'No active tasks remaining.';
      } else if (currentFilter === 'done') {
        icon = 'fa-solid fa-clipboard-list';
        title = 'Nothing completed yet';
        text = 'Complete tasks to see them here.';
      } else {
        icon = 'fa-solid fa-inbox';
        title = 'No tasks yet';
        text = 'Add your first task above to get started.';
      }
      taskList.innerHTML =
        '<div class="empty-state">' +
        '<div class="empty-state__icon"><i class="' + icon + '"></i></div>' +
        '<div class="empty-state__title">' + title + '</div>' +
        '<div class="empty-state__text">' + text + '</div>' +
        '</div>';
    } else {
      filtered.forEach((task, idx) => {
        const el = createTaskElement(task);
        el.style.animationDelay = idx * 0.03 + 's';
        taskList.appendChild(el);
      });
    }

    updateStats();
  }

  function createTaskElement(task) {
    const item = document.createElement('div');
    item.className = 'task-item' + (task.completed ? ' task-item--done' : '');
    item.dataset.taskId = task._id;

    const dot = document.createElement('div');
    dot.className = 'task-item__dot task-item__dot--' + task.priority;

    const check = document.createElement('div');
    check.className = 'task-item__check';
    check.setAttribute('role', 'checkbox');
    check.setAttribute('aria-checked', task.completed ? 'true' : 'false');
    check.setAttribute('tabindex', '0');
    if (task.completed) {
      check.innerHTML = '<i class="fa-solid fa-check"></i>';
    }
    check.addEventListener('click', () => handleToggleTask(task._id));
    check.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleToggleTask(task._id);
      }
    });

    const content = document.createElement('div');
    content.className = 'task-item__content';

    const titleSpan = document.createElement('div');
    titleSpan.className = 'task-item__title';
    titleSpan.textContent = task.title;

    content.appendChild(titleSpan);

    if (task.description) {
      const descSpan = document.createElement('div');
      descSpan.className = 'task-item__desc';
      descSpan.textContent = task.description;
      content.appendChild(descSpan);
    }

    const actions = document.createElement('div');
    actions.className = 'task-item__actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'task-item__action task-item__action--edit';
    editBtn.setAttribute('aria-label', 'Edit task');
    editBtn.title = 'Edit';
    editBtn.innerHTML = '<i class="fa-solid fa-pen"></i>';
    editBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openEditModal(task._id);
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'task-item__action task-item__action--delete';
    deleteBtn.setAttribute('aria-label', 'Delete task');
    deleteBtn.title = 'Delete';
    deleteBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      handleDeleteTask(task._id);
    });

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    item.appendChild(dot);
    item.appendChild(check);
    item.appendChild(content);
    item.appendChild(actions);

    return item;
  }

  function updateStats() {
    const total = tasks.length;
    const done = tasks.filter((t) => t.completed).length;
    const pending = total - done;

    statTotal.textContent = total;
    statDone.textContent = done;
    statPending.textContent = pending;
  }

  function setupPasswordToggles() {
    $$('.form-password__toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = btn.previousElementSibling;
        const icon = btn.querySelector('i');
        if (input.type === 'password') {
          input.type = 'text';
          icon.className = 'fa-regular fa-eye-slash';
        } else {
          input.type = 'password';
          icon.className = 'fa-regular fa-eye';
        }
      });
    });
  }

  function setupPriorityButtons() {

    const addPriorityBtns = $$('.add-task__options .priority-btn');
    addPriorityBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        addPriorityBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        currentPriority = btn.dataset.priority;
      });
    });

    const editPriorityBtns = $$('#editPriorityGroup .priority-btn');
    editPriorityBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        editPriorityBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        editPriority = btn.dataset.priority;
      });
    });
  }

  function setupFilters() {
    $$('.filters__tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        $$('.filters__tab').forEach((b) => b.classList.remove('filters__tab--active'));
        btn.classList.add('filters__tab--active');
        currentFilter = btn.dataset.filter;
        renderTasks();
      });
    });
  }

  function setupEventListeners() {

    $('#goToRegister').addEventListener('click', (e) => {
      e.preventDefault();
      loginAlert.classList.remove('alert--visible');
      showPage(registerPage);
    });

    $('#goToLogin').addEventListener('click', (e) => {
      e.preventDefault();
      registerAlert.classList.remove('alert--visible');
      showPage(loginPage);
    });

    loginForm.addEventListener('submit', handleLogin);
    registerForm.addEventListener('submit', handleRegister);
    logoutBtn.addEventListener('click', handleLogout);

    addTaskBtn.addEventListener('click', handleAddTask);
    newTaskInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleAddTask();
      }
    });

    editForm.addEventListener('submit', handleEditTask);
    modalClose.addEventListener('click', closeEditModal);
    modalCancel.addEventListener('click', closeEditModal);
    editModal.addEventListener('click', (e) => {
      if (e.target === editModal) closeEditModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && editModal.classList.contains('modal-overlay--visible')) {
        closeEditModal();
      }
    });
  }

  function init() {
    setupPasswordToggles();
    setupPriorityButtons();
    setupFilters();
    setupEventListeners();

    const token = getToken();
    const user = getUser();
    if (token && user) {
      enterDashboard();
    } else {
      showPage(loginPage);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
