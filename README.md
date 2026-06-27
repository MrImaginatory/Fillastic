<div align="center">

<img src="icons/icon16.svg" width="80" alt="Fillastic Logo">

# Fillastic

**A Chrome extension that saves and fills form data instantly for developers, testers, and anyone tired of repetitive typing.**

[![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-blue?logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-green)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![GitHub](https://img.shields.io/badge/GitHub-181717?logo=github&logoColor=white)](https://github.com/MrImaginatory/Fillastic)
[![License](https://img.shields.io/badge/License-MIT-yellow)](LICENSE)

</div>

---

## Why Fillastic?

As a developer or QA engineer, you fill the same forms over and over while testing — registration flows, product entries, checkout pages, admin panels. It's tedious, error-prone, and wastes hours every week.

**Fillastic** lets you save any form as a named profile with one click, then refill it instantly whenever you need it. No more copy-pasting. No more typos. No more forgetting which test data you used.

## Features

- **Auto-Detect Fields** — Automatically finds all form inputs, textareas, selects, checkboxes, radio buttons, and rich text editors (CKEditor, Quill, TinyMCE)
- **Save Profiles** — Save current form state as a named profile (e.g., "Test User 1", "Admin Account", "Product Form")
- **One-Click Fill** — Select a profile and fill every matching field instantly
- **Framework Compatible** — Works with React, Vue, Angular, and vanilla JS forms by triggering native `input` and `change` events
- **Update Profiles** — Overwrite an existing profile with the latest form values
- **Rename & Delete** — Full profile management from the popup
- **Import/Export** — Export all profiles as JSON, import them on another machine or share with your team
- **Dark & Light Mode** — Toggle between themes, persisted across sessions
- **Local Storage Only** — All data stays on your device. No cloud, no servers, no tracking

## Supported Field Types

| Type | Detected | Fillable |
|------|----------|----------|
| Text inputs | Yes | Yes |
| Textareas | Yes | Yes |
| Password fields | Yes | Yes |
| Email inputs | Yes | Yes |
| Number inputs | Yes | Yes |
| Date/time inputs | Yes | Yes |
| Checkboxes | Yes | Yes |
| Radio buttons | Yes | Yes |
| Select dropdowns | Yes | Yes |
| Multi-select | Yes | Yes |
| Rich text editors | Yes | Yes |

## Installation

### From Source (Developer Mode)

1. Clone this repository:
   ```bash
   git clone https://github.com/MrImaginatory/Fillastic.git
   ```

2. Open Chrome and navigate to `chrome://extensions`

3. Enable **Developer mode** (toggle in top-right)

4. Click **Load unpacked** and select the `Fillastic` directory

5. The Fillastic icon appears in your toolbar

### From Chrome Web Store

*Coming soon*

## Usage

### Save a Form

1. Navigate to any page with a form
2. Open the form (click buttons, expand modals, etc.)
3. Fill in the fields with your test data
4. Click the **Fillastic** icon in the toolbar
5. On the **Save** tab, enter a profile name
6. Click **Save Current Form**

### Fill a Form

1. Navigate to a page with the same (or similar) form
2. Click the **Fillastic** icon
3. Switch to the **Fill** tab
4. Select your saved profile
5. Click **Fill Form**

### Import/Export

- **Export**: Click **Export** to download all profiles as a dated JSON file
- **Import**: Click **Import** to upload a JSON file (merges with existing profiles)

## Architecture

```
Fillastic/
├── manifest.json       # Extension config (Manifest V3)
├── popup.html          # UI with Save/Fill tabs, dark/light mode
├── popup.js            # Tab logic, profile CRUD, import/export
├── background.js       # Message router + chrome.storage handler
├── content.js          # Field detection & fill logic (injected on demand)
└── icons/              # Extension icons (SVG + PNG)
```

**Data flow:**

```
Popup UI
   ↓ chrome.tabs.query + chrome.scripting.executeScript
Active Tab (content script injected)
   ↓ detect/fill DOM fields
chrome.storage.local
   ↑ chrome.runtime.sendMessage
Background Service Worker
```

## How Field Matching Works

Fields are matched using a priority system:

1. **`id` attribute** — `[id="product_name"]` (most reliable)
2. **`name` attribute** — `input[name="email"]`
3. **Tag + type + index** — `input[type="text"]:nth-of-type(3)` (fallback)

This means profiles work even if fields are reordered, as long as their `id` or `name` attributes stay the same.

## Supported Browsers

| Browser | Status |
|---------|--------|
| Chrome 120+ | Supported |
| Edge (Chromium) | Supported |
| Brave | Supported |
| Firefox | Not yet |
| Safari | Not yet |

## Permissions

| Permission | Why |
|-----------|-----|
| `storage` | Save profiles locally via `chrome.storage.local` |
| `activeTab` | Access the current tab to detect/fill form fields |
| `scripting` | Inject detection and fill logic into the active page |

**No data leaves your browser.** No `webRequest`, no `host_permissions`, no network access beyond what the browser itself does.

## Privacy

Fillastic is built with privacy as a core principle:

- **100% local** — All data is stored in `chrome.storage.local` on your device
- **No analytics** — No tracking, no telemetry, no usage data collection
- **No servers** — No backend, no cloud storage, no third-party services
- **No network requests** — The extension never contacts any external server
- **Minimal permissions** — Only requests what it needs to function

## Development

### Prerequisites

- Google Chrome (or Chromium-based browser)
- Basic text editor

### Setup

1. Clone the repo
2. Load as unpacked extension in `chrome://extensions`
3. Make changes to the source files
4. Click the refresh icon on the extension card in `chrome://extensions`
5. Test on any webpage with forms

### File Overview

| File | Purpose | Lines |
|------|---------|-------|
| `manifest.json` | Extension metadata and permissions | ~27 |
| `popup.html` | UI layout with dual-tab design | ~300 |
| `popup.js` | Profile management, import/export, tab switching | ~250 |
| `background.js` | Storage message handler | ~25 |
| `content.js` | DOM field detection and fill injection | ~140 |

## Roadmap

- [ ] Cloud sync across devices
- [ ] Auto-fill on page load
- [ ] Keyboard shortcuts
- [ ] Random data generator for testing
- [ ] Regex-based field matching
- [ ] Firefox support
- [ ] Team profile sharing

## License

MIT License. See [LICENSE](LICENSE) for details.

---

<div align="center">

Built for developers who value their time.

</div>
