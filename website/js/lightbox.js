/* ==========================================================================
   Light-Mode Image Lightbox for Extracted Source Visuals
   ========================================================================== */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var triggers = document.querySelectorAll('[data-lightbox]');
    if (!triggers.length) return;

    var modal = document.createElement('div');
    modal.className = 'lightbox-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'lightbox-title');
    modal.innerHTML =
      '<div class="lightbox-dialog">' +
      '  <div class="lightbox-header">' +
      '    <strong id="lightbox-title" style="color:#1A1D10;font-size:0.95rem;">Visual Preview</strong>' +
      '    <button type="button" class="btn btn-ghost" data-lightbox-close>Close (Esc)</button>' +
      '  </div>' +
      '  <div class="lightbox-body">' +
      '    <img id="lightbox-img" src="" alt="">' +
      '    <p id="lightbox-caption" class="visual-caption" style="margin-top:0.75rem;"></p>' +
      '  </div>' +
      '</div>';
    document.body.appendChild(modal);

    var imgEl = modal.querySelector('#lightbox-img');
    var capEl = modal.querySelector('#lightbox-caption');
    var titleEl = modal.querySelector('#lightbox-title');
    var closeBtn = modal.querySelector('[data-lightbox-close]');
    var lastFocus = null;

    function openModal(src, alt, caption) {
      lastFocus = document.activeElement;
      imgEl.src = src;
      imgEl.alt = alt || '';
      titleEl.textContent = alt || 'Document Visual';
      capEl.textContent = caption || '';
      modal.classList.add('is-open');
      document.body.classList.add('modal-open');
      closeBtn.focus();
    }

    function closeModal() {
      modal.classList.remove('is-open');
      document.body.classList.remove('modal-open');
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    }

    triggers.forEach(function (img) {
      if (!img.hasAttribute('tabindex')) img.setAttribute('tabindex', '0');
      if (!img.hasAttribute('role')) img.setAttribute('role', 'button');
      img.addEventListener('click', function () {
        openModal(img.getAttribute('src'), img.getAttribute('alt'), img.getAttribute('data-caption') || '');
      });
      img.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openModal(img.getAttribute('src'), img.getAttribute('alt'), img.getAttribute('data-caption') || '');
        }
      });
    });

    closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (!modal.classList.contains('is-open')) return;
      if (e.key === 'Escape') {
        closeModal();
        return;
      }
      // Focus trap inside modal dialog
      if (e.key === 'Tab') {
        var focusables = Array.prototype.slice.call(
          modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
        );
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  });
})();
