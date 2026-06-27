// ponytail: single content script handles detect + fill
// sends messages to background for storage; popup communicates via background

(function () {
  const SUPPORTED = 'input, textarea, select';

  // ponytail: detect rich text editors (CKEditor, Quill, TinyMCE, generic contenteditable)
  function getRichTextEditors() {
    const editors = [];
    const seen = new Set();

    // CKEditor pattern: hidden textarea + contenteditable div
    document.querySelectorAll('.ck-editor').forEach((ck) => {
      const editable = ck.querySelector('[contenteditable="true"]');
      const textarea = ck.querySelector('textarea');
      if (!editable) return;
      const selector = textarea?.id
        ? `textarea[id="${textarea.id}"]`
        : buildSelector(editable);
      if (!selector || seen.has(selector)) return;
      seen.add(selector);
      editors.push({
        selector,
        type: 'richtext',
        value: textarea ? textarea.value : editable.innerHTML,
        label: getLabelText(editable),
        name: textarea?.id || editable.id || '',
        id: textarea?.id || '',
      });
    });

    // Generic contenteditable (not inside ck-editor, already handled above)
    document.querySelectorAll('[contenteditable="true"]').forEach((el) => {
      if (el.closest('.ck-editor')) return;
      const selector = buildSelector(el);
      if (!selector || seen.has(selector)) return;
      seen.add(selector);
      editors.push({
        selector,
        type: 'richtext',
        value: el.innerHTML,
        label: getLabelText(el),
        name: el.id || el.className || '',
        id: el.id || '',
      });
    });

    return editors;
  }

  function getFields() {
    const fields = [];
    document.querySelectorAll(SUPPORTED).forEach((el) => {
      if (el.type === 'hidden') return;
      const selector = buildSelector(el);
      if (!selector) return;

      let value;
      if (el.type === 'checkbox' || el.type === 'radio') {
        value = el.checked;
      } else if (el.tagName === 'SELECT') {
        value = Array.from(el.selectedOptions).map((o) => o.value);
      } else {
        value = el.value;
      }

      fields.push({
        selector,
        type: el.type || el.tagName.toLowerCase(),
        value,
        label: getLabelText(el),
        placeholder: el.placeholder || '',
        name: el.name || '',
        id: el.id || '',
      });
    });
    return fields.concat(getRichTextEditors());
  }

  function buildSelector(el) {
    if (el.id) return `[id="${CSS.escape(el.id)}"]`;
    // ponytail: contenteditable divs — use class-based selector
    if (el.getAttribute('contenteditable') === 'true') {
      if (el.className) {
        const cls = el.className.split(/\s+/).map(c => '.' + CSS.escape(c)).join('');
        return `${el.tagName.toLowerCase()}${cls}[contenteditable="true"]`;
      }
      return `${el.tagName.toLowerCase()}[contenteditable="true"]`;
    }
    if (el.name) {
      const tag = el.tagName.toLowerCase();
      const type = el.type ? `[type="${el.type}"]` : '';
      return `${tag}${type}[name="${CSS.escape(el.name)}"]`;
    }
    const tag = el.tagName.toLowerCase();
    const type = el.type ? `[type="${el.type}"]` : '';
    const candidates = document.querySelectorAll(`${tag}${type}`);
    const idx = Array.from(candidates).indexOf(el);
    return `${tag}${type}:nth-of-type(${idx + 1})`;
  }

  function getLabelText(el) {
    // try <label for="id">
    if (el.id) {
      const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (label) return label.textContent.trim();
    }
    // try parent <label>
    const parent = el.closest('label');
    if (parent) return parent.textContent.trim();
    return '';
  }

  function fillFields(fields) {
    fields.forEach(({ selector, value, type }) => {
      const el = document.querySelector(selector);
      if (!el) return;

      if (type === 'richtext') {
        // CKEditor: update both textarea and contenteditable
        const textarea = document.querySelector(selector);
        if (textarea?.tagName === 'TEXTAREA') {
          textarea.value = value;
          textarea.dispatchEvent(new Event('input', { bubbles: true }));
          const ck = textarea.closest('.ck-editor');
          const editable = ck?.querySelector('[contenteditable="true"]');
          if (editable) editable.innerHTML = value;
        } else {
          el.innerHTML = value;
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }
        return;
      }

      if (type === 'checkbox' || type === 'radio') {
        el.checked = !!value;
      } else if (el.tagName === 'SELECT' && Array.isArray(value)) {
        Array.from(el.options).forEach((o) => {
          o.selected = value.includes(o.value);
        });
      } else {
        // ponytail: use native setter to bypass framework value traps
        const nativeSetter = Object.getOwnPropertyDescriptor(
          el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype,
          'value'
        )?.set;
        if (nativeSetter) {
          nativeSetter.call(el, value);
        } else {
          el.value = value;
        }
      }

      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  // listen for messages from background (routed from popup)
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.action === 'detectFields') {
      sendResponse({ fields: getFields() });
    }
    if (msg.action === 'fillForm') {
      fillFields(msg.fields);
      sendResponse({ ok: true });
    }
  });
})();
