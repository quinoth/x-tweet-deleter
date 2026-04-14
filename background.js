// Background service worker for X-Tweet Deleter

chrome.runtime.onInstalled.addListener(() => {
  console.log('X-Tweet Deleter: Installed');
});

// We could add logic here to keep the content script alive or handle
// notifications when the process is finished.
