/* ==========================================================================
   Interactive Bento Tables: Live Search, Category Pills, Column Sort & CSV Export
   ========================================================================== */
(function () {
  'use strict';

  function parseSortable(val) {
    var s = String(val || '').trim();
    var numStr = s.replace(/[$,%CAD\s]/gi, '').replace(/,/g, '');
    if (numStr !== '' && !isNaN(Number(numStr))) {
      return { isNum: true, val: Number(numStr) };
    }
    return { isNum: false, val: s.toLowerCase() };
  }

  function rowPinRank(tr) {
    var head = tr.textContent.trim().toUpperCase();
    if (head.indexOf('TOTAL') === 0) return 2;
    if (head.indexOf('SUBTOTAL') === 0) return 1;
    return 0;
  }

  function matchesFilterToken(tr, activeFilter, tableId) {
    if (activeFilter === 'all') return true;
    var cat = (tr.getAttribute('data-row-filter') || '').toLowerCase();
    var txt = tr.textContent.toLowerCase();

    // Exact critical status column check on CPM schedule table
    if (tableId === 'tbl-cpm' && (activeFilter === 'yes' || activeFilter === 'no')) {
      var lastCell = tr.lastElementChild;
      var statusText = lastCell ? lastCell.textContent.trim().toLowerCase() : '';
      return statusText === activeFilter;
    }

    // Match normalized token (handles PDF word-wrap splits like "transfe r" -> "transfer")
    var compactCat = cat.replace(/\s+/g, '');
    var compactFilter = activeFilter.replace(/\s+/g, '');
    return (
      cat.indexOf(activeFilter) !== -1 ||
      txt.indexOf(activeFilter) !== -1 ||
      (compactFilter.length >= 4 && compactCat.indexOf(compactFilter) !== -1)
    );
  }

  function exportVisibleCsv(table, filename) {
    var lines = [];
    var headers = Array.prototype.slice.call(table.querySelectorAll('thead th')).map(function (th) {
      return '"' + (th.getAttribute('data-col-label') || th.textContent).replace(/"/g, '""').trim() + '"';
    });
    lines.push(headers.join(','));
    var rows = Array.prototype.slice.call(table.querySelectorAll('tbody tr:not([data-empty-state])'));
    rows.forEach(function (tr) {
      if (tr.style.display === 'none') return;
      var cells = Array.prototype.slice.call(tr.querySelectorAll('td')).map(function (td) {
        return '"' + td.textContent.replace(/\s+/g, ' ').replace(/"/g, '""').trim() + '"';
      });
      lines.push(cells.join(','));
    });
    var blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename || 'fvprl-table.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var tables = document.querySelectorAll('table.ledger-table[id]');
    tables.forEach(function (table) {
      var id = table.id;
      var tbody = table.querySelector('tbody');
      if (!tbody) return;
      var rows = Array.prototype.slice.call(tbody.querySelectorAll('tr'));
      var colCount = table.querySelectorAll('thead th').length || 1;
      var input = document.querySelector('[data-table-search="' + id + '"]');
      var clearBtn = document.querySelector('[data-table-clear="' + id + '"]');
      var exportBtn = document.querySelector('[data-table-export="' + id + '"]');
      var counter = document.querySelector('[data-table-count="' + id + '"]');
      var pills = Array.prototype.slice.call(document.querySelectorAll('[data-table-filter="' + id + '"]'));
      var activeFilter = 'all';

      var emptyRow = document.createElement('tr');
      emptyRow.className = 'empty-state-row';
      emptyRow.setAttribute('data-empty-state', id);
      emptyRow.style.display = 'none';
      emptyRow.innerHTML = '<td colspan="' + colCount + '">No matching rows found.</td>';
      tbody.appendChild(emptyRow);

      function applyFilters() {
        var q = input ? (input.value || '').trim().toLowerCase() : '';
        var visible = 0;
        rows.forEach(function (tr) {
          var txt = tr.textContent.toLowerCase();
          var cat = (tr.getAttribute('data-row-filter') || '').toLowerCase();
          var matchQ = !q || txt.indexOf(q) !== -1 || cat.indexOf(q) !== -1;
          var matchF = matchesFilterToken(tr, activeFilter, id);
          var show = matchQ && matchF;
          tr.style.display = show ? '' : 'none';
          if (show) visible += 1;
        });
        emptyRow.style.display = visible === 0 ? '' : 'none';
        if (counter) counter.textContent = visible + ' of ' + rows.length + ' rows';
      }

      if (input) input.addEventListener('input', applyFilters);
      if (clearBtn && input) {
        clearBtn.addEventListener('click', function () {
          input.value = '';
          activeFilter = 'all';
          pills.forEach(function (p, i) {
            p.classList.toggle('is-active', i === 0);
            p.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
          });
          applyFilters();
          input.focus();
        });
      }

      pills.forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeFilter = (btn.getAttribute('data-filter-value') || 'all').toLowerCase();
          pills.forEach(function (p) {
            var act = p === btn;
            p.classList.toggle('is-active', act);
            p.setAttribute('aria-pressed', act ? 'true' : 'false');
          });
          applyFilters();
        });
      });

      if (exportBtn) {
        exportBtn.addEventListener('click', function () {
          exportVisibleCsv(table, id + '.csv');
        });
      }

      // Column click-to-sort & keyboard sort
      var ths = Array.prototype.slice.call(table.querySelectorAll('thead th'));
      ths.forEach(function (th, colIdx) {
        var baseLabel = th.textContent.trim();
        th.setAttribute('data-col-label', baseLabel);
        th.setAttribute('tabindex', '0');
        th.setAttribute('role', 'button');
        th.setAttribute('aria-label', 'Sort by ' + baseLabel);
        var ind = document.createElement('span');
        ind.className = 'sort-indicator';
        ind.setAttribute('aria-hidden', 'true');
        ind.textContent = '↕';
        th.appendChild(ind);

        function sortColumn() {
          var currentDir = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
          ths.forEach(function (h) {
            h.removeAttribute('aria-sort');
            var s = h.querySelector('.sort-indicator');
            if (s) s.textContent = '↕';
          });
          th.setAttribute('aria-sort', currentDir);
          ind.textContent = currentDir === 'ascending' ? '▲' : '▼';

          rows.sort(function (a, b) {
            var ra = rowPinRank(a);
            var rb = rowPinRank(b);
            if (ra !== rb) return ra - rb;
            var ca = a.children[colIdx] ? a.children[colIdx].textContent : '';
            var cb = b.children[colIdx] ? b.children[colIdx].textContent : '';
            var pa = parseSortable(ca);
            var pb = parseSortable(cb);
            var cmp = 0;
            if (pa.isNum && pb.isNum) cmp = pa.val - pb.val;
            else cmp = String(pa.val).localeCompare(String(pb.val));
            return currentDir === 'ascending' ? cmp : -cmp;
          });
          rows.forEach(function (r) { tbody.insertBefore(r, emptyRow); });
        }

        th.addEventListener('click', sortColumn);
        th.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            sortColumn();
          }
        });
      });

      applyFilters();
    });
  });
})();
