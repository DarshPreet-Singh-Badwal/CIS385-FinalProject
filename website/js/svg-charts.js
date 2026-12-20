/* ==========================================================================
   Interactive Zero-Red Olive-Green Pure-SVG Chart Engine
   Supports: donut (click-to-focus), hbar (sortable), gantt (filterable),
   scatter (collision-free numbered nodes + live inspector) + floating tooltip
   ========================================================================== */
(function () {
  'use strict';

  var PALETTE = ['#546500', '#7A9E2B', '#8FA858', '#4A666E', '#757960', '#B7C49B', '#3F4C00', '#637A2F'];
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var tooltipEl = null;

  function ensureTooltip() {
    if (tooltipEl) return tooltipEl;
    tooltipEl = document.createElement('div');
    tooltipEl.className = 'chart-tooltip';
    tooltipEl.setAttribute('role', 'tooltip');
    document.body.appendChild(tooltipEl);
    return tooltipEl;
  }

  function showTooltip(e, title, detail) {
    var tip = ensureTooltip();
    tip.innerHTML = '<strong>' + title + '</strong><span>' + detail + '</span>';
    tip.classList.add('is-visible');
    moveTooltip(e);
  }

  function moveTooltip(e) {
    if (!tooltipEl) return;
    var pad = 14;
    var x = e.clientX + pad;
    var y = e.clientY + pad;
    var rect = tooltipEl.getBoundingClientRect();
    if (x + rect.width > window.innerWidth - 12) x = e.clientX - rect.width - pad;
    if (y + rect.height > window.innerHeight - 12) y = e.clientY - rect.height - pad;
    tooltipEl.style.left = Math.max(8, x) + 'px';
    tooltipEl.style.top = Math.max(8, y) + 'px';
  }

  function hideTooltip() {
    if (tooltipEl) tooltipEl.classList.remove('is-visible');
  }

  window.addEventListener('scroll', hideTooltip, { passive: true });
  window.addEventListener('resize', hideTooltip, { passive: true });

  function el(tag, attrs, text) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        node.setAttribute(k, String(attrs[k]));
      });
    }
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function renderDonut(host, cfg) {
    var items = cfg.items || [];
    var total = items.reduce(function (acc, it) { return acc + Number(it.value || 0); }, 0) || 1;
    var r = 74;
    var cx = 98;
    var cy = 98;
    var circ = 2 * Math.PI * r;
    var selectedIdx = -1;

    var wrap = document.createElement('div');
    wrap.className = 'donut-layout';

    var svgWrap = document.createElement('div');
    svgWrap.className = 'donut-svg-wrap';

    var svg = el('svg', { viewBox: '0 0 196 196', width: '196', height: '196', role: 'img', 'aria-label': cfg.title || 'Donut chart' });
    svg.appendChild(el('circle', { cx: cx, cy: cy, r: r, fill: 'none', stroke: '#E8EAD4', 'stroke-width': '20' }));

    var center = document.createElement('div');
    center.className = 'donut-center';
    var centerVal = document.createElement('span');
    centerVal.className = 'donut-center-val tabular-nums';
    centerVal.textContent = cfg.centerValue || '';
    var centerLbl = document.createElement('span');
    centerLbl.className = 'donut-center-lbl';
    centerLbl.textContent = cfg.centerLabel || '';
    center.appendChild(centerVal);
    center.appendChild(centerLbl);

    var legend = document.createElement('div');
    legend.className = 'chart-legend';
    var segNodes = [];
    var legNodes = [];

    function updateSelection(idx) {
      selectedIdx = (selectedIdx === idx) ? -1 : idx;
      segNodes.forEach(function (s, i) {
        s.classList.toggle('is-selected', i === selectedIdx);
        s.setAttribute('aria-pressed', i === selectedIdx ? 'true' : 'false');
        s.style.opacity = (selectedIdx === -1 || i === selectedIdx) ? '1' : '0.32';
      });
      legNodes.forEach(function (b, i) {
        b.classList.toggle('is-selected', i === selectedIdx);
        b.setAttribute('aria-pressed', i === selectedIdx ? 'true' : 'false');
      });
      if (selectedIdx === -1) {
        centerVal.textContent = cfg.centerValue || '';
        centerLbl.textContent = cfg.centerLabel || '';
      } else {
        var it = items[selectedIdx];
        var pct = ((Number(it.value || 0) / total) * 100).toFixed(1) + '%';
        centerVal.textContent = pct;
        centerLbl.textContent = it.label;
      }
    }

    var offset = 0;
    items.forEach(function (it, idx) {
      var val = Number(it.value || 0);
      var frac = val / total;
      var dash = Math.max(1, frac * circ - 2.5);
      var color = PALETTE[idx % PALETTE.length];
      var pctStr = ((val / total) * 100).toFixed(1) + '%';

      var seg = el('circle', {
        cx: cx,
        cy: cy,
        r: r,
        fill: 'none',
        stroke: color,
        'stroke-width': '20',
        'stroke-dasharray': dash.toFixed(2) + ' ' + circ.toFixed(2),
        'stroke-dashoffset': (-offset).toFixed(2),
        'stroke-linecap': 'butt',
        transform: 'rotate(-90 98 98)',
        class: 'donut-segment',
        role: 'button',
        'aria-label': it.label + ': ' + (it.display || val) + ' (' + pctStr + ')',
        'aria-pressed': 'false',
        tabindex: '0'
      });
      seg.addEventListener('mouseenter', function (e) { showTooltip(e, it.label, (it.display || val) + ' (' + pctStr + ')'); });
      seg.addEventListener('mousemove', moveTooltip);
      seg.addEventListener('mouseleave', hideTooltip);
      seg.addEventListener('blur', hideTooltip);
      seg.addEventListener('click', function () { updateSelection(idx); });
      seg.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); updateSelection(idx); } });
      svg.appendChild(seg);
      segNodes.push(seg);
      offset += frac * circ;

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'legend-item';
      btn.setAttribute('aria-pressed', 'false');
      btn.innerHTML =
        '<span class="legend-left"><span class="legend-swatch" style="background:' + color + '"></span>' +
        '<span class="legend-name" title="' + it.label + '">' + it.label + '</span></span>' +
        '<span class="legend-val tabular-nums">' + (it.display || it.value) + '</span>';
      btn.addEventListener('click', function () { updateSelection(idx); });
      btn.addEventListener('mouseenter', function (e) { showTooltip(e, it.label, (it.display || val) + ' (' + pctStr + ')'); });
      btn.addEventListener('mousemove', moveTooltip);
      btn.addEventListener('mouseleave', hideTooltip);
      legend.appendChild(btn);
      legNodes.push(btn);
    });

    svgWrap.appendChild(svg);
    svgWrap.appendChild(center);
    wrap.appendChild(svgWrap);
    wrap.appendChild(legend);
    host.appendChild(wrap);
  }

  function renderHBar(host, cfg) {
    var origItems = (cfg.items || []).slice();
    var sortDesc = false;

    function draw(items) {
      host.innerHTML = '';
      var maxVal = Math.max.apply(null, items.map(function (it) { return Number(it.value || 0); }).concat([1]));
      var list = document.createElement('div');
      list.className = 'hbar-list';

      items.forEach(function (it, idx) {
        var pct = Math.max(3, (Number(it.value || 0) / maxVal) * 100);
        var color = it.critical ? '#3F4C00' : PALETTE[idx % PALETTE.length];
        var row = document.createElement('div');
        row.className = 'hbar-item';
        row.innerHTML =
          '<div class="hbar-head">' +
          '<span class="hbar-label">' + it.label + '</span>' +
          '<span class="hbar-value tabular-nums">' + (it.display || it.value) + '</span>' +
          '</div>' +
          '<div class="hbar-track"><div class="hbar-fill" style="width:' + pct.toFixed(1) + '%;background:' + color + '"></div></div>';
        row.addEventListener('mouseenter', function (e) { showTooltip(e, it.label, (it.display || it.value) + (it.critical ? ' • High Priority' : '')); });
        row.addEventListener('mousemove', moveTooltip);
        row.addEventListener('mouseleave', hideTooltip);
        list.appendChild(row);
      });
      host.appendChild(list);
    }

    draw(origItems);

    var sortBtn = host.parentElement ? host.parentElement.querySelector('[data-hbar-sort]') : null;
    if (sortBtn) {
      sortBtn.setAttribute('aria-pressed', 'false');
      sortBtn.addEventListener('click', function () {
        sortDesc = !sortDesc;
        var next = sortDesc
          ? origItems.slice().sort(function (a, b) { return Number(b.value || 0) - Number(a.value || 0); })
          : origItems.slice();
        sortBtn.textContent = sortDesc ? 'Order: Highest First' : 'Sort: Original';
        sortBtn.setAttribute('aria-pressed', sortDesc ? 'true' : 'false');
        draw(next);
      });
    }
  }

  function renderGantt(host, cfg) {
    var allTasks = cfg.items || [];
    var maxM = Number(cfg.maxMonth || 48);

    function draw(filterMode) {
      host.innerHTML = '';
      var tasks = allTasks.filter(function (t) {
        if (filterMode === 'critical') return !!t.critical;
        if (filterMode === 'non-critical') return !t.critical;
        return true;
      });

      var rowH = 29;
      var leftPad = 235;
      var rightPad = 68;
      var topPad = 34;
      var chartW = 560;
      var totalW = leftPad + chartW + rightPad;
      var totalH = topPad + Math.max(1, tasks.length) * rowH + 22;

      var wrap = document.createElement('div');
      wrap.className = 'svg-scroll-wrap';

      var svg = el('svg', { viewBox: '0 0 ' + totalW + ' ' + totalH, class: 'svg-responsive', style: 'min-width:680px;', role: 'img', 'aria-label': cfg.title || 'Schedule Gantt Chart' });

      // Year grid lines
      [{ m: 0, lbl: 'Jan 2027 (M0)' }, { m: 12, lbl: '2028 (M12)' }, { m: 24, lbl: '2029 (M24)' }, { m: 36, lbl: '2030 (M36)' }, { m: 48, lbl: 'M48' }].forEach(function (g) {
        var x = leftPad + (g.m / maxM) * chartW;
        svg.appendChild(el('line', { x1: x, y1: topPad - 8, x2: x, y2: totalH - 12, stroke: '#E5E7EB', 'stroke-width': '1' }));
        svg.appendChild(el('text', { x: x, y: 18, 'text-anchor': 'middle', class: 'svg-axis-label' }, g.lbl));
      });

      // Fall 2030 Opening milestone line at Month 43.99
      var openX = leftPad + (43.99 / maxM) * chartW;
      svg.appendChild(el('line', { x1: openX, y1: topPad - 8, x2: openX, y2: totalH - 12, stroke: '#546500', 'stroke-width': '1.5', 'stroke-dasharray': '4 3' }));

      tasks.forEach(function (t, i) {
        var y = topPad + i * rowH;
        if (i % 2 === 0) {
          svg.appendChild(el('rect', { x: 0, y: y, width: totalW, height: rowH, rx: 4, fill: '#F7F8EA', opacity: '0.6' }));
        }
        var sx = leftPad + (Number(t.start || 0) / maxM) * chartW;
        var ex = leftPad + (Number(t.end || 0) / maxM) * chartW;
        var w = Math.max(6, ex - sx);
        var fill = t.critical ? '#3F4C00' : '#8FA858';

        svg.appendChild(el('text', { x: leftPad - 12, y: y + 19, 'text-anchor': 'end', class: 'svg-axis-label' }, t.label));
        svg.appendChild(el('rect', { x: leftPad, y: y + 8, width: chartW, height: 13, rx: 6, fill: '#E8EAD4' }));
        var bar = el('rect', {
          x: sx,
          y: y + 8,
          width: w,
          height: 13,
          rx: 6,
          fill: fill,
          class: 'svg-interactive-node',
          tabindex: '0',
          role: 'img',
          'aria-label': t.label + ': Months ' + t.start + ' to ' + t.end + ' (' + (t.badge || '') + ')'
        });
        bar.addEventListener('mouseenter', function (e) {
          showTooltip(e, t.label, 'Months ' + t.start + ' – ' + t.end + ' (' + (t.badge || '') + ') • ' + (t.critical ? 'Critical Path (0.00 float)' : 'Non-Critical'));
        });
        bar.addEventListener('mousemove', moveTooltip);
        bar.addEventListener('mouseleave', hideTooltip);
        bar.addEventListener('blur', hideTooltip);
        svg.appendChild(bar);
        svg.appendChild(el('text', { x: Math.min(totalW - 44, ex + 8), y: y + 19, class: 'svg-data-label' }, t.badge || ''));
      });

      wrap.appendChild(svg);
      host.appendChild(wrap);
    }

    draw('all');

    var card = host.closest('.bento-card');
    if (card) {
      var pills = Array.prototype.slice.call(card.querySelectorAll('[data-gantt-filter]'));
      pills.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var mode = btn.getAttribute('data-gantt-filter') || 'all';
          pills.forEach(function (b) {
            var act = b === btn;
            b.classList.toggle('is-active', act);
            b.setAttribute('aria-pressed', act ? 'true' : 'false');
          });
          draw(mode);
        });
      });
    }
  }

  function renderScatter(host, cfg) {
    var pts = cfg.items || [];
    var w = 520;
    var h = 320;
    var padL = 52;
    var padR = 24;
    var padT = 24;
    var padB = 46;
    var plotW = w - padL - padR;
    var plotH = h - padT - padB;
    var maxX = Number(cfg.maxX || 10);
    var maxY = Number(cfg.maxY || 10);

    var layout = document.createElement('div');
    layout.className = 'scatter-layout';

    var svg = el('svg', { viewBox: '0 0 ' + w + ' ' + h, class: 'svg-responsive', role: 'img', 'aria-label': cfg.title || 'Matrix chart' });
    svg.appendChild(el('rect', { x: padL, y: padT, width: plotW, height: plotH, rx: 12, fill: '#F7F8EA', stroke: '#C5C9AC' }));

    var midX = padL + plotW / 2;
    var midY = padT + plotH / 2;
    svg.appendChild(el('line', { x1: midX, y1: padT, x2: midX, y2: padT + plotH, stroke: '#C5C9AC', 'stroke-dasharray': '4 4' }));
    svg.appendChild(el('line', { x1: padL, y1: midY, x2: padL + plotW, y2: midY, stroke: '#C5C9AC', 'stroke-dasharray': '4 4' }));

    // Quadrant labels
    svg.appendChild(el('text', { x: padL + plotW - 10, y: padT + 18, 'text-anchor': 'end', class: 'svg-axis-label', opacity: '0.75' }, 'Manage Closely'));
    svg.appendChild(el('text', { x: padL + 10, y: padT + 18, class: 'svg-axis-label', opacity: '0.75' }, 'Keep Satisfied'));
    svg.appendChild(el('text', { x: padL + plotW - 10, y: padT + plotH - 10, 'text-anchor': 'end', class: 'svg-axis-label', opacity: '0.75' }, 'Keep Informed'));
    svg.appendChild(el('text', { x: padL + 10, y: padT + plotH - 10, class: 'svg-axis-label', opacity: '0.75' }, 'Monitor'));

    // Axes labels
    svg.appendChild(el('text', { x: padL + plotW / 2, y: h - 10, 'text-anchor': 'middle', class: 'svg-axis-label' }, cfg.xLabel || 'Interest'));
    svg.appendChild(el('text', { x: 16, y: padT + plotH / 2, 'text-anchor': 'middle', class: 'svg-axis-label', transform: 'rotate(-90 16 ' + (padT + plotH / 2) + ')' }, cfg.yLabel || 'Power'));

    // Inspector panel
    var inspector = document.createElement('div');
    inspector.className = 'scatter-inspector';
    var detailBox = document.createElement('div');
    var listBox = document.createElement('div');
    listBox.className = 'scatter-list';
    inspector.appendChild(detailBox);
    inspector.appendChild(listBox);

    var nodeGroups = [];
    var listBtns = [];

    function selectPoint(idx) {
      var p = pts[idx];
      if (!p) return;
      nodeGroups.forEach(function (g, i) {
        g.style.opacity = i === idx ? '1' : '0.45';
        g.setAttribute('aria-pressed', i === idx ? 'true' : 'false');
        var c = g.querySelector('circle');
        if (c) c.setAttribute('r', i === idx ? '13.5' : '11');
      });
      listBtns.forEach(function (b, i) {
        b.classList.toggle('is-selected', i === idx);
        b.setAttribute('aria-pressed', i === idx ? 'true' : 'false');
      });
      detailBox.innerHTML =
        '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">' +
        '<span class="pill pill-sage">Rank #' + (p.rank || (idx + 1)) + '</span>' +
        '<span class="pill tabular-nums">Power ' + p.y + ' • Interest ' + p.x + '</span>' +
        '</div>' +
        '<strong style="display:block;font-size:0.95rem;color:#1A1D10;margin-bottom:4px;">' + p.label + '</strong>' +
        '<p style="margin:0;font-size:0.8rem;color:#454933;line-height:1.45;">' +
        (p.type ? '<strong>' + p.type + '</strong> • ' : '') +
        (p.tier ? p.tier + ' — ' : '') +
        (p.strategy || '') +
        '</p>';
    }

    // Compute initial positions inside safe inner plot area (clear of quadrant labels)
    var xMin = padL + 22;
    var xMax = padL + plotW - 22;
    var yMin = padT + 42;
    var yMax = padT + plotH - 36;
    var placed = pts.map(function (p) {
      return {
        x: xMin + ((Number(p.x || 0) / maxX) * (xMax - xMin)),
        y: yMax - ((Number(p.y || 0) / maxY) * (yMax - yMin))
      };
    });

    // Multi-pass repulsive relaxation so numbered circles never collide with each other or quadrant labels
    var minDist = 30;
    for (var iter = 0; iter < 50; iter++) {
      for (var a = 0; a < placed.length; a++) {
        for (var bIdx = a + 1; bIdx < placed.length; bIdx++) {
          var dx = placed[bIdx].x - placed[a].x;
          var dy = placed[bIdx].y - placed[a].y;
          var dist = Math.hypot(dx, dy);
          if (dist < minDist) {
            if (dist < 0.01) {
              var angle = ((a + bIdx) * 1.37) % (Math.PI * 2);
              dx = Math.cos(angle);
              dy = Math.sin(angle);
              dist = 1;
            }
            var push = (minDist - dist) / 2 + 0.5;
            var ux = dx / dist;
            var uy = dy / dist;
            placed[a].x -= ux * push;
            placed[a].y -= uy * push;
            placed[bIdx].x += ux * push;
            placed[bIdx].y += uy * push;
          }
        }
      }
      for (var k = 0; k < placed.length; k++) {
        placed[k].x = Math.max(xMin, Math.min(xMax, placed[k].x));
        placed[k].y = Math.max(yMin, Math.min(yMax, placed[k].y));
      }
    }

    pts.forEach(function (p, idx) {
      var px = placed[idx].x;
      var py = placed[idx].y;

      var g = el('g', {
        class: 'svg-interactive-node',
        tabindex: '0',
        role: 'button',
        'aria-label': 'Rank ' + (p.rank || (idx + 1)) + ': ' + p.label,
        'aria-pressed': 'false'
      });
      var fill = PALETTE[idx % PALETTE.length];
      g.appendChild(el('circle', { cx: px, cy: py, r: 11, fill: fill, stroke: '#FFFFFF', 'stroke-width': '2.5' }));
      g.appendChild(el('text', { x: px, y: py + 3.8, 'text-anchor': 'middle', fill: '#FFFFFF', 'font-size': '10', 'font-weight': '700' }, String(p.rank || (idx + 1))));
      g.addEventListener('mouseenter', function (e) { showTooltip(e, '#' + (p.rank || (idx + 1)) + ' ' + p.label, 'Power: ' + p.y + ' • Interest: ' + p.x); });
      g.addEventListener('mousemove', moveTooltip);
      g.addEventListener('mouseleave', hideTooltip);
      g.addEventListener('blur', hideTooltip);
      g.addEventListener('click', function () { selectPoint(idx); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectPoint(idx); } });
      svg.appendChild(g);
      nodeGroups.push(g);

      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'scatter-list-btn';
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML =
        '<span><strong style="color:#3F4C00;">#' + (p.rank || (idx + 1)) + '</strong> ' + p.label + '</span>' +
        '<span class="tabular-nums" style="color:#595E64;white-space:nowrap;">P:' + p.y + ' / I:' + p.x + '</span>';
      b.addEventListener('click', function () { selectPoint(idx); });
      listBox.appendChild(b);
      listBtns.push(b);
    });

    layout.appendChild(svg);
    layout.appendChild(inspector);
    host.appendChild(layout);
    if (pts.length) selectPoint(0);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var nodes = document.querySelectorAll('[data-chart]');
    nodes.forEach(function (node) {
      try {
        var cfg = JSON.parse(node.getAttribute('data-config') || '{}');
        var kind = node.getAttribute('data-chart');
        node.innerHTML = '';
        if (kind === 'donut') renderDonut(node, cfg);
        else if (kind === 'hbar') renderHBar(node, cfg);
        else if (kind === 'gantt') renderGantt(node, cfg);
        else if (kind === 'scatter') renderScatter(node, cfg);
      } catch (err) {
        // Ignore malformed chart payload
      }
    });
  });
})();
