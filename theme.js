// Light/dark theme: loaded in <head> so the saved theme applies before first paint.
(function () {
  var KEY = 'somanydecks-theme';
  var root = document.documentElement;

  function saved() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function systemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  function current() {
    return root.getAttribute('data-theme') || 'dark';
  }
  function apply(theme) {
    root.setAttribute('data-theme', theme);
    var btn = document.getElementById('themeToggle');
    if (btn) {
      var next = theme === 'dark' ? 'light' : 'dark';
      btn.textContent = theme === 'dark' ? '☀︎ Light' : '☾ Dark';
      btn.setAttribute('aria-label', 'Switch to ' + next + ' theme');
      btn.title = 'Switch to ' + next + ' theme';
    }
  }

  apply(saved() || systemTheme());

  document.addEventListener('DOMContentLoaded', function () {
    var links = document.querySelector('nav .links');
    if (!links) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'themeToggle';
    btn.className = 'theme-toggle';
    btn.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, next); } catch (e) {}
      apply(next);
    });
    links.appendChild(btn);
    apply(current());
  });
})();
