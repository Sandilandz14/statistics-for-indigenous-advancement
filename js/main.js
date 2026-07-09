const DATA_URL = './data/dashboard-data.json';

const formatNumber = new Intl.NumberFormat('en-ZA');
const formatCurrency = new Intl.NumberFormat('en-ZA', {
  style: 'currency',
  currency: 'ZAR',
  maximumFractionDigits: 0
});

const state = {
  data: null,
  filters: {
    crimeProvince: 'all',
    crimeEvidence: 'all'
  }
};

const qs = (selector) => document.querySelector(selector);
const qsa = (selector) => Array.from(document.querySelectorAll(selector));

function safeText(value) {
  return String(value ?? '').replace(/[&<>'"]/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[char]));
}

function getEvidenceClass(rating) {
  const normalized = rating.toLowerCase();
  if (normalized.includes('confirmed')) return 'confirmed';
  if (normalized.includes('official')) return 'official';
  if (normalized.includes('media')) return 'media';
  return 'investigation';
}

async function loadDashboardData() {
  const response = await fetch(DATA_URL);
  if (!response.ok) {
    throw new Error(`Unable to load dashboard data: ${response.status}`);
  }
  return response.json();
}

function setupNavigation() {
  const toggle = qs('#navToggle');
  const links = qs('#navLinks');

  toggle.addEventListener('click', () => {
    const isOpen = links.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  qsa('#navLinks a').forEach((link) => {
    link.addEventListener('click', () => {
      links.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

function renderRelease(release) {
  qs('#dataStatus').textContent = `Last updated: ${release.lastUpdated}`;
  qs('#releaseQuarter').textContent = release.quarter;
  qs('#releaseSummary').textContent = `${release.summary} Next scheduled update: ${release.nextUpdate}.`;
}

function renderOverview(data) {
  qs('#totalIncidents').textContent = formatNumber.format(data.crimeCases.length + data.foodSafetyCases.length);
  qs('#foodCaseCount').textContent = formatNumber.format(data.foodSafetyCases.length);
  qs('#povertyCount').textContent = formatNumber.format(data.inequality.povertyLines.length);
}

function uniqueValues(items, key) {
  return [...new Set(items.map((item) => item[key]).filter(Boolean))].sort();
}

function populateSelect(selectEl, values) {
  values.forEach((value) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = value;
    selectEl.appendChild(option);
  });
}

function setupFilters(data) {
  const provinceSelect = qs('#crimeProvinceFilter');
  const evidenceSelect = qs('#crimeEvidenceFilter');

  populateSelect(provinceSelect, uniqueValues(data.crimeCases, 'province'));
  populateSelect(evidenceSelect, uniqueValues(data.crimeCases, 'evidenceRating'));

  provinceSelect.addEventListener('change', (event) => {
    state.filters.crimeProvince = event.target.value;
    renderCrimeTable();
  });

  evidenceSelect.addEventListener('change', (event) => {
    state.filters.crimeEvidence = event.target.value;
    renderCrimeTable();
  });
}

function getFilteredCrimeCases() {
  const { crimeProvince, crimeEvidence } = state.filters;
  return state.data.crimeCases.filter((item) => {
    const provinceMatch = crimeProvince === 'all' || item.province === crimeProvince;
    const evidenceMatch = crimeEvidence === 'all' || item.evidenceRating === crimeEvidence;
    return provinceMatch && evidenceMatch;
  });
}

function renderCrimeTable() {
  const tableBody = qs('#crimeTableBody');
  const rows = getFilteredCrimeCases();

  if (!rows.length) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="5">No cases match the selected filters.</td>
      </tr>
    `;
    return;
  }

  tableBody.innerHTML = rows.map((item) => `
    <tr>
      <td>
        <strong>${safeText(item.title)}</strong><br />
        <small>${safeText(item.id)} • ${safeText(item.legalStage)}</small>
      </td>
      <td>${safeText(item.province)}</td>
      <td>${safeText(item.status)}</td>
      <td>
        ${safeText(item.nationality)}<br />
        <small>${safeText(item.nationalityEvidence)}</small>
      </td>
      <td>
        <span class="badge badge-${getEvidenceClass(item.evidenceRating)}">${safeText(item.evidenceRating)}</span><br />
        <small>${safeText(item.sourceType)}</small>
      </td>
    </tr>
  `).join('');
}

function renderFoodSafetyCards(cases) {
  qs('#foodSafetyCards').innerHTML = cases.map((item) => `
    <article class="food-card">
      <span class="badge badge-${getEvidenceClass(item.evidenceRating)}">${safeText(item.evidenceRating)}</span>
      <h3>${safeText(item.title)}</h3>
      <div class="meta">
        <span class="badge">${safeText(item.province)}</span>
        <span class="badge">${formatNumber.format(item.childrenAffected)} children affected</span>
        <span class="badge">${safeText(item.status)}</span>
      </div>
      <p><strong>Suspected source:</strong> ${safeText(item.suspectedSource)}</p>
      <p><strong>Chemical concern:</strong> ${safeText(item.chemicalConcern)}</p>
      <p>${safeText(item.response)}</p>
    </article>
  `).join('');
}

function renderPovertyCards(lines) {
  qs('#povertyCards').innerHTML = lines.map((item) => `
    <article class="poverty-card">
      <span class="badge">${safeText(item.period)}</span>
      <h3>${safeText(item.name)}</h3>
      <strong class="poverty-amount">${formatCurrency.format(item.amount)}</strong>
      <p>${safeText(item.description)}</p>
    </article>
  `).join('');
}

function renderBarChart(containerId, data, config) {
  const container = qs(containerId);
  const width = 820;
  const barHeight = 34;
  const gap = 16;
  const labelWidth = 170;
  const valueWidth = 80;
  const chartWidth = width - labelWidth - valueWidth - 40;
  const height = data.length * (barHeight + gap) + 50;
  const max = Math.max(...data.map((item) => item[config.valueKey]), 1);

  const rows = data.map((item, index) => {
    const y = 34 + index * (barHeight + gap);
    const value = item[config.valueKey];
    const barWidth = Math.max(4, (value / max) * chartWidth);
    const label = item[config.labelKey];
    const displayValue = config.suffix ? `${value}${config.suffix}` : formatNumber.format(value);

    return `
      <text x="0" y="${y + 22}" class="chart-label">${safeText(label)}</text>
      <rect x="${labelWidth}" y="${y}" width="${barWidth}" height="${barHeight}" rx="10" fill="var(--slate)" opacity="0.92"></rect>
      <text x="${labelWidth + barWidth + 10}" y="${y + 22}" class="chart-value">${safeText(displayValue)}</text>
    `;
  }).join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${safeText(config.title)}">
      <text x="0" y="18" class="chart-value">${safeText(config.title)}</text>
      ${rows}
    </svg>
  `;
}

function renderCharts(inequality) {
  renderBarChart('#incomeChart', inequality.incomeComparison, {
    title: 'Average income index, highest group = 100',
    labelKey: 'group',
    valueKey: 'averageIncomeIndex'
  });

  renderBarChart('#transportChart', inequality.transportProfile, {
    title: 'Transport use share, sample percentage model',
    labelKey: 'category',
    valueKey: 'share',
    suffix: '%'
  });

  renderBarChart('#educationChart', inequality.educationPipeline, {
    title: 'Education pipeline, sample index from 100 learners',
    labelKey: 'stage',
    valueKey: 'people'
  });
}

function addBadgeStyles() {
  const style = document.createElement('style');
  style.textContent = `
    .badge-confirmed { background: rgba(47, 107, 79, 0.14); color: var(--success); }
    .badge-official { background: rgba(36, 61, 61, 0.12); color: var(--slate); }
    .badge-media { background: rgba(215, 163, 38, 0.18); color: var(--ochre-dark); }
    .badge-investigation { background: rgba(143, 46, 29, 0.12); color: var(--danger); }
  `;
  document.head.appendChild(style);
}

async function init() {
  setupNavigation();
  addBadgeStyles();

  try {
    const data = await loadDashboardData();
    state.data = data;
    renderRelease(data.release);
    renderOverview(data);
    setupFilters(data);
    renderCrimeTable();
    renderFoodSafetyCards(data.foodSafetyCases);
    renderPovertyCards(data.inequality.povertyLines);
    renderCharts(data.inequality);
  } catch (error) {
    console.error(error);
    qs('#dataStatus').textContent = 'Data failed to load';
    qs('#releaseSummary').textContent = 'Check that dashboard-data.json is available and valid.';
  }
}

init();
