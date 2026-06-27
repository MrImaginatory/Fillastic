// ponytail: background is just a message router between popup and content script
// could be removed if popup used chrome.scripting directly, but this keeps popup clean

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'getProfiles') {
    chrome.storage.local.get('profiles', (data) => sendResponse(data.profiles || {}));
    return true;
  }
  if (msg.action === 'saveProfile') {
    chrome.storage.local.get('profiles', (data) => {
      const profiles = data.profiles || {};
      profiles[msg.name] = msg.fields;
      chrome.storage.local.set({ profiles }, () => sendResponse({ ok: true }));
    });
    return true;
  }
  if (msg.action === 'deleteProfile') {
    chrome.storage.local.get('profiles', (data) => {
      const profiles = data.profiles || {};
      delete profiles[msg.name];
      chrome.storage.local.set({ profiles }, () => sendResponse({ ok: true }));
    });
    return true;
  }
});
