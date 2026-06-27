'use strict';

// Cross-browser API alias. Firefox: `browser` (Promise-based).
// Chrome / Edge: `chrome` (Promise-returning under MV3).
const ext = (typeof browser !== 'undefined' && browser.runtime)
  ? browser
  : chrome;

ext.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') {
    ext.storage.sync.set({
      role: 'Student ITO CSR Technical Consultant at BYU-Hawaii',
      tone: 'all',
    });
    console.log('[BYUH ITO AI] Extension installed.');
  }
});

ext.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'ping') {
    sendResponse('pong');
    return true; // Chrome MV3 needs `true` to keep the channel open
  }
});
