(function () {
  // Guards against this script executing twice on the same page (e.g. a
  // duplicate <script> tag, a dev-server double-injection, or caching
  // quirks) — without this, a second run would crash on redeclaring the
  // top-level const/class bindings below.
  if (window.__repomind_loaded_analytics) return;
  window.__repomind_loaded_analytics = true;

/* ==========================================================================
   RepoMind AI — Analytics Interactions
   Stat tiles and the two charts come from the real GET /repos/:id/analytics
   call. Security findings, the API table, and performance issues stay as
   labeled illustrative content — the backend doesn't run a real scanner yet
   (see backend/app/api/routes/analytics.py).
   ========================================================================== */

const { apiFetch, ApiError } = window.RepoMindAPI;

const params = new URLSearchParams(window.location.search);
const repoId = params.get('repo');

Chart.defaults.color = '#8c8370';
Chart.defaults.font.family = "'Inter', sans-serif";

// -- tabs -----------------------------------------------------------------
document.querySelectorAll('.analytics-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.analytics-tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.panel).classList.add('active');
  });
});

// -- animated stat count-up -------------------------------------------
function animateCount(el) {
  const target = Number(el.dataset.count);
  const suffix = el.dataset.suffix || '';
  const duration = 1000;
  const start = performance.now();
  function tick(t) {
    const p = Math.min(1, (t - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(target * eased) + suffix;
    if (p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

if (!repoId) {
  document.getElementById('repo-crumb').textContent = 'no repository selected';
} else {
  init();
}

async function init() {
  try {
    const repo = await apiFetch(`/repos/${repoId}`);
    document.getElementById('repo-crumb').textContent = repo.name;
    document.getElementById('sidebar-repo-name').textContent = repo.name;

    const analytics = await apiFetch(`/repos/${repoId}/analytics`);
    const languages = analytics.languages || {};
    const languageEntries = Object.entries(languages).sort((a, b) => b[1] - a[1]);

    setStat('stat-files', analytics.file_count);
    setStat('stat-languages', languageEntries.length);
    setStat('stat-functions', analytics.function_count);
    setStat('stat-classes', analytics.class_count);
    setStat('stat-complexity', analytics.complexity_score);
    setStat('stat-security', analytics.security_score);

    renderShapeChart(analytics.function_count, analytics.class_count);
    renderLanguageChart(languageEntries);
  } catch (err) {
    document.querySelector('.stat-grid').insertAdjacentHTML(
      'beforebegin',
      `<p style="color:#ff7a90; font-size:13px; margin-bottom:16px;">${err instanceof ApiError ? err.detail : 'Could not reach the API.'}</p>`
    );
  }
}

function setStat(id, value) {
  const el = document.getElementById(id);
  if (!el) return;
  el.dataset.count = value ?? 0;
  animateCount(el);
}

function renderShapeChart(functionCount, classCount) {
  new Chart(document.getElementById('complexity-chart'), {
    type: 'bar',
    data: {
      labels: ['Functions', 'Classes'],
      datasets: [{
        data: [functionCount, classCount],
        backgroundColor: ['rgba(230,180,80,0.55)', 'rgba(209,86,124,0.55)'],
        borderRadius: 6,
        barThickness: 48,
      }],
    },
    options: {
      animation: { duration: 1100, easing: 'easeOutQuart' },
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false } },
        y: { grid: { color: 'rgba(255,255,255,0.06)' }, beginAtZero: true },
      },
    },
  });
}

function renderLanguageChart(languageEntries) {
  const palette = ['#e6b450', '#3ecfb2', '#d1567c', '#4f483a', '#d98a3d', '#ff7a90'];
  new Chart(document.getElementById('language-chart'), {
    type: 'doughnut',
    data: {
      labels: languageEntries.length ? languageEntries.map(([lang]) => lang) : ['No data'],
      datasets: [{
        data: languageEntries.length ? languageEntries.map(([, count]) => count) : [1],
        backgroundColor: languageEntries.length ? palette : ['#4f483a'],
        borderColor: '#0b0906',
        borderWidth: 3,
      }],
    },
    options: {
      animation: { duration: 1100, easing: 'easeOutQuart' },
      cutout: '68%',
      plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, padding: 14, font: { size: 11 } } } },
    },
  });
}

})();
