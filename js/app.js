const SECTIONS = ['preparation', 'work', 'results', 'solution'];

const SECTION_META = {
  preparation: {
    title: 'Preparation',
    desc: 'Plan and prepare before starting work.',
    empty: 'No preparation tasks yet. Add your first plan!',
    icon: '📋',
  },
  work: {
    title: 'Work',
    desc: 'Active tasks you are currently working on.',
    empty: 'No work tasks yet. Time to get started!',
    icon: '⚡',
  },
  results: {
    title: 'Results',
    desc: 'Track outcomes and deliverables from your work.',
    empty: 'No results recorded yet.',
    icon: '📊',
  },
  solution: {
    title: 'Solution',
    desc: 'Document final solutions and conclusions.',
    empty: 'No solutions yet. Complete your workflow!',
    icon: '✅',
  },
  colors: {
    title: 'Colors',
    desc: 'Customize the look and feel of your workspace.',
  },
};

const THEMES = {
  violet: { accent: '#6c5ce7', preparation: '#6c5ce7', work: '#00cec9', results: '#fdcb6e', solution: '#e17055' },
  ocean: { accent: '#0984e3', preparation: '#0984e3', work: '#00b894', results: '#fdcb6e', solution: '#e84393' },
  sunset: { accent: '#e17055', preparation: '#e17055', work: '#fdcb6e', results: '#e84393', solution: '#6c5ce7' },
  forest: { accent: '#00b894', preparation: '#00b894', work: '#55efc4', results: '#fdcb6e', solution: '#e17055' },
  midnight: { accent: '#a29bfe', preparation: '#a29bfe', work: '#74b9ff', results: '#ffeaa7', solution: '#fab1a0' },
};

const STORAGE_KEY = 'taskflow-data';

