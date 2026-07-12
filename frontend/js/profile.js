(function () {
  // Guards against this script executing twice on the same page (e.g. a
  // duplicate <script> tag, a dev-server double-injection, or caching
  // quirks) — without this, a second run would crash on redeclaring the
  // top-level const/class bindings below.
  if (window.__repomind_loaded_profile) return;
  window.__repomind_loaded_profile = true;

/* ==========================================================================
   RepoMind AI — Profile Page
   Name/email come from the real GET /auth/me. Usage numbers and recent
   activity stay illustrative — the backend doesn't track those yet.
   ========================================================================== */

window.RepoMindAPI?.apiFetch('/auth/me')
  .then((user) => {
    document.getElementById('profile-name').textContent = user.name;
    document.getElementById('profile-email').textContent = user.email;
    window.RepoMindAPI.setUser(user);
    window.RepoMindAPI.fillUserChrome();
  })
  .catch(() => {
    /* fall back to whatever's already in localStorage from login */
  });

})();
