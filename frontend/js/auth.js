(function () {
  // Guards against this script executing twice on the same page (e.g. a
  // duplicate <script> tag, a dev-server double-injection, or caching
  // quirks) — without this, a second run would crash on redeclaring the
  // top-level const/class bindings below.
  if (window.__repomind_loaded_auth) return;
  window.__repomind_loaded_auth = true;

/* ==========================================================================
   RepoMind AI — Auth Interactions
   Wired to the real FastAPI backend (js/api.js). Forgot-password stays mocked
   since the backend doesn't implement that flow yet.
   ========================================================================== */

document.querySelectorAll('.toggle-visibility').forEach((btn) => {
  btn.addEventListener('click', () => {
    const input = btn.closest('.field-input').querySelector('input');
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    btn.textContent = isPassword ? 'HIDE' : 'SHOW';
  });
});

function setError(field, message) {
  field.classList.toggle('has-error', Boolean(message));
  const errorEl = field.querySelector('.field-error');
  if (errorEl && message) errorEl.textContent = message;
}

function setFormError(el, message) {
  if (!el) return;
  el.textContent = message || '';
  el.style.display = message ? 'block' : 'none';
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

// -- password strength (signup only) ---------------------------------------
const passwordInput = document.getElementById('password') || document.getElementById('signup-password');
const strengthEl = document.getElementById('strength');
if (passwordInput && strengthEl) {
  passwordInput.addEventListener('input', () => {
    const v = passwordInput.value;
    let score = 0;
    if (v.length >= 8) score++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
    if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) score++;
    strengthEl.classList.remove('weak', 'medium', 'strong');
    if (v.length === 0) return;
    strengthEl.classList.add(score <= 1 ? 'weak' : score === 2 ? 'medium' : 'strong');
  });
}

function withLoading(button, task) {
  const original = button.textContent;
  button.disabled = true;
  button.style.opacity = '0.7';
  button.textContent = 'Please wait…';
  return task().finally(() => {
    button.disabled = false;
    button.style.opacity = '1';
    button.textContent = original;
  });
}

function mockSubmit(button, onDone) {
  const original = button.textContent;
  button.disabled = true;
  button.style.opacity = '0.7';
  button.textContent = 'Please wait…';
  window.setTimeout(() => {
    button.disabled = false;
    button.style.opacity = '1';
    button.textContent = original;
    onDone();
  }, 900);
}

const { apiFetch, setTokens, setUser, ApiError } = window.RepoMindAPI || {};

async function completeLogin(tokens) {
  setTokens(tokens);
  try {
    const user = await apiFetch('/auth/me');
    setUser(user);
  } catch {
    /* non-fatal — dashboard will still work, just without a display name yet */
  }
  window.location.href = 'dashboard.html';
}

// -- login form --------------------------------------------------------
const loginForm = document.getElementById('login-form');
if (loginForm) {
  const formError = document.getElementById('login-form-error');
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    setFormError(formError, '');
    const emailField = document.getElementById('login-email-field');
    const passField = document.getElementById('login-password-field');
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    setError(emailField, isValidEmail(email) ? '' : 'Enter a valid email address.');
    setError(passField, password.length > 0 ? '' : 'Enter your password.');
    if (!isValidEmail(email) || !password) return;

    withLoading(loginForm.querySelector('.auth-submit'), async () => {
      try {
        const tokens = await apiFetch('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        await completeLogin(tokens);
      } catch (err) {
        setFormError(formError, err instanceof ApiError ? err.detail : 'Something went wrong. Try again.');
      }
    });
  });
}

// -- signup form -------------------------------------------------------
const signupForm = document.getElementById('signup-form');
if (signupForm) {
  const formError = document.getElementById('signup-form-error');
  signupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    setFormError(formError, '');
    const nameField = document.getElementById('signup-name-field');
    const emailField = document.getElementById('signup-email-field');
    const passField = document.getElementById('signup-password-field');
    const termsField = document.getElementById('signup-terms-field');

    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const terms = document.getElementById('signup-terms').checked;

    setError(nameField, name.length > 1 ? '' : 'Enter your full name.');
    setError(emailField, isValidEmail(email) ? '' : 'Enter a valid email address.');
    setError(passField, password.length >= 8 ? '' : 'Use at least 8 characters.');
    setError(termsField, terms ? '' : 'You need to accept the terms to continue.');

    if (name.length <= 1 || !isValidEmail(email) || password.length < 8 || !terms) return;

    withLoading(signupForm.querySelector('.auth-submit'), async () => {
      try {
        const tokens = await apiFetch('/auth/signup', {
          method: 'POST',
          body: JSON.stringify({ name, email, password }),
        });
        await completeLogin(tokens);
      } catch (err) {
        setFormError(formError, err instanceof ApiError ? err.detail : 'Something went wrong. Try again.');
      }
    });
  });
}

// -- forgot password form -----------------------------------------------
// Kept mocked — the backend doesn't implement password-reset email sending yet.
const forgotForm = document.getElementById('forgot-form');
if (forgotForm) {
  forgotForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const emailField = document.getElementById('forgot-email-field');
    const email = document.getElementById('forgot-email').value.trim();
    setError(emailField, isValidEmail(email) ? '' : 'Enter a valid email address.');
    if (!isValidEmail(email)) return;

    mockSubmit(forgotForm.querySelector('.auth-submit'), () => {
      document.getElementById('forgot-sent-email').textContent = email;
      document.getElementById('forgot-request-state').style.display = 'none';
      document.getElementById('forgot-success-state').style.display = 'block';
    });
  });
}

})();
