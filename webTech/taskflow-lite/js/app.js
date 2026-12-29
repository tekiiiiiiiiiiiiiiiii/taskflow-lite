'use strict';

const ALLOWED_CATEGORIES = ['Frontend', 'Backend', 'UI/UX'];
const ALLOWED_PRIORITIES = ['Nizak', 'Srednji', 'Visok'];

let tasks = [];
let searchTimeout = null;

const statTotal = document.getElementById('stat-total');
const statActive = document.getElementById('stat-active');
const statDone = document.getElementById('stat-done');

const searchInput = document.getElementById('search');
const filterCategory = document.getElementById('filter-category');
const filterStatus = document.getElementById('filter-status');

const loadError = document.getElementById('load-error');
const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');
const resetFiltersBtn = document.getElementById('reset-filters');

const taskForm = document.getElementById('task-form');
const titleInput = document.getElementById('title');
const descriptionInput = document.getElementById('description');
const categoryInput = document.getElementById('category');
const priorityInput = document.getElementById('priority');
const submitBtn = taskForm.querySelector('button[type="submit"]');
const formStatus = document.getElementById('form-status');

function getPrioritySlug(priority) {
  return String(priority || '').toLocaleLowerCase('sr');
}

function updateStats() {
  const total = tasks.length;
  const active = tasks.filter((t) => t.status === 'U toku').length;
  const done = tasks.filter((t) => t.status === 'Završeno').length;

  statTotal.textContent = String(total);
  statActive.textContent = String(active);
  statDone.textContent = String(done);
}

function createTaskCard(task) {
  const article = document.createElement('article');
  const prioritySlug = getPrioritySlug(task.priority);
  article.className = `task-card priority-${prioritySlug}`;

  const titleEl = document.createElement('h3');
  titleEl.className = 'task-title';
  titleEl.textContent = task.title;

  const descEl = document.createElement('p');
  descEl.className = 'task-desc';
  descEl.textContent = task.description;

  const metaEl = document.createElement('div');
  metaEl.className = 'task-meta';

  const catEl = document.createElement('span');
  catEl.className = 'badge';
  catEl.textContent = task.category;

  const prioEl = document.createElement('span');
  prioEl.className = `badge badge-priority-${prioritySlug}`;
  prioEl.textContent = task.priority;

  const statusEl = document.createElement('span');
  statusEl.className = task.status === 'Završeno' ? 'badge badge-status-done' : 'badge';
  statusEl.textContent = task.status;

  metaEl.appendChild(catEl);
  metaEl.appendChild(prioEl);
  metaEl.appendChild(statusEl);

  article.appendChild(titleEl);
  article.appendChild(descEl);
  article.appendChild(metaEl);

  return article;
}

function getFilteredTasks() {
  const query = searchInput.value.trim().toLocaleLowerCase('sr');
  const category = filterCategory.value;
  const status = filterStatus.value;

  return tasks.filter((task) => {
    const matchesSearch =
      query === '' ||
      task.title.toLocaleLowerCase('sr').includes(query) ||
      task.description.toLocaleLowerCase('sr').includes(query);
    const matchesCategory = category === '' || task.category === category;
    const matchesStatus = status === '' || task.status === status;

    return matchesSearch && matchesCategory && matchesStatus;
  });
}

function renderTasks() {
  const filtered = getFilteredTasks();
  taskList.replaceChildren();

  if (filtered.length === 0) {
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;
  const fragment = document.createDocumentFragment();
  for (const task of filtered) {
    fragment.appendChild(createTaskCard(task));
  }
  taskList.appendChild(fragment);
}

async function loadTasks() {
  loadError.hidden = true;
  try {
    const response = await fetch('data/tasks.json');
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error('Neispravan format podataka.');
    }
    tasks = data;
    updateStats();
    renderTasks();
  } catch (err) {
    tasks = [];
    updateStats();
    taskList.replaceChildren();
    emptyState.hidden = true;
    loadError.textContent = 'Zadaci nisu mogli da se učitaju. Pokušajte ponovo kasnije.';
    loadError.hidden = false;
  }
}

function clearFormErrors() {
  const errorEls = taskForm.querySelectorAll('[data-error-for]');
  for (const el of errorEls) {
    el.textContent = '';
  }
}

function setFieldError(fieldName, message) {
  const el = taskForm.querySelector(`[data-error-for="${fieldName}"]`);
  if (el) {
    el.textContent = message;
  }
}

function validateForm() {
  clearFormErrors();
  let isValid = true;

  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();
  const category = categoryInput.value.trim();
  const priority = priorityInput.value.trim();

  if (title.length < 4 || title.length > 150) {
    setFieldError('title', 'Naslov mora imati između 4 i 150 karaktera.');
    isValid = false;
  }

  if (description.length < 10 || description.length > 500) {
    setFieldError('description', 'Opis mora imati između 10 i 500 karaktera.');
    isValid = false;
  }

  if (!ALLOWED_CATEGORIES.includes(category)) {
    setFieldError('category', 'Izaberite validnu kategoriju.');
    isValid = false;
  }

  if (!ALLOWED_PRIORITIES.includes(priority)) {
    setFieldError('priority', 'Izaberite validan prioritet.');
    isValid = false;
  }

  return {
    isValid,
    payload: { title, description, category, priority },
  };
}

function setFormStatus(message, type) {
  formStatus.textContent = message;
  formStatus.className = type ? `status-${type}` : '';
}

searchInput.addEventListener('input', () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    renderTasks();
  }, 300);
});

filterCategory.addEventListener('change', renderTasks);
filterStatus.addEventListener('change', renderTasks);

resetFiltersBtn.addEventListener('click', () => {
  searchInput.value = '';
  filterCategory.value = '';
  filterStatus.value = '';
  renderTasks();
});

taskForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  setFormStatus('', '');

  const { isValid, payload } = validateForm();
  if (!isValid) {
    return;
  }

  submitBtn.disabled = true;
  try {
    const response = await fetch('api/add_task.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => null);

    if (response.status === 201 && data && typeof data === 'object') {
      tasks.unshift(data);
      updateStats();
      renderTasks();
      taskForm.reset();
      clearFormErrors();
      setFormStatus('Zadatak je uspešno dodat.', 'success');
    } else {
      const msg = (data && data.error) ? data.error : 'Došlo je do greške pri čuvanju zadatka.';
      setFormStatus(msg, 'error');
    }
  } catch (err) {
    setFormStatus('Mrežna greška: zadatak nije mogao da bude poslat serveru.', 'error');
  } finally {
    submitBtn.disabled = false;
  }
});

loadTasks();
