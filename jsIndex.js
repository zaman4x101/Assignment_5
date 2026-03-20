const API = 'https://phi-lab-server.vercel.app/api/v1/lab';
let allIssues = [];
let activeTab = 'all';
let searchQuery = '';

document.getElementById('login-btn').addEventListener('click', tryLogin);
['login-username', 'login-password'].forEach(id => {
  document.getElementById(id).addEventListener('keydown', e => { if (e.key === 'Enter') tryLogin(); });
});

function tryLogin() {
  const u = document.getElementById('login-username').value.trim();
  const p = document.getElementById('login-password').value.trim();
  const err = document.getElementById('login-error');
  if (u === 'admin' && p === 'admin123') {
    document.getElementById('login-page').style.display = 'none';
    document.getElementById('main-page').style.display = 'block';
    loadIssues();
  } else {
    err.classList.add('show');
    setTimeout(() => err.classList.remove('show'), 3000);
  }
}

async function loadIssues() {
  showLoading();
  try {
    const res = await fetch(`${API}/issues`);
    if (!res.ok) throw new Error(`HTTP error: ${res.status}`);
    const json = await res.json();
    allIssues = json.data || [];
    updateStatusCounts();
    render();
  } catch (err) {
    console.error('Failed to load issues:', err);
    showError();
  }
}

function showError() {
  document.getElementById('cards-area').innerHTML = `
    <div class="text-center py-16 text-gray-500">
      <i class="fa-solid fa-triangle-exclamation text-4xl text-red-300 block mb-4"></i>
      <h3 class="text-base font-semibold text-gray-700 mb-1">Failed to load issues</h3>
      <p class="text-sm text-gray-400">Could not reach the server. Please check your connection and try again.</p>
    </div>`;
  document.getElementById('issues-count-title').textContent = 'Failed to load';
}

function updateStatusCounts() {
  const openCount   = allIssues.filter(i => i.status === 'open').length;
  const closedCount = allIssues.filter(i => i.status === 'closed').length;
  document.getElementById('open-label').textContent   = `Open (${openCount})`;
  document.getElementById('closed-label').textContent = `Closed (${closedCount})`;
}

function getVisible() {
  let list = allIssues;
  if (activeTab === 'open')   list = list.filter(i => i.status === 'open');
  if (activeTab === 'closed') list = list.filter(i => i.status === 'closed');
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    list = list.filter(i =>
      i.title.toLowerCase().includes(q) ||
      i.description.toLowerCase().includes(q) ||
      (i.author || '').toLowerCase().includes(q) ||
      (i.labels || []).some(l => l.toLowerCase().includes(q))
    );
  }
  return list;
}

function render() {
  const visible = getVisible();
  updateHeader(visible);
  renderCards(visible);
}

function updateHeader(list) {
  let title = '';
  if (searchQuery)             title = `${list.length} result(s) for "${searchQuery}"`;
  else if (activeTab === 'all')    title = `${list.length} Issues`;
  else if (activeTab === 'open')   title = `${list.length} Open Issues`;
  else                             title = `${list.length} Closed Issues`;
  document.getElementById('issues-count-title').textContent = title;
}

function renderCards(list) {
  const area = document.getElementById('cards-area');
  if (!list.length) {
    area.innerHTML = `
      <div class="text-center py-16 text-gray-500">
        <i class="fa-regular fa-folder-open text-5xl text-gray-300 block mb-4"></i>
        <h3 class="text-base font-semibold text-gray-700 mb-1">No issues found</h3>
        <p class="text-sm text-gray-400">Try a different tab or search term.</p>
      </div>`;
    return;
  }
  const grid = document.createElement('div');
  grid.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4';
  list.forEach(issue => grid.appendChild(buildCard(issue)));
  area.innerHTML = '';
  area.appendChild(grid);
}

function showLoading() {
  document.getElementById('cards-area').innerHTML = `
    <div class="flex flex-col justify-center items-center py-16 gap-3">
      <div class="spinner w-9 h-9 border-[3px] border-gray-200 border-t-indigo-600 rounded-full"></div>
      <span class="text-sm text-gray-500">Loading issues...</span>
    </div>`;
  document.getElementById('issues-count-title').textContent = 'Loading...';
}

