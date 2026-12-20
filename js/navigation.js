/* ==========================================================================
   Persistent Sidebar Navigation, Quick-Search, Reading Progress & UI Filters
   ========================================================================== */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var sidebar = document.querySelector('.sidebar');
    var toggle = document.querySelector('[data-menu-toggle]');
    var backdrop = document.querySelector('.sidebar-backdrop');
    var topbar = document.querySelector('.topbar');
    var closeBtn = null;

    // Inject accessible mobile close (X) button inside sidebar drawer
    if (sidebar && !sidebar.querySelector('[data-menu-close]')) {
      closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'sidebar-close-btn';
      closeBtn.setAttribute('data-menu-close', '');
      closeBtn.setAttribute('aria-label', 'Close navigation menu');
      closeBtn.innerHTML =
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">' +
        '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
      sidebar.insertBefore(closeBtn, sidebar.firstChild);
    } else if (sidebar) {
      closeBtn = sidebar.querySelector('[data-menu-close]');
    }

    function setOpen(open) {
      if (!sidebar) return;
      var isMobile = window.innerWidth <= 960;
      var shouldOpen = Boolean(open && isMobile);
      sidebar.classList.toggle('is-open', shouldOpen);
      if (backdrop) backdrop.classList.toggle('is-open', shouldOpen);
      if (toggle) toggle.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
      document.body.classList.toggle('nav-open', shouldOpen);
      if (shouldOpen && closeBtn) {
        closeBtn.focus();
      }
    }

    if (toggle) {
      toggle.addEventListener('click', function () {
        setOpen(!sidebar.classList.contains('is-open'));
      });
    }
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        setOpen(false);
        if (toggle) toggle.focus();
      });
    }
    if (backdrop) {
      backdrop.addEventListener('click', function () {
        setOpen(false);
        if (toggle) toggle.focus();
      });
    }
    if (sidebar) {
      sidebar.addEventListener('click', function (e) {
        if (e.target && e.target.closest('a')) {
          setOpen(false);
        }
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sidebar && sidebar.classList.contains('is-open')) {
        setOpen(false);
        if (toggle) toggle.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 960 && sidebar && sidebar.classList.contains('is-open')) {
        setOpen(false);
      }
    });

    // Sidebar Quick Search with empty-state indicator
    var sbSearch = document.querySelector('[data-sidebar-search]');
    if (sbSearch && sidebar) {
      var navContainer = sidebar.querySelector('.sidebar-nav');
      var navLinks = Array.prototype.slice.call(sidebar.querySelectorAll('.sidebar-nav a.nav-link'));
      var sbEmpty = document.createElement('div');
      sbEmpty.className = 'sidebar-empty';
      sbEmpty.setAttribute('data-empty-state', 'sidebar');
      sbEmpty.setAttribute('role', 'status');
      sbEmpty.setAttribute('aria-live', 'polite');
      sbEmpty.textContent = 'No matching sections';
      sbEmpty.style.display = 'none';
      if (navContainer) navContainer.appendChild(sbEmpty);

      sbSearch.addEventListener('input', function () {
        var q = (sbSearch.value || '').trim().toLowerCase();
        var visibleCount = 0;
        navLinks.forEach(function (a) {
          var match = !q || a.textContent.toLowerCase().indexOf(q) !== -1;
          a.style.display = match ? '' : 'none';
          if (match) visibleCount += 1;
        });
        sbEmpty.style.display = visibleCount === 0 ? 'block' : 'none';
      });
    }

    // Active link scroll-into-view
    var activeLink = document.querySelector('.sidebar a[aria-current="page"]');
    if (activeLink && typeof activeLink.scrollIntoView === 'function') {
      activeLink.scrollIntoView({ block: 'nearest' });
    }

    // Reading Progress Bar & Topbar scroll shadow transition
    var progressFill = document.querySelector('.reading-progress-fill');
    var updateScrollUI = function () {
      var scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      if (topbar) {
        topbar.classList.toggle('is-scrolled', scrollTop > 8);
      }
      if (progressFill) {
        var docH = document.documentElement.scrollHeight - window.innerHeight;
        var pct = docH > 0 ? Math.min(100, Math.max(0, (scrollTop / docH) * 100)) : 0;
        progressFill.style.width = pct.toFixed(1) + '%';
      }
    };
    window.addEventListener('scroll', updateScrollUI, { passive: true });
    updateScrollUI();

    // Dashboard Section Directory Search & Filter Pills with empty-state indicator
    var dirSearch = document.querySelector('[data-dir-search]');
    var dirPills = Array.prototype.slice.call(document.querySelectorAll('[data-dir-filter]'));
    var dirCards = Array.prototype.slice.call(document.querySelectorAll('[data-dir-card]'));
    var dirCount = document.querySelector('[data-dir-count]');
    if (dirCards.length) {
      var activeCat = 'all';
      var dirGrid = dirCards[0].parentElement;
      var dirEmpty = document.createElement('div');
      dirEmpty.className = 'empty-state-box';
      dirEmpty.setAttribute('data-empty-state', 'directory');
      dirEmpty.setAttribute('role', 'status');
      dirEmpty.setAttribute('aria-live', 'polite');
      dirEmpty.textContent = 'No project sections match your current search or filter.';
      dirEmpty.style.display = 'none';
      if (dirGrid) dirGrid.appendChild(dirEmpty);

      var filterDir = function () {
        var q = dirSearch ? (dirSearch.value || '').trim().toLowerCase() : '';
        var visible = 0;
        dirCards.forEach(function (card) {
          var tags = (card.getAttribute('data-tags') || '').toLowerCase();
          var text = card.textContent.toLowerCase();
          var catOk = activeCat === 'all' || tags.indexOf(activeCat) !== -1;
          var qOk = !q || text.indexOf(q) !== -1;
          var show = catOk && qOk;
          card.style.display = show ? '' : 'none';
          if (show) visible += 1;
        });
        if (dirCount) dirCount.textContent = visible + ' of ' + dirCards.length + ' Sections';
        dirEmpty.style.display = visible === 0 ? 'block' : 'none';
      };
      if (dirSearch) dirSearch.addEventListener('input', filterDir);
      dirPills.forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeCat = btn.getAttribute('data-dir-filter') || 'all';
          dirPills.forEach(function (b) {
            var isAct = b === btn;
            b.classList.toggle('is-active', isAct);
            b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
          });
          filterDir();
        });
      });
      filterDir();
    }

    // SWOT Matrix Quadrant Filter Pills
    var swotPills = Array.prototype.slice.call(document.querySelectorAll('[data-swot-filter]'));
    var swotQuads = Array.prototype.slice.call(document.querySelectorAll('[data-swot-quad]'));
    if (swotPills.length && swotQuads.length) {
      swotPills.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var mode = btn.getAttribute('data-swot-filter') || 'all';
          swotPills.forEach(function (b) {
            var act = b === btn;
            b.classList.toggle('is-active', act);
            b.setAttribute('aria-pressed', act ? 'true' : 'false');
          });
          swotQuads.forEach(function (q) {
            var kind = q.getAttribute('data-swot-quad') || '';
            q.style.display = (mode === 'all' || kind === mode) ? '' : 'none';
          });
        });
      });
    }
  });
})();
