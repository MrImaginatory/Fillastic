const profilesEl = document.getElementById('profiles');
const nameEl = document.getElementById('profileName');
const statusEl = document.getElementById('status');
const saveBtn = document.getElementById('save');
const fillBtn = document.getElementById('fill');
const updateBtn = document.getElementById('update');
const deleteBtn = document.getElementById('delete');
const renameBtn = document.getElementById('renameBtn');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importFile = document.getElementById('importFile');

// --- Theme toggle ---

(function initTheme() {
  const toggle = document.getElementById('themeToggle');
  const sun = toggle.querySelector('.icon-sun');
  const moon = toggle.querySelector('.icon-moon');

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    sun.style.display = theme === 'dark' ? '' : 'none';
    moon.style.display = theme === 'light' ? '' : 'none';
    try { chrome.storage.local.set({ theme }); } catch (e) {}
  }

  toggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  try {
    chrome.storage.local.get('theme', (d) => {
      if (d && d.theme) applyTheme(d.theme);
    });
  } catch (e) {}
})();

// --- Tab switching ---

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`screen-${tab.dataset.tab}`).classList.add('active');
    if (tab.dataset.tab === 'fill') loadProfiles();
  });
});

// --- Helpers ---

function status(msg) {
  statusEl.textContent = msg;
  setTimeout(() => { statusEl.textContent = ''; }, 3000);
}

async function getTabId() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.id;
}

async function detectFields() {
  const tabId = await getTabId();
  if (!tabId) return [];
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => {
      const fields = [];
      document.querySelectorAll('input, textarea, select').forEach((el) => {
        if (el.type === 'hidden') return;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        if (el.offsetParent === null) return;
        if (!el.id && !el.name) return;
        let selector;
        if (el.id) selector = `[id="${CSS.escape(el.id)}"]`;
        else selector = `${el.tagName.toLowerCase()}[name="${CSS.escape(el.name)}"]`;
        let value;
        if (el.type === 'checkbox' || el.type === 'radio') value = el.checked;
        else if (el.tagName === 'SELECT') value = Array.from(el.selectedOptions).map(o => o.value);
        else value = el.value;
        fields.push({ selector, type: el.type || el.tagName.toLowerCase(), value });
      });
      document.querySelectorAll('.ck-editor').forEach(ck => {
        const editable = ck.querySelector('[contenteditable="true"]');
        const textarea = ck.querySelector('textarea');
        if (editable) {
          fields.push({
            selector: textarea?.id ? `textarea[id="${textarea.id}"]` : null,
            type: 'richtext',
            value: textarea ? textarea.value : editable.innerHTML
          });
        }
      });
      return fields;
    },
  });
  return results?.[0]?.result || [];
}

async function fillFields(fields) {
  const tabId = await getTabId();
  if (!tabId) return false;
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    func: (fields) => {
      fields.forEach(({ selector, value, type }) => {
        if (!selector) return;
        const el = document.querySelector(selector);
        if (!el) return;
        if (type === 'richtext') {
          if (el.tagName === 'TEXTAREA') {
            el.value = value;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            const ck = el.closest('.ck-editor');
            const editable = ck?.querySelector('[contenteditable="true"]');
            if (editable) editable.innerHTML = value;
          } else {
            el.innerHTML = value;
            el.dispatchEvent(new Event('input', { bubbles: true }));
          }
          return;
        }
        if (type === 'checkbox' || type === 'radio') el.checked = !!value;
        else if (el.tagName === 'SELECT' && Array.isArray(value)) {
          Array.from(el.options).forEach(o => { o.selected = value.includes(o.value); });
        } else {
          const setter = Object.getOwnPropertyDescriptor(
            el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value'
          )?.set;
          if (setter) setter.call(el, value); else el.value = value;
        }
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      });
      return true;
    },
    args: [fields],
  });
  return results?.[0]?.result || false;
}

// --- Profiles ---

function loadProfiles() {
  chrome.runtime.sendMessage({ action: 'getProfiles' }, (data) => {
    profilesEl.innerHTML = '';
    Object.keys(data || {}).sort().forEach((name) => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      profilesEl.appendChild(opt);
    });
  });
}

// --- Export / Import ---

exportBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: 'getProfiles' }, (data) => {
    const profiles = data || {};
    const count = Object.keys(profiles).length;
    if (!count) return status('Nothing to export');
    const blob = new Blob([JSON.stringify(profiles, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `form-filler-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    status(`Exported ${count} profiles`);
  });
});

importBtn.addEventListener('click', () => importFile.click());

importFile.addEventListener('change', () => {
  const file = importFile.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);
      if (typeof imported !== 'object' || Array.isArray(imported)) throw new Error();
      chrome.runtime.sendMessage({ action: 'getProfiles' }, (existing) => {
        const merged = { ...(existing || {}), ...imported };
        let count = 0;
        const saveNext = (names) => {
          if (!names.length) {
            loadProfiles();
            status(`Imported ${count} profiles`);
            importFile.value = '';
            return;
          }
          const name = names.shift();
          chrome.runtime.sendMessage({ action: 'saveProfile', name, fields: merged[name] }, () => {
            count++;
            saveNext(names);
          });
        };
        saveNext(Object.keys(imported));
      });
    } catch {
      status('Invalid JSON file');
      importFile.value = '';
    }
  };
  reader.readAsText(file);
});

// --- Save screen actions ---

saveBtn.addEventListener('click', async () => {
  const name = nameEl.value.trim();
  if (!name) return status('Enter a profile name');
  const fields = await detectFields();
  if (!fields.length) return status('No form fields found');
  chrome.runtime.sendMessage({ action: 'saveProfile', name, fields }, () => {
    status(`Saved "${name}" (${fields.length} fields)`);
    nameEl.value = '';
    loadProfiles();
  });
});

updateBtn.addEventListener('click', async () => {
  const name = profilesEl.value;
  if (!name) return status('Select a profile on Fill tab first');
  const fields = await detectFields();
  if (!fields.length) return status('No form fields found');
  chrome.runtime.sendMessage({ action: 'saveProfile', name, fields }, () => {
    status(`Updated "${name}"`);
  });
});

// --- Fill screen actions ---

fillBtn.addEventListener('click', async () => {
  const name = profilesEl.value;
  if (!name) return status('Select a profile');
  chrome.runtime.sendMessage({ action: 'getProfiles' }, async (data) => {
    const fields = data[name];
    if (!fields) return status('Profile not found');
    const ok = await fillFields(fields);
    status(ok ? `Filled ${fields.length} fields` : 'Fill failed');
  });
});

deleteBtn.addEventListener('click', () => {
  const name = profilesEl.value;
  if (!name) return status('Select a profile');
  chrome.runtime.sendMessage({ action: 'deleteProfile', name }, () => {
    status(`Deleted "${name}"`);
    loadProfiles();
  });
});

renameBtn.addEventListener('click', () => {
  const oldName = profilesEl.value;
  if (!oldName) return status('Select a profile');
  const newName = prompt('Rename to:', oldName);
  if (!newName || newName === oldName) return;
  chrome.runtime.sendMessage({ action: 'getProfiles' }, (data) => {
    const fields = data[oldName];
    if (!fields) return status('Profile not found');
    chrome.runtime.sendMessage({ action: 'deleteProfile', name: oldName }, () => {
      chrome.runtime.sendMessage({ action: 'saveProfile', name: newName, fields }, () => {
        status(`Renamed to "${newName}"`);
        loadProfiles();
      });
    });
  });
});

loadProfiles();