let state = loadState();

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (_) { /* ignore */ }
  return {
    tasks: Object.fromEntries(SECTIONS.map((s) => [s, []])),
    colors: { ...THEMES.violet },
    theme: 'violet',
    activeSection: 'preparation',
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function applyColors(colors) {
  const root = document.documentElement;
  root.style.setProperty('--accent', colors.accent);
  root.style.setProperty('--accent-hover', adjustBrightness(colors.accent, 20));
  root.style.setProperty('--accent-glow', hexToRgba(colors.accent, 0.25));
  root.style.setProperty('--color-preparation', colors.preparation);
  root.style.setProperty('--color-work', colors.work);
  root.style.setProperty('--color-results', colors.results);
  root.style.setProperty('--color-solution', colors.solution);
}

function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function adjustBrightness(hex, amount) {
  let r = parseInt(hex.slice(1, 3), 16);
  let g = parseInt(hex.slice(3, 5), 16);
  let b = parseInt(hex.slice(5, 7), 16);
  r = Math.min(255, r + amount);
  g = Math.min(255, g + amount);
  b = Math.min(255, b + amount);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function renderTasks(section) {
  const list = document.getElementById(`list-${section}`);
  const tasks = state.tasks[section];

  if (tasks.length === 0) {
    const meta = SECTION_META[section];
    list.innerHTML = `
      <li class="empty-state">
        <div class="empty-state-icon">${meta.icon}</div>
        <p>${meta.empty}</p>
      </li>`;
    return;
  }

  list.innerHTML = tasks
    .map(
      (task) => `
    <li class="task-item${task.done ? ' completed' : ''}" data-id="${task.id}">
      <button class="task-check" aria-label="Toggle complete" data-toggle="${section}" data-id="${task.id}">
        ${task.done ? '✓' : ''}
      </button>
      <span class="task-text">${escapeHtml(task.text)}</span>
      <button class="task-delete" aria-label="Delete task" data-delete="${section}" data-id="${task.id}">×</button>
    </li>`
    )
    .join('');
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function updateCounts() {
  SECTIONS.forEach((section) => {
    const count = state.tasks[section].filter((t) => !t.done).length;
    const el = document.getElementById(`count-${section}`);
    if (el) el.textContent = count;
  });

  const total = SECTIONS.reduce((sum, s) => sum + state.tasks[s].length, 0);
  const done = SECTIONS.reduce((sum, s) => sum + state.tasks[s].filter((t) => t.done).length, 0);
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  document.getElementById('progress-text').textContent = `${pct}%`;
  document.getElementById('ring-fill').style.strokeDashoffset = 100 - pct;
}

function addTask(section, text) {
  const trimmed = text.trim();
  if (!trimmed) return;
  state.tasks[section].push({ id: generateId(), text: trimmed, done: false });
  saveState();
  renderTasks(section);
  updateCounts();
}

function toggleTask(section, id) {
  const task = state.tasks[section].find((t) => t.id === id);
  if (task) {
    task.done = !task.done;
    saveState();
    renderTasks(section);
    updateCounts();
  }
}

function deleteTask(section, id) {
  state.tasks[section] = state.tasks[section].filter((t) => t.id !== id);
  saveState();
  renderTasks(section);
  updateCounts();
}

function clearCompleted() {
  const section = state.activeSection;
  if (!SECTIONS.includes(section)) return;
  state.tasks[section] = state.tasks[section].filter((t) => !t.done);
  saveState();
  renderTasks(section);
  updateCounts();
}

function switchSection(section) {
  state.activeSection = section;
  saveState();

  document.querySelectorAll('.nav-item').forEach((btn) => {
    const isActive = btn.dataset.section === section;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', isActive);
  });

  document.querySelectorAll('.panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `panel-${section}`);
  });

  const meta = SECTION_META[section];
  document.getElementById('section-title').textContent = meta.title;
  document.getElementById('section-desc').textContent = meta.desc;

  const actions = document.getElementById('header-actions');
  actions.style.display = section === 'colors' ? 'none' : 'block';
}

function renderThemePresets() {
  const container = document.getElementById('theme-presets');
  container.innerHTML = Object.entries(THEMES)
    .map(
      ([name, colors]) => `
    <button class="theme-preset${state.theme === name ? ' active' : ''}" data-theme="${name}">
      <div class="theme-swatch">
        <span style="background:${colors.preparation}"></span>
        <span style="background:${colors.work}"></span>
        <span style="background:${colors.results}"></span>
        <span style="background:${colors.solution}"></span>
      </div>
      <span class="theme-name">${name.charAt(0).toUpperCase() + name.slice(1)}</span>
    </button>`
    )
    .join('');
}

function renderSectionColors() {
  const container = document.getElementById('section-colors');
  const labels = { preparation: 'Preparation', work: 'Work', results: 'Results', solution: 'Solution' };
  container.innerHTML = SECTIONS.map(
    (section) => `
    <div class="section-color-row">
      <span class="section-color-label">${labels[section]}</span>
      <input type="color" class="section-color-input" data-section-color="${section}"
             value="${state.colors[section]}" aria-label="${labels[section]} color" />
    </div>`
  ).join('');
}

function updatePreview() {
  document.querySelectorAll('.preview-chip').forEach((chip) => {
    const section = chip.dataset.preview;
    chip.style.background = state.colors[section];
  });
}

function applyTheme(name) {
  state.theme = name;
  state.colors = { ...THEMES[name] };
  applyColors(state.colors);
  saveState();
  renderThemePresets();
  renderSectionColors();
  updatePreview();
  document.getElementById('accent-picker').value = state.colors.accent;
  document.getElementById('accent-hex').value = state.colors.accent;
}

function init() {
  applyColors(state.colors);

  SECTIONS.forEach(renderTasks);
  updateCounts();
  switchSection(state.activeSection);

  renderThemePresets();
  renderSectionColors();
  updatePreview();

  document.getElementById('accent-picker').value = state.colors.accent;
  document.getElementById('accent-hex').value = state.colors.accent;

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchSection(btn.dataset.section));
  });

  document.querySelectorAll('[data-add]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const section = btn.dataset.add;
      const input = document.getElementById(`input-${section}`);
      addTask(section, input.value);
      input.value = '';
      input.focus();
    });
  });

  SECTIONS.forEach((section) => {
    const input = document.getElementById(`input-${section}`);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        addTask(section, input.value);
        input.value = '';
      }
    });
  });

  document.addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-toggle]');
    if (toggle) {
      toggleTask(toggle.dataset.toggle, toggle.dataset.id);
      return;
    }
    const del = e.target.closest('[data-delete]');
    if (del) {
      deleteTask(del.dataset.delete, del.dataset.id);
      return;
    }
    const theme = e.target.closest('[data-theme]');
    if (theme) {
      applyTheme(theme.dataset.theme);
    }
  });

  document.getElementById('clear-completed').addEventListener('click', clearCompleted);

  document.getElementById('accent-picker').addEventListener('input', (e) => {
    document.getElementById('accent-hex').value = e.target.value;
  });

  document.getElementById('accent-hex').addEventListener('input', (e) => {
    const val = e.target.value;
    if (/^#[0-9a-fA-F]{6}$/.test(val)) {
      document.getElementById('accent-picker').value = val;
    }
  });

  document.getElementById('apply-accent').addEventListener('click', () => {
    const hex = document.getElementById('accent-hex').value;
    if (/^#[0-9a-fA-F]{6}$/.test(hex)) {
      state.colors.accent = hex;
      state.theme = 'custom';
      applyColors(state.colors);
      saveState();
      renderThemePresets();
      document.querySelectorAll('.theme-preset').forEach((p) => p.classList.remove('active'));
    }
  });

  document.getElementById('section-colors').addEventListener('input', (e) => {
    const input = e.target.closest('[data-section-color]');
    if (!input) return;
    const section = input.dataset.sectionColor;
    state.colors[section] = input.value;
    state.theme = 'custom';
    applyColors(state.colors);
    saveState();
    updatePreview();
    renderThemePresets();
    document.querySelectorAll('.theme-preset').forEach((p) => p.classList.remove('active'));
  });
}

document.addEventListener('DOMContentLoaded', init);
