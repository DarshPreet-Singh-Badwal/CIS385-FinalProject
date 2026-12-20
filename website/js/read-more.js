/* ==========================================================================
   Two-Tier Read More Divider: Smooth Jump & Expand/Collapse Controller
   ========================================================================== */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var toggleBtn = document.querySelector('[data-read-more-toggle]');
    var jumpBtns = Array.prototype.slice.call(document.querySelectorAll('[data-read-more-jump]'));
    var verbatimEl = document.getElementById('verbatim-content');
    var topJumpBtns = Array.prototype.slice.call(document.querySelectorAll('[data-jump-visuals]'));
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var scrollBehavior = reducedMotion ? 'auto' : 'smooth';

    if (toggleBtn && verbatimEl) {
      toggleBtn.addEventListener('click', function () {
        var collapsed = verbatimEl.classList.toggle('is-collapsed');
        toggleBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        toggleBtn.textContent = collapsed ? 'Expand Verbatim Section' : 'Collapse Verbatim Section';
      });
    }

    if (jumpBtns.length && verbatimEl) {
      jumpBtns.forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          if (verbatimEl.classList.contains('is-collapsed')) {
            verbatimEl.classList.remove('is-collapsed');
            if (toggleBtn) {
              toggleBtn.setAttribute('aria-expanded', 'true');
              toggleBtn.textContent = 'Collapse Verbatim Section';
            }
          }
          var href = btn.getAttribute('href') || '';
          var target = (href.charAt(0) === '#' && document.getElementById(href.slice(1))) || verbatimEl;
          target.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
        });
      });
    }

    topJumpBtns.forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: scrollBehavior });
      });
    });
  });
})();