function esc(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function formatDate(d) {
  if (!d) return '';
  const dt = new Date(d);
  return `${dt.getMonth()+1}/${dt.getDate()}/${dt.getFullYear()}`;
}

function getLabelClass(label) {
  const l = (label || '').toLowerCase();
  if (l.includes('bug'))           return 'label-bug';
  if (l.includes('enhancement'))   return 'label-enhancement';
  if (l.includes('documentation')) return 'label-documentation';
  if (l.includes('good first'))    return 'label-good-first-issue';
  if (l.includes('help wanted'))   return 'label-help-wanted';
  return 'label-default';
}

function getLabelIcon(label) {
  const l = (label || '').toLowerCase();
  if (l.includes('bug'))           return '<i class="fa-solid fa-bug text-[9px]"></i>';
  if (l.includes('enhancement'))   return '<i class="fa-solid fa-star text-[9px]"></i>';
  if (l.includes('documentation')) return '<i class="fa-solid fa-book text-[9px]"></i>';
  if (l.includes('good first'))    return '<i class="fa-solid fa-seedling text-[9px]"></i>';
  if (l.includes('help wanted'))   return '<i class="fa-solid fa-circle-question text-[9px]"></i>';
  return '';
}

function getPriorityClass(p) {
  const lp = (p || '').toLowerCase();
  if (lp === 'high')   return 'p-high';
  if (lp === 'medium') return 'p-medium';
  return 'p-low';
}

function buildCard(issue) {
  const isOpen = issue.status === 'open';
  const card = document.createElement('div');
  card.className = 'issue-card bg-white border border-gray-200 rounded-xl overflow-hidden cursor-pointer flex flex-col';

  const labelsHtml = (issue.labels || []).map(l =>
    `<span class="label-pill ${getLabelClass(l)} text-[11px] font-medium px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 border whitespace-nowrap">${getLabelIcon(l)} ${esc(l.toUpperCase())}</span>`
  ).join('');

  card.innerHTML = `
    <div class="card-top-bar ${isOpen ? 'bar-green' : 'bar-purple'} h-[5px] w-full flex-shrink-0"></div>
    <div class="p-3.5 pb-2.5 flex-1 flex flex-col gap-2">
      <div class="flex items-center justify-between gap-1.5 min-h-[24px]">
        <span class="card-status-icon ${isOpen ? 'icon-open' : 'icon-closed'} text-base flex-shrink-0">
          ${isOpen
            ? '<i class="fa-regular fa-circle-dot"></i>'
            : '<i class="fa-solid fa-circle-check"></i>'}
        </span>
        ${issue.priority
          ? `<span class="priority-badge ${getPriorityClass(issue.priority)} text-[11px] font-bold px-2.5 py-0.5 rounded-full tracking-wide">${esc(issue.priority.toUpperCase())}</span>`
          : ''}
      </div>
      <div class="card-title line-clamp-2 text-sm font-bold text-gray-900 leading-snug">${esc(issue.title)}</div>
      <div class="card-desc line-clamp-2 text-xs text-gray-500 leading-relaxed flex-1">${esc(issue.description)}</div>
      ${labelsHtml ? `<div class="flex flex-wrap gap-1">${labelsHtml}</div>` : ''}
    </div>
    <div class="px-3.5 py-2.5 border-t border-gray-100 text-[11px] text-gray-400 flex flex-col gap-0.5">
      <div class="font-medium text-gray-500">#${issue.id} by ${esc(issue.author)}</div>
      <div>${formatDate(issue.createdAt)}</div>
    </div>`;

  card.addEventListener('click', () => openModal(issue));
  return card;
}

document.querySelectorAll('.tab-pill').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-pill').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeTab = btn.dataset.tab;
    searchQuery = '';
    document.getElementById('search-input').value = '';
    render();
  });
});

document.getElementById('search-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') { searchQuery = e.target.value.trim(); render(); }
});

document.getElementById('search-input').addEventListener('input', e => {
  if (!e.target.value.trim()) { searchQuery = ''; render(); }
});

document.getElementById('search-trigger-btn').addEventListener('click', () => {
  searchQuery = document.getElementById('search-input').value.trim();
  render();
});

function openModal(issue) {
  const isOpen = issue.status === 'open';
  const labelsHtml = (issue.labels || []).map(l =>
    `<span class="label-pill ${getLabelClass(l)} text-xs font-medium px-2.5 py-1 rounded-full inline-flex items-center gap-1 border whitespace-nowrap">${getLabelIcon(l)} ${esc(l.toUpperCase())}</span>`
  ).join('');
  const priorityMap = { high: 'mp-high', medium: 'mp-medium', low: 'mp-low' };
  const pClass = priorityMap[(issue.priority || '').toLowerCase()] || 'mp-low';

  document.getElementById('modal-inner').innerHTML = `
    <h2 class="text-2xl font-extrabold text-gray-900 mb-3 leading-snug">${esc(issue.title)}</h2>
    <div class="flex items-center flex-wrap gap-2 mb-3 text-sm text-gray-500">
      <span class="modal-status-badge ${isOpen ? 'ms-open' : 'ms-closed'} text-xs font-bold px-3 py-1 rounded-full">${isOpen ? 'Opened' : 'Closed'}</span>
      <span>•</span>
      <span>Opened by <strong class="text-gray-700">${esc(issue.author)}</strong></span>
      <span>•</span>
      <span>${formatDate(issue.createdAt)}</span>
    </div>
    ${labelsHtml ? `<div class="flex flex-wrap gap-1.5 mb-4">${labelsHtml}</div>` : ''}
    <p class="text-sm text-gray-700 leading-relaxed mb-5">${esc(issue.description)}</p>
    <div class="bg-gray-50 rounded-xl px-5 py-4 grid grid-cols-2 gap-4 mb-6">
      <div>
        <div class="text-xs text-gray-400 font-medium mb-1">Assignee:</div>
        <div class="text-sm font-bold text-gray-900">${esc(issue.assignee || 'Unassigned')}</div>
      </div>
      <div>
        <div class="text-xs text-gray-400 font-medium mb-1">Priority:</div>
        <div>
          <span class="modal-priority-badge ${pClass} text-xs font-bold px-4 py-1 rounded-full inline-block">${esc((issue.priority || 'N/A').toUpperCase())}</span>
        </div>
      </div>
    </div>
    <div class="overflow-hidden">
      <button id="modal-close-btn" class="float-right bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm px-7 py-2.5 rounded-lg border-0 cursor-pointer transition-colors">Close</button>
    </div>`;

  document.getElementById('modal-backdrop').classList.add('open');
  document.body.style.overflow = 'hidden';
  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.remove('open');
  document.body.style.overflow = '';
}

document.getElementById('modal-backdrop').addEventListener('click', e => {
  if (e.target === document.getElementById('modal-backdrop')) closeModal();
});

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });