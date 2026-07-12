(function () {
  // Guards against this script executing twice on the same page (e.g. a
  // duplicate <script> tag, a dev-server double-injection, or caching
  // quirks) — without this, a second run would crash on redeclaring the
  // top-level const/class bindings below.
  if (window.__repomind_loaded_settings) return;
  window.__repomind_loaded_settings = true;

/* ==========================================================================
   RepoMind AI — Settings Interactions
   ========================================================================== */

/* ==========================================================================
   RepoMind AI — Settings Interactions
   Profile name/email are loaded from the real GET /auth/me. Password,
   notifications, and plan sections stay UI-only previews — the backend
   doesn't implement update endpoints for those yet.
   ========================================================================== */

if (window.RepoMindAPI) {
  window.RepoMindAPI.apiFetch('/auth/me')
    .then((user) => {
      document.getElementById('set-name').value = user.name;
      document.getElementById('set-email').value = user.email;
      window.RepoMindAPI.setUser(user);
      window.RepoMindAPI.fillUserChrome();
    })
    .catch(() => {
      /* fall back to whatever's already in localStorage from login */
    });
}

document.querySelectorAll('.toggle').forEach((t) => {
  t.addEventListener('click', () => t.classList.toggle('on'));
});

const toast = document.getElementById('save-toast');
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.setTimeout(() => toast.classList.remove('show'), 2200);
}

document.querySelectorAll('[data-save-form]').forEach((form) => {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    showToast(form.dataset.saveMessage || 'Changes saved.');
  });
});

document.getElementById('reveal-key')?.addEventListener('click', (e) => {
  const input = document.getElementById('gemini-key');
  const isPassword = input.type === 'password';
  input.type = isPassword ? 'text' : 'password';
  e.target.textContent = isPassword ? 'HIDE' : 'SHOW';
});

document.getElementById('delete-account-btn')?.addEventListener('click', () => {
  const confirmed = window.confirm('This permanently deletes your account and all indexed repositories. This cannot be undone. Continue?');
  if (confirmed) showToast('Account deletion requested — this is a demo, nothing was actually deleted.');
});

})();
