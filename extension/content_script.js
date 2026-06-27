'use strict';

// 1. Declare and assign 'ext' first. 
var ext = (typeof browser !== 'undefined' && browser.runtime) 
  ? browser 
  : chrome;

// 2. Define the default hotkey state
let activeHotkey = { ctrl: true, shift: true, alt: false, key: 'Y' }; 

// Helper function to parse the string into your object
function updateHotkeyState(rawString) {
    if (!rawString) return;
    activeHotkey = {
        ctrl:  rawString.includes('Ctrl'),
        shift: rawString.includes('Shift'),
        alt:   rawString.includes('Alt'),
        key:   rawString.split('+').pop().toUpperCase()
    };
    console.log('[BYUH AI] Hotkey state is now:', activeHotkey);
}

// 3. Load the hotkey when the page first opens
ext.storage.sync.get(['customHotkey']).then((d) => {
    if (d.customHotkey) {
        updateHotkeyState(d.customHotkey);
    }
});

// 4. LIVE UPDATER: Listen for changes from the popup.js in real-time!
ext.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'sync' && changes.customHotkey) {
        console.log('[BYUH AI] New hotkey detected from popup!');
        updateHotkeyState(changes.customHotkey.newValue);
    }
});

// ═══════════════════════════════════════════════════════════════
//  CONSTANTS
// ═══════════════════════════════════════════════════════════════
const BACKEND_URL = 'https://byuh-ai.triplejitservices.online';

const SHADOW_CSS = `
  #trigger-btn {
    pointer-events: auto;
    position: fixed;
    bottom: 30px;        /* Tucked closer to the edge */
    right: 30px;         /* Tucked closer to the edge */
    width: 48px;         /* Reduced from 80px */
    height: 48px;        /* Reduced from 80px */
    background: red;
    color: white;
    border: none;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;     /* Scaled down text to match */
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-weight: 700;
    cursor: pointer;
    box-shadow: 0 4px 12px rgba(255, 0, 0, 0.5); /* Cleaner shadow mapping */
    z-index: 2147483647;
    transition: transform 0.15s ease;
    line-height: 1;
  }
  #trigger-btn:hover:not(:disabled) { transform: scale(1.1); }
  #trigger-btn:disabled { opacity: 0.7; cursor: not-allowed; transform: none; }

  #expound-btn {
    pointer-events: auto;
    position: fixed;
    background: red;
    color: white;
    border: none;
    border-radius: 20px;
    padding: 9px 18px;
    font-size: 13px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-weight: 700;
    cursor: pointer;
    display: none;
    box-shadow: 0 0 16px rgba(255, 0, 0, 0.7);
    z-index: 2147483647;
    white-space: nowrap;
  }
  #expound-btn:hover:not(:disabled) { filter: brightness(1.15); }
  #expound-btn:disabled { opacity: 0.7; cursor: not-allowed; }

  #popup {
    pointer-events: auto;
    position: fixed;
    z-index: 2147483647;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 540px;
    max-height: 80vh;
    overflow-y: auto;
    background: #fff;
    border: 4px solid red;
    border-radius: 12px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.55);
    display: none;
    flex-direction: column;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  }

  .head {
    background: #1e3a5f; padding: 14px 18px;
    border-radius: 8px 8px 0 0;
    display: flex; justify-content: space-between;
    align-items: flex-start; flex-shrink: 0;
    cursor: move; 
  }
  .head-meta  { display: flex; flex-direction: column; }
  .head-title { color: #fff; font-size: 14px; font-weight: 700; margin: 0; }
  .head-sub   { color: #93c5fd; font-size: 11px; margin-top: 4px; }
  .close-btn  {
    background: none; border: none; color: #fff;
    font-size: 22px; line-height: 1; cursor: pointer;
    opacity: .7; padding: 0; font-family: inherit;
  }
  .close-btn:hover { opacity: 1; }

  .tabs {
    display: flex; padding: 10px 18px 0;
    background: #f0f4f8; gap: 4px;
    border-bottom: 2px solid #e2e8f0; flex-shrink: 0;
  }
  .tab {
    padding: 6px 14px; font-size: 12px; font-weight: 600;
    border: none; background: transparent; cursor: pointer;
    color: #64748b; border-radius: 6px 6px 0 0;
    border-bottom: 3px solid transparent; margin-bottom: -2px;
    font-family: inherit;
  }
  .tab.active { color: #1e3a5f; background: #fff; border-color: #1e3a5f; }

  textarea {
    display: block; width: 100%;
    padding: 14px 18px; font-size: 13px; line-height: 1.65;
    color: #111827; border: none; resize: vertical;
    min-height: 130px; outline: none; background: #fff;
    font-family: inherit; box-sizing: border-box;
  }

  .loading {
    padding: 32px; text-align: center;
    color: #4b5563; font-size: 13px; font-family: inherit;
  }
  .spinner {
    display: block; width: 26px; height: 26px;
    border: 3px solid #fca5a5; border-top-color: red;
    border-radius: 50%; animation: spin .7s linear infinite;
    margin: 0 auto 12px;
  }
  .btn-spinner {
    display: inline-block; width: 22px; height: 22px;
    border: 3px solid rgba(255,255,255,0.35); border-top-color: #fff;
    border-radius: 50%; animation: spin .7s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }

  .error {
    padding: 16px; color: #dc2626; font-size: 13px;
    text-align: center; font-family: inherit;
  }

  .actions {
    display: flex; gap: 10px; justify-content: flex-end;
    padding: 12px 18px; border-top: 1px solid #e5e7eb;
    background: #f8fafc; border-radius: 0 0 8px 8px; flex-shrink: 0;
  }
  .insert-btn {
    background: #1e3a5f; color: #fff; border: none;
    border-radius: 7px; padding: 8px 20px; font-size: 13px;
    font-weight: 700; cursor: pointer; font-family: inherit;
  }
  .insert-btn:hover    { background: #162d4a; }
  .insert-btn:disabled { background: #94a3b8; cursor: wait; }
  .dismiss-btn {
    background: transparent; color: #64748b;
    border: 1px solid #cbd5e1; border-radius: 7px;
    padding: 8px 16px; font-size: 13px;
    cursor: pointer; font-family: inherit;
  }
  .dismiss-btn:hover { background: #f1f5f9; }

  .toast {
    pointer-events: none;
    position: fixed;
    bottom: 50px;
    left: 50%;
    transform: translateX(-50%) translateY(20px);
    background: #1e3a5f;
    color: #fff;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-size: 14px;
    font-weight: 600;
    padding: 12px 24px;
    border-radius: 999px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
    opacity: 0;
    transition: opacity .2s ease, transform .2s ease;
    z-index: 2147483647;
    white-space: nowrap;
  }
  .toast.show {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }

  textarea.draft-mode {
    color: #dc3545 !important; /* Bootstrap-grade Red */
  }
`;

// ═══════════════════════════════════════════════════════════════
//  MUTABLE STATE  (each frame gets its own copy of this script)
// ═══════════════════════════════════════════════════════════════
let userRole            = 'Student ITO CSR Technical Consultant at BYU-Hawaii';
let tonePref            = 'all';
let ticketCtx           = { ticketId: null, title: null };
let ckIframe            = null;   // cached for expound-button positioning only
let currentMode         = 'full';
let currentSignature    = '';
let activeVariations    = [];
let activeTabIdx        = 0;
let selectedText        = '';
let savedSelectionRange = null;

// ── Parent-frame state ────────────────────────────────────────
// contentWindow of the iframe that sent EDITOR_READY — lets us
// target it directly instead of blasting every iframe.
let liveEditorSource    = null;
let pendingDraftResolve = null;
let pendingDraftReject  = null;

// Parent-side handoff for the recursive same-origin DOM fallback.
// When tryDirectDomFallback finds the editable body, it stashes the
// exact text node + its containing window so the Insert click can
// mutate it in place — no postMessage round-trip needed.
let parentSideTargetNode   = null;
let parentSideTargetWindow = null;

// Active GET_AI_DRAFT request ID. Set fresh on every Red AI click
// using Date.now(); used by the parent to discard SEND_AI_DRAFT
// responses from a previous click (stale ticket navigation) or
// responses that took more than REQUEST_TTL_MS to come back.
let activeRequestId            = 0;
const REQUEST_TTL_MS           = 2000;

// Context Guard — last ticket ID we've responded to. Set after
// every successful AI click; checked at the top of every new click
// AND on URL changes detected by the watcher below.
let lastProcessedTicketId      = null;

// Shadow DOM handles
let shadowRoot = null;
let triggerBtn = null;
let expoundBtn = null;
let popup      = null;

// ── Child-frame state ─────────────────────────────────────────
// Set once activateEditorListener fires; used by handleChildMessage.
let childEditorBody = null;

// Cached reference to the text node we targeted during the most recent
// GET_AI_DRAFT. Reused on TDX_AI_INSERT so we hit the *exact same node*
// the user's draft was read from, not whatever winds up first this time.
let cachedDraftNode = null;

// Live-pulse cache. Re-populated 500 ms after every input event so when
// the parent asks for the draft, we already have it sitting in memory
// instead of doing a fresh DOM walk on the click. Holds both the node
// (for surgical injection) and its text (for the postMessage payload).
let lastKnownDraft = { node: null, text: '' };
let pulseTimer     = null;

// ═══════════════════════════════════════════════════════════════
//  BOOT
// ═══════════════════════════════════════════════════════════════
console.log('🛠️ BYUH Helper: Content Script Active |', window.location.href);

// ═══════════════════════════════════════════════════════════════
//  ROUTER
// ═══════════════════════════════════════════════════════════════
if (window === window.top) {
  initParentFrame();
} else {
  initChildFrame();
}

// ╔═══════════════════════════════════════════════════════════╗
// ║  PARENT FRAME                                            ║
// ╚═══════════════════════════════════════════════════════════╝

function initParentFrame() {
  if (!window.location.hostname.includes('teamdynamix.com')) {
    console.log('[BYUH AI Parent] Not a TeamDynamix page — exiting.');
    return;
  }
  console.log('[BYUH AI Parent] ✅ TeamDynamix page detected.');

  ticketCtx = getTicketContext();

  ext.storage.sync.get(['role', 'tone']).then((d) => {
    if (d.role) userRole = d.role;
    if (d.tone) tonePref = d.tone;
    console.log('[BYUH AI Parent] Backend URL:', BACKEND_URL);
  }).catch(() => {});

  initUI();
  startIframePolling();
  listenForParentMessages();
  attachMainPageMouseup();
  attachTypingWatcher();
  installDebugHelper();
  startContextGuard();
}

// ── Context Guard ────────────────────────────────────────────
// TDX is an SPA: navigating between tickets does not reload the
// page, the iframes, or this content script. Without an active
// guard, the extension keeps responding with cached state from
// the previous ticket. We watch the URL on a 500 ms interval and
// fire a full reset whenever the TicketID changes.

// ── Universal ID Hunter ─────────────────────────────────────
// TDX labels the same numeric ID differently depending on ticket
// classification — "Incident ID", "Service Request ID", "Ticket ID",
// "Problem ID", etc. The URL is the most reliable signal, but we
// fall through to DOM scans for cases where the URL hasn't updated
// yet (very early in an SPA nav) or uses a non-standard pattern.

function makePopupDraggable() {
  const header = popup.querySelector('.head');
  let isDragging = false;
  let offsetX, offsetY;

  header.addEventListener('mousedown', (e) => {
    isDragging = true;
    // Calculate distance from top-left of popup
    offsetX = e.clientX - popup.getBoundingClientRect().left;
    offsetY = e.clientY - popup.getBoundingClientRect().top;
    
    // Clear centering transform so we can move it freely
    popup.style.transform = 'none';
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    popup.style.left = (e.clientX - offsetX) + 'px';
    popup.style.top = (e.clientY - offsetY) + 'px';
  });

  document.addEventListener('mouseup', () => {
    isDragging = false;
  });
}

function currentTicketId() {
  // Strategy 1 — URL (most reliable)
  const href = window.location.href;
  const urlMatch =
    href.match(/[?&]TicketID=(\d+)/i) ||
    href.match(/\/Tickets\/(\d+)/i)   ||
    href.match(/\/Update\/(\d+)/i);
  if (urlMatch?.[1]) return urlMatch[1];

  // Strategy 2 — Specific TDX ID selectors
  const selectors = [
    '[data-testid*="ticket-id"]',
    '[data-testid*="incident-id"]',
    '[data-testid*="request-id"]',
    '.tdx-incident-id',
    '.tdx-ticket-id',
    '.tdx-ticket-number',
    '.tdx-incident-number',
    '.tdx-page-header .tdx-id',
    '.ticket-id',
    '.incident-id',
    '.request-id',
  ];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el) {
      const m = (el.textContent || '').match(/\b(\d{7,8})\b/);
      if (m) return m[1];
    }
  }

  // Strategy 3 — Label-prefixed pattern in headers/breadcrumbs
  // Matches "Incident ID 17507293", "Service Request #17507293",
  // "Ticket ID: 17507293", "Problem ID 17507293", etc.
  const labelPattern =
    /(?:incident|service\s*request|ticket|problem)\s*(?:id|#)\s*[:#]?\s*(\d{7,8})/i;
  const headers = document.querySelectorAll(
    'h1, h2, h3, header, .tdx-page-header, .breadcrumb, .breadcrumbs, .tdx-breadcrumbs'
  );
  for (const el of headers) {
    const m = (el.textContent || '').match(labelPattern);
    if (m) return m[1];
  }

  // Strategy 4 — Bare 7-8 digit number in document.title
  // (e.g. "Incident 17507293 - TeamDynamix")
  const titleMatch = document.title.match(/\b(\d{7,8})\b/);
  if (titleMatch) return titleMatch[1];

  // Strategy 5 — Bare 7-8 digit number anywhere in the first
  // visible heading (last resort).
  const firstHeading = document.querySelector('h1');
  if (firstHeading) {
    const m = (firstHeading.textContent || '').match(/\b(\d{7,8})\b/);
    if (m) return m[1];
  }

  return null;
}

// Back-compat alias for any callers that still use the old name.
const currentTicketIdFromUrl = currentTicketId;

function resetForNewTicket(reason) {
  console.log(`[BYUH AI Parent] 🚦 Context Guard reset (${reason}).`);

  // ── Kill the global visibility guard loop instantly ──
  if (window.byuhVisibilityInterval) {
    clearInterval(window.byuhVisibilityInterval);
    window.byuhVisibilityInterval = null;
  }

  // ── Hard purge — all state that could leak between tickets ──
  parentSideTargetNode   = null;
  parentSideTargetWindow = null;
  liveEditorSource       = null;
  currentSignature       = '';
  activeVariations       = [];   // wipe Professional / Technical / Friendly
  activeTabIdx           = 0;
  selectedText           = '';
  savedSelectionRange    = null;
  ticketCtx              = getTicketContext(); // re-read from new URL/DOM

  // ── Visual reset: if a popup is open with stale variations, ──
  //    replace it with a friendly "Ready for the new ticket" state.
  if (popup && popup.style.display !== 'none' && shadowRoot) {
    renderReady(); //
  }

  // ── Force fresh scan: schedule a Direct DOM walk after a small ──
  //    delay so TDX has time to render the new ticket's editor.
  //    This pre-warms parentSideTargetNode/Window for the next click.
  setTimeout(() => {
    try {
      const result = tryDirectDomFallback(); //
      if (result?.draftText) {
        console.log(`[BYUH AI Parent] 🚦 Force-fresh scan pre-warmed (${result.draftText.length} chars).`);
      } else {
        console.log('[BYUH AI Parent] 🚦 Force-fresh scan returned no text — handshake will retry on click.');
      }
    } catch (_) {}
  }, 300);
}
// Visibility Helper Function
let visibilityGuardInterval = null;

function startVisibilityGuard() {
  if (window.byuhVisibilityInterval) {
    clearInterval(window.byuhVisibilityInterval);
  }

  window.byuhVisibilityInterval = setInterval(() => {
    const activeIframe = document.querySelector('iframe.cke_wysiwyg_frame');

    // 1. If the iframe is missing entirely from the page DOM layout (Ticket closed)
    if (!activeIframe || activeIframe.offsetParent === null) {
      // Don't kill it if you explicitly highlighted text snippets on the dashboard background
      if (currentMode === 'selection' && expoundBtn && expoundBtn.style.display === 'flex') return;

      console.log('[BYUH AI Parent] 🚦 Visibility Guard: Active editor frame vanished. Cleaning up UI.');
      hideTriggerButton();
      hideExpoundButton();
      
      clearInterval(window.byuhVisibilityInterval);
      window.byuhVisibilityInterval = null;
      return;
    }

    // 2. Extra safety: Check if the frame container is programmatically styled invisible
    try {
      const cs = window.getComputedStyle(activeIframe);
      if (cs.display === 'none' || cs.visibility === 'hidden') {
        hideTriggerButton();
        clearInterval(window.byuhVisibilityInterval);
        window.byuhVisibilityInterval = null;
      }
    } catch (_) {}
  }, 400); // Poll every 400ms for stable, efficient background tracking
}
function startContextGuard() {
  let knownId = currentTicketId();
  console.log(`[BYUH AI Parent] 🚦 Context Guard armed — current TicketID: ${knownId ?? '(none)'}`);

  setInterval(() => {
    const id = currentTicketId();
    if (id !== knownId) {
      console.log(`[BYUH AI Parent] 🚦 TicketID changed: ${knownId ?? '(none)'} → ${id ?? '(none)'}`);
      knownId = id;
      resetForNewTicket('URL/DOM change');
    }
  }, 500);
}

// Forces a context check inside the AI click handler. If the
// ticket the user is currently looking at differs from the one
// we last responded to, we wipe state immediately — independent
// of whether the URL watcher has fired yet (it might be mid-poll).
// Returns { liveId, mismatch } so the caller can decide whether
// to insert a "wait for presence" delay before proceeding.
function verifyCurrentContext() {
  const liveId   = currentTicketId();
  const mismatch =
    !!liveId &&
    !!lastProcessedTicketId &&
    liveId !== lastProcessedTicketId;

  if (mismatch) {
    console.log(
      `[BYUH AI Parent] 🚦 verifyCurrentContext — TicketID mismatch ` +
      `(last: ${lastProcessedTicketId}, now: ${liveId}). Forcing reset.`
    );
    resetForNewTicket('verifyCurrentContext mismatch');
  }

  return { liveId, mismatch };
}

// ── Shadow DOM ───────────────────────────────────────────────

function initUI() {
  document.getElementById('byuh-ai-root')?.remove();

  const host = document.createElement('div');
  host.id = 'byuh-ai-root';
  host.setAttribute('style', [
    'all:initial', 'position:fixed', 'top:0', 'left:0',
    'width:100vw', 'height:100vh', 'pointer-events:none',
    'z-index:2147483647', 'display:block', 'overflow:visible',
  ].join('!important;') + '!important');

  (document.body ?? document.documentElement).appendChild(host);
  shadowRoot = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = SHADOW_CSS;
  shadowRoot.appendChild(style);

  triggerBtn = document.createElement('button');
  triggerBtn.type      = 'button';
  triggerBtn.id        = 'trigger-btn';
  triggerBtn.innerHTML = '✨ AI';
  triggerBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    onAIBtnClick();
  });
  shadowRoot.appendChild(triggerBtn);
  console.log('[BYUH AI Parent] Red Button injected (bottom:15px right:15px).');
  triggerBtn.style.display = 'none';

  popup = document.createElement('div');
  popup.id = 'popup';
  shadowRoot.appendChild(popup);

  console.log('[BYUH AI Parent] Shadow DOM UI initialised ✓');
}

// ── Background polling (cache iframe ref for positioning) ────

function startIframePolling() {
  let attempts = 0;
  const timer = setInterval(() => {
    if (++attempts > 150) { clearInterval(timer); return; }
    const iframe = document.querySelector('iframe.cke_wysiwyg_frame');
    if (!iframe) return;
    ckIframe = iframe;
    clearInterval(timer);
    console.log('[BYUH AI Parent] CKEditor iframe cached for positioning ✓');
  }, 2000);
}

// ── Broadcast GET_AI_DRAFT to all child iframes ──────────────
//
// Returns a Promise that resolves when the child posts SEND_AI_DRAFT.
// On timeout (2 s) it rejects with the sentinel '__TIMEOUT__' so the
// caller can attempt a direct-DOM fallback instead of showing an error.

function requestDraftFromIframes() {
  return new Promise((resolve, reject) => {
    // 3 s gives the request room to bubble through nested frames
    // (top → homeTab_sidepanel_iframe → CKEditor frame → back).
    const TIMEOUT_MS = 3000;

    const timer = setTimeout(() => {
      pendingDraftResolve = null;
      pendingDraftReject  = null;
      console.warn(`[BYUH AI Parent] ⏰ No SEND_AI_DRAFT received within ${TIMEOUT_MS} ms.`);
      reject(new Error('__TIMEOUT__'));
    }, TIMEOUT_MS);

    pendingDraftResolve = (data) => { clearTimeout(timer); resolve(data); };
    pendingDraftReject  = (err)  => { clearTimeout(timer); reject(err); };

    // Stamp the request with the active ID + a forceFresh flag so
    // children bypass any cached lastKnownDraft from a previous ticket.
    const payload = {
      type:       'GET_AI_DRAFT',
      requestId:  activeRequestId,
      forceFresh: true,
    };

    // Target the known live editor first for speed
    if (liveEditorSource) {
      console.log(`[BYUH AI Parent] 🎯 Sending GET_AI_DRAFT (req ${activeRequestId}) directly to live editor frame.`);
      try { liveEditorSource.postMessage(payload, '*'); } catch (_) {}
    }

    // Re-detect every iframe currently mounted — never cache the list
    // across clicks, since TDX SPA navigation swaps iframes in place.
    const iframes = Array.from(document.querySelectorAll('iframe'));
    console.log(`[BYUH AI Parent] 📡 Also broadcasting GET_AI_DRAFT (req ${activeRequestId}) to all ${iframes.length} iframe(s).`);
    iframes.forEach(f => {
      try { f.contentWindow.postMessage(payload, '*'); } catch (_) {}
    });
  });
}

// ── Direct-DOM fallback when postMessage round-trip times out ─

// ── Visibility helpers ────────────────────────────────────────
// TDX keeps detached/old ticket iframes in the DOM and hides them
// with display:none. We must skip those or the recursive walk will
// "find" text in the previous ticket's editor before reaching the
// new one. offsetParent===null is the canonical signal for "not in
// the rendered layout tree."
function isElementVisible(el) {
  if (!el) return false;
  // <body> reports offsetParent=null but is visible. Same for
  // position:fixed in some browsers — use getComputedStyle as
  // the authoritative second check.
  try {
    const win = el.ownerDocument?.defaultView;
    if (win) {
      const cs = win.getComputedStyle(el);
      if (cs.display === 'none')    return false;
      if (cs.visibility === 'hidden') return false;
    }
  } catch (_) {}
  // offsetParent null + not <body> + not display:fixed = hidden
  if (el.offsetParent === null && el.tagName !== 'BODY') {
    try {
      const cs = el.ownerDocument?.defaultView?.getComputedStyle(el);
      if (cs && cs.position !== 'fixed') return false;
    } catch (_) {
      return false;
    }
  }
  return true;
}

// Sort iframes so the most likely "active" one is visited first:
//   1. highest z-index wins
//   2. tie → later in DOM order (TDX appends new iframes)
function rankIframesByActivePriority(iframes) {
  return iframes.slice().sort((a, b) => {
    const za = parseInt((a.ownerDocument?.defaultView ?? window).getComputedStyle(a).zIndex, 10) || 0;
    const zb = parseInt((b.ownerDocument?.defaultView ?? window).getComputedStyle(b).zIndex, 10) || 0;
    if (zb !== za) return zb - za;
    const pos = a.compareDocumentPosition(b);
    if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return 1;  // b is later → put a first? we want later first
    if (pos & Node.DOCUMENT_POSITION_PRECEDING) return -1;
    return 0;
  }).reverse(); // reverse so "later in DOM" wins after z-index tie
}

// Recursively walks every same-origin frame in this window's tree and
// returns the first body.cke_editable's first text node. Hidden iframes
// (display:none, offsetParent=null) are skipped — that's how we avoid
// "zombie" iframes from previous tickets. Cross-origin frames silently
// throw on access — they're skipped, not surfaced.
function tryDirectDomFallback() {
  console.log('[BYUH AI Parent] 🔄 Attempting direct DOM fallback (recursive, visible-only)…');

  const visit = (win, depth) => {
    if (depth > 6) return null; // safety: don't infinite-loop on circular refs
    let doc;
    try { doc = win.document; } catch (_) { return null; } // cross-origin

    // Refuse to read from a frame whose iframe element is hidden.
    try {
      const frameEl = win.frameElement;
      if (frameEl && !isElementVisible(frameEl)) {
        console.log(
          `[BYUH AI Parent] 🧟 Skipping hidden iframe at depth ${depth} ` +
          `— src="${(frameEl.getAttribute('src') ?? '').substring(0, 60)}", ` +
          `id="${frameEl.id || '(none)'}".`
        );
        return null;
      }
    } catch (_) {}

    // Strategy A: any cke_editable body anywhere inside this frame's doc
    try {
      const editable =
        doc.querySelector('body.cke_editable') ||
        doc.querySelector('body[contenteditable="true"]') ||
        doc.querySelector('.cke_editable[contenteditable="true"]');

      if (editable && isElementVisible(editable)) {
        const node = findFirstVisibleTextNode(editable);
        const draftText = node ? (node.nodeValue || '').trim() : '';
        // Only stash a LIVE, ATTACHED node.
        if (draftText.length > 0 && node?.isConnected) {
          parentSideTargetNode   = node;
          parentSideTargetWindow = win;
          console.log(
            `[BYUH AI Parent] ✅ Direct DOM fallback (depth ${depth}, req ${activeRequestId}) — ` +
            `"${draftText.substring(0, 60)}" (${draftText.length} chars). ` +
            `Visible iframe, isConnected=true.`
          );
          return { draftText, signatureHtml: '', ticketCtx };
        }
        if (draftText.length > 0 && !node?.isConnected) {
          console.warn(`[BYUH AI Parent] 🧟 Found text at depth ${depth} but node.isConnected=false — skipping.`);
        }
      } else if (editable && !isElementVisible(editable)) {
        console.log(`[BYUH AI Parent] 🧟 Found cke_editable at depth ${depth} but it's hidden — skipping.`);
      }
    } catch (_) {}

    // Strategy B: active selection inside this frame
    try {
      const sel = win.getSelection?.()?.toString().trim();
      if (sel && sel.length > 3) {
        console.log(`[BYUH AI Parent] ✅ Direct DOM fallback (selection, depth ${depth}) — ${sel.length} chars.`);
        return { draftText: sel, signatureHtml: '', ticketCtx };
      }
    } catch (_) {}

    // Recurse into child frames — ranked by z-index then DOM order
    // so the active visible one is visited before zombies.
    let frames;
    try { frames = win.frames; } catch (_) { return null; }

    const childWindows = [];
    for (let i = 0; i < frames.length; i++) childWindows.push(frames[i]);

    // Build pairs of [win, iframeEl] for ranking
    const pairs = childWindows
      .map((cw) => {
        let el;
        try { el = cw.frameElement; } catch (_) { return null; }
        return el ? { cw, el } : null;
      })
      .filter(Boolean)
      .filter(({ el }) => isElementVisible(el));

    if (pairs.length < childWindows.length) {
      console.log(
        `[BYUH AI Parent] 🧟 Filtered ${childWindows.length - pairs.length} hidden ` +
        `iframe(s) at depth ${depth}; visiting ${pairs.length} visible.`
      );
    }

    const ranked = rankIframesByActivePriority(pairs.map((p) => p.el));
    for (const el of ranked) {
      const pair = pairs.find((p) => p.el === el);
      if (!pair) continue;
      const result = visit(pair.cw, depth + 1);
      if (result) return result;
    }
    return null;
  };

  const result = visit(window, 0);
  if (result) return result;

  console.warn('[BYUH AI Parent] ❌ Direct DOM fallback exhausted — no visible editable found at any depth.');
  return null;
}

// ── Parent message listener ──────────────────────────────────

function listenForParentMessages() {
  window.addEventListener('message', (e) => {
    if (!e.data?.type) return;
    console.log('[BYUH AI Parent] 📨 Received message:', e.data.type);

    switch (e.data.type) {

      // ── Handshake: child announces itself ─────────────────
      case 'EDITOR_READY':
        liveEditorSource = e.source;
        if (e.data.ticketCtx?.title) ticketCtx = e.data.ticketCtx;
        console.log(
          '[BYUH AI Parent] 💚 EDITOR_READY (ready=' + !!e.data.ready + ')',
          '| ticketCtx:', ticketCtx.title ?? '(none)',
          '| bodyTitle:', e.data.bodyTitle ?? '(none)',
          '| from:', (e.data.frameUrl ?? '(unknown)').substring(0, 80),
          '| liveEditorSource set ✓'
        );
        break;

      // ── Draft response from child (possibly bubbled up through middle frames) ──
      case 'SEND_AI_DRAFT': {
        const reqId = e.data.requestId ?? 0;
        const age   = Date.now() - reqId;

        // Reject responses for a different click (stale ticket)
        if (reqId !== activeRequestId) {
          console.log(
            `[BYUH AI Parent] 🗑️ Ignoring SEND_AI_DRAFT — stale requestId ` +
            `(got ${reqId}, expected ${activeRequestId}).`
          );
          break;
        }
        // Reject responses that took too long to come back
        if (age > REQUEST_TTL_MS) {
          console.log(
            `[BYUH AI Parent] 🗑️ Ignoring SEND_AI_DRAFT — TTL exceeded ` +
            `(${age}ms > ${REQUEST_TTL_MS}ms).`
          );
          break;
        }

        // Tie-breaker: if the responding frame's URL contains a
        // TicketID that doesn't match the one we're currently
        // looking at, this is a zombie iframe responding faster
        // than the live one. Drop it and wait for the right one.
        const liveId = currentTicketId();
        const frameUrl = e.data.frameUrl ?? '';
        const frameUrlTicket =
          frameUrl.match(/[?&]TicketID=(\d+)/i)?.[1] ||
          frameUrl.match(/\/Tickets\/(\d+)/i)?.[1]   ||
          null;
        if (liveId && frameUrlTicket && frameUrlTicket !== liveId) {
          console.warn(
            `[BYUH AI Parent] 🧟 Ignoring SEND_AI_DRAFT — frame URL TicketID ` +
            `(${frameUrlTicket}) ≠ active TicketID (${liveId}). Zombie frame.`
          );
          break;
        }
        // Same check via the child-reported ticketCtx.ticketId
        // (covers about:srcdoc frames whose URL doesn't carry an ID).
        const respondedId = e.data.ticketCtx?.ticketId;
        if (liveId && respondedId && respondedId !== liveId) {
          console.warn(
            `[BYUH AI Parent] 🧟 Ignoring SEND_AI_DRAFT — ctx TicketID ` +
            `(${respondedId}) ≠ active (${liveId}). Zombie frame.`
          );
          break;
        }

        console.log(
          '[BYUH AI Parent] Received draft from nested frame.',
          `draftText: ${e.data.draftText?.length ?? 0} chars,`,
          `age: ${age}ms,`,
          `from: ${(e.data.frameUrl ?? '(unknown)').substring(0, 80)},`,
          `bodyTitle: ${e.data.bodyTitle ?? '(none)'}`
        );

        // The editor's body should be titled "Comments" — if a hidden
        // iframe from a previous ticket somehow won the race, this is
        // the place we'd see the wrong title. Log a warning if so.
        if (e.data.bodyTitle && e.data.bodyTitle !== 'Comments') {
          console.warn(
            `[BYUH AI Parent] ⚠️ Unexpected bodyTitle "${e.data.bodyTitle}" ` +
            `— may be reading from a non-comment iframe.`
          );
        }

        if (pendingDraftResolve) {
          pendingDraftResolve(e.data);
          pendingDraftResolve = null;
          pendingDraftReject  = null;
        }
        break;
      }

      case 'TDX_AI_DRAFT':
        if (e.data.ticketCtx?.title) ticketCtx = e.data.ticketCtx;
        
        // Always force the button to display when a draft update is broadcasted
        showTriggerButton();
        
        // Keep our independent visibility loops running to detect form closure
        startVisibilityGuard();
        break;

      case 'TDX_AI_HIDE_TYPING':
        hideTriggerButton();
        break;

      case 'TDX_AI_SELECTION': {
        selectedText = e.data.text;
        if (e.data.ticketCtx) ticketCtx = e.data.ticketCtx;
        console.log('[BYUH AI Parent] Text selected in iframe. Showing Expound button…');
        const ir = ckIframe?.getBoundingClientRect() ?? { left: 0, top: 0 };
        showExpoundButton(ir.left + (e.data.mouseX ?? 0), ir.top + (e.data.mouseY ?? 0));
        break;
      }

      case 'TDX_AI_FORCE_SHOW':
        if (e.data.ticketCtx?.title) ticketCtx = e.data.ticketCtx;
        console.log('[BYUH AI Parent] Ctrl+Space triggered — forcing AI popup.');
        onAIBtnClick();
        break;

      // 🚀 ADD THIS MISSING BLOCK RIGHT HERE:
      // Ensure this block exists inside your switch (e.data.type) block
      case 'TDX_AI_HOTKEY_EXPOUND':
        if (e.data.ticketCtx?.title) ticketCtx = e.data.ticketCtx;
        
        // Clear selection mode so it forces a full-draft read
        selectedText = ''; 
        console.log('[BYUH AI Parent] 🔥 Hotkey expound signal received! Executing pipeline.');
        
        // Direct-trigger your existing backend processing loop
        onAIBtnClick();
        break;
    }
  });
}

// ── Main-page mouseup ────────────────────────────────────────

function attachMainPageMouseup() {
  document.addEventListener('mouseup', (e) => {
    const text = window.getSelection()?.toString().trim() ?? '';
    if (text.length < 4) return;
    selectedText = text;
    console.log('[BYUH AI Parent] Text selected on main page. Showing Expound button…');
    showExpoundButton(e.clientX, e.clientY);
  });
}

// ╔═══════════════════════════════════════════════════════════╗
// ║  AI BUTTON CLICK                                         ║
// ╚═══════════════════════════════════════════════════════════╝

async function onAIBtnClick() {
  // ── Context Guard: did the user navigate to a different ticket? ──
  const { liveId: liveTicketId, mismatch } = verifyCurrentContext();

  // ── Lock buttons & show hourglass immediately ─────────────
  if (triggerBtn) { triggerBtn.innerHTML = '⏳'; triggerBtn.disabled = true; }
  if (expoundBtn) { expoundBtn.innerHTML = '⏳'; expoundBtn.disabled = true; }

  // ── Wait for Presence ─────────────────────────────────────
  // If verifyCurrentContext just detected a ticket change, the
  // iframe tree is mid-swap. Give TDX 800ms to destroy the old
  // iframes and mount the new ones before we touch any DOM.
  if (mismatch) {
    console.log('[BYUH AI Parent] ⏳ Context just changed — waiting 800ms for new iframe to mount…');
    await new Promise((r) => setTimeout(r, 800));
    console.log('[BYUH AI Parent] ⏳ Presence wait done — proceeding.');
  }

  // ── IMMEDIATE RESET — wipe any leftover state from a previous click ──
  // Critical for TDX SPA navigation: when the user moves between
  // tickets without a full page reload, the iframe tree, the cached
  // editor source, and the parent-side targetNode all become stale.
  // We zero them out at click time so the new request starts clean.
  parentSideTargetNode   = null;
  parentSideTargetWindow = null;
  liveEditorSource       = null;
  currentSignature       = '';
  activeVariations       = [];
  activeRequestId        = Date.now(); // unique + timestamped
  ticketCtx              = getTicketContext(); // refresh ticket title/id
  console.log(
    `[BYUH AI Parent] 🔄 New click — reset state (req ${activeRequestId}, ` +
    `TicketID: ${liveTicketId ?? '(none)'}).`
  );

  try {
    let draft        = '';
    currentMode      = 'full';

    // ── Priority 1: active text selection ────────────────────
    if (selectedText.length >= 4) {
      currentMode = 'selection';
      draft       = selectedText;
      console.log('[BYUH AI Parent] Mode: SELECTION |', draft.substring(0, 80));

    } else {
      // ── Priority 2: postMessage handshake ────────────────────
      console.log('[BYUH AI Parent] Mode: FULL — requesting draft from editor frame…');

      const tryHandshake = async () => {
        try {
          return await requestDraftFromIframes();
        } catch (err) {
          if (err.message === '__TIMEOUT__') return tryDirectDomFallback();
          throw err;
        }
      };

      let resp = await tryHandshake();
      let absorb = (r) => {
        if (!r) return;
        if (r.ticketCtx?.title) ticketCtx = r.ticketCtx;
        currentSignature = r.signatureHtml || '';
        draft            = r.draftText     || '';
      };
      absorb(resp);

      // ── Wait state: if the first try came back empty, give the
      // child frame 1 more second to finish wiring and try again
      // before showing "No comment text found".
      if (!draft.trim()) {
        console.log('[BYUH AI Parent] ⚠️ Handshake empty. Retrying...');
        await new Promise((r) => setTimeout(r, 1000));
        const retry = await tryHandshake();
        absorb(retry);
        console.log(
          '[BYUH AI Parent] Retry result:',
          `${draft.length} chars`
        );
      }

      console.log(
        '[BYUH AI Parent] Draft received:',
        `${draft.length} chars | signature preserved: ${!!currentSignature}`
      );
    }

    if (!draft.trim()) {
      console.warn('[BYUH AI Parent] ⚠️ No draft text found after all strategies.');
      popup.style.display = 'flex';
      renderError('No comment text found. Please open the comment box and type something first.');
      return;
    }

    // ── Pre-fetch validation: block ngrok call if state is suspect ──
    // 1. Zombie node check — if the direct-DOM path stashed a node and
    //    that node has since been detached (TDX iframe swap mid-request),
    //    discard it now before mutating something that no longer exists.
    if (parentSideTargetNode && !parentSideTargetNode.isConnected) {
      console.warn('[BYUH AI Parent] 🧟 Zombie node detected (isConnected=false). Discarding handoff and aborting fetch.');
      parentSideTargetNode = parentSideTargetWindow = null;
      popup.style.display = 'flex';
      renderError('The ticket frame changed mid-request. Please click ✨ AI again.');
      return;
    }

    // 2. Cross-ticket response check — if the child's ticketCtx came
    //    back with a TicketID that doesn't match what's currently on
    //    screen, the response is from the previous ticket's iframe.
    const liveIdNow      = currentTicketId();
    const respondedId    = ticketCtx?.ticketId;
    if (respondedId && liveIdNow && respondedId !== liveIdNow) {
      console.warn(
        `[BYUH AI Parent] 🧟 Response TicketID (${respondedId}) ≠ ` +
        `live TicketID (${liveIdNow}) — likely stale frame. Aborting fetch.`
      );
      popup.style.display = 'flex';
      renderError('Got text from the previous ticket. Please click ✨ AI again.');
      return;
    }

    // ── Show popup immediately with thinking state ────────────
    // ── Show popup immediately with thinking state ────────────
    popup.style.display = 'flex';
    renderLoading();
    console.log('[BYUH AI Parent] 🤖 Popup open — triggering ngrok fetch…');

    // 🚀 NEW: Check the user's prompt mode selection
    const settings = await ext.storage.sync.get(['promptMode']);
    const promptMode = settings.promptMode || 'default';
    
    let overrides = {};
    if (promptMode === 'custom') {
        console.log('[BYUH AI Parent] 🎛️ Custom Prompt Mode Active. Fetching local overrides.');
        const localPrompts = await ext.storage.local.get(['customSystemPrompt', 'customUserPrompt']);
        overrides.customSystemPrompt = localPrompts.customSystemPrompt || '';
        overrides.customUserPrompt   = localPrompts.customUserPrompt || '';
    } else {
        console.log('[BYUH AI Parent] 🎛️ Default Prompt Mode Active. Ignoring local text areas.');
    }

    // Pass the overrides object into the backend function
    const variations = await callBackend(draft, ticketCtx, overrides);
    
    activeVariations  = variations;
    activeTabIdx      = 0;

    // Stamp the ticket we just processed so verifyCurrentContext
    // detects the next navigation.
    lastProcessedTicketId = currentTicketIdFromUrl();
    console.log(`[BYUH AI Parent] 🚦 Locked context — TicketID: ${lastProcessedTicketId ?? '(none)'}`);

    renderPopup(variations);

  } catch (err) {
    console.error('[BYUH AI Parent] ❌ Error in onAIBtnClick:', err);
    popup.style.display = 'flex';
    renderError(err.message || 'Unknown error');
  } finally {
    if (triggerBtn) { triggerBtn.innerHTML = '✨ AI';        triggerBtn.disabled = false; }
    if (expoundBtn) { expoundBtn.innerHTML = '✨ AI Expound'; expoundBtn.disabled = false; }
  }
}

// ╔═══════════════════════════════════════════════════════════╗
// ║  UI SHOW / HIDE                                          ║
// ╚═══════════════════════════════════════════════════════════╝

function showTriggerButton() {
  console.log('[BYUH AI Parent] Typing finished — showing AI button.');
  if (triggerBtn) triggerBtn.style.display = 'flex';
}
function hideTriggerButton() {
  if (triggerBtn) triggerBtn.style.display = 'none';
}
function showExpoundButton(viewportX, viewportY) {
  if (!expoundBtn) return;
  expoundBtn.style.top     = `${Math.max(viewportY - 44, 8)}px`;
  expoundBtn.style.left    = `${Math.max(viewportX - 70, 8)}px`;
  expoundBtn.style.bottom  = 'auto';
  expoundBtn.style.right   = 'auto';
  expoundBtn.style.display = 'flex';
}
function hideExpoundButton() {
  if (expoundBtn) expoundBtn.style.display = 'none';
}
function hidePopup() {
  if (popup) popup.style.display = 'none';
}

// ╔═══════════════════════════════════════════════════════════╗
// ║  POPUP RENDERERS                                         ║
// ╚═══════════════════════════════════════════════════════════╝

function renderLoading() {
  popup.innerHTML = `
    <div class="head">
      <div class="head-meta">
        <span class="head-title">✨ AI Suggestion</span>
        <span class="head-sub">Ticket: ${esc(ticketCtx.title ?? 'TeamDynamix')}</span>
      </div>
      <button type="button" class="close-btn">×</button>
    </div>
    <div class="loading"><span class="spinner"></span>✨ AI is thinking…</div>`;
  popup.querySelector('.close-btn').addEventListener('click', hidePopup);
}

function renderError(msg) {
  popup.innerHTML = `
    <div class="head">
      <div class="head-meta"><span class="head-title">✨ AI Suggestion</span></div>
      <button type="button" class="close-btn">×</button>
    </div>
    <div class="error">⚠ ${esc(msg)}</div>`;
  popup.querySelector('.close-btn').addEventListener('click', hidePopup);
}

// Rendered when the URL/DOM tells us the user has navigated to a
// different ticket while the AI popup is open. Replaces any stale
// variations so they don't get inserted into the new ticket by mistake.
function renderReady() {
  popup.innerHTML = `
    <div class="head">
      <div class="head-meta">
        <span class="head-title">✨ AI Suggestion</span>
        <span class="head-sub">Ticket: ${esc(ticketCtx.title ?? 'TeamDynamix')}</span>
      </div>
      <button type="button" class="close-btn">×</button>
    </div>
    <div class="loading">🔄 New ticket detected. Click ✨ AI again to expound the new comment.</div>`;
  popup.querySelector('.close-btn').addEventListener('click', hidePopup);
}

function renderPopup(variations) {
  const list = tonePref === 'all'
    ? variations
    : variations.filter(v => v.label.toLowerCase().includes(tonePref.toLowerCase()));

  if (!list.length) { renderError('No matching variations.'); return; }
  activeVariations = list;
  activeTabIdx     = 0;

  const tabs = list
    .map((v, i) =>
      `<button class="tab${i === 0 ? ' active' : ''}" data-i="${i}">${
        esc(v.label.split(' &')[0])
      }</button>`)
    .join('');

  popup.innerHTML = `
    <div class="head">
      <div class="head-meta">
        <span class="head-title">✨ AI — ${esc(currentMode === 'selection' ? 'Selected Text' : 'Full Comment')}</span>
        <span class="head-sub">Ticket: ${esc(ticketCtx.title ?? 'TeamDynamix')}</span>
      </div>
      <button type="button" class="close-btn">×</button>
    </div>
    <div class="tabs">${tabs}</div>
    
    <textarea rows="5" id="ai-output-textarea" class="draft-mode" readonly>${esc(list[0].text)}</textarea>
    
    <div style="padding: 10px 18px; background: #f8fafc; border-top: 1px solid #e5e7eb;">
      <label style="font-size: 11px; font-weight:700; color:#475569; display:block; margin-bottom:4px;">PROVIDE RESOLUTION STEPS:</label>
      <textarea id="stepInput" placeholder="Type specific steps taken..." 
                style="min-height:60px; padding:8px; font-size:12px; border:1px solid #cbd5e1; border-radius:6px;"></textarea>
    </div>

    <div class="actions">
      <button type="button" class="insert-btn" id="modal-action-btn" disabled>Submit</button>
      <button type="button" class="dismiss-btn">Dismiss</button>
    </div>`;

  // 1. Initialize draggable logic
  makePopupDraggable();

  // 2. Wire up the rest of the UI
  const ta = popup.querySelector('#ai-output-textarea');
  const stepInput = popup.querySelector('#stepInput');
  const actionBtn = popup.querySelector('#modal-action-btn');

  popup.querySelector('.close-btn').addEventListener('click', hidePopup);
  popup.querySelector('.dismiss-btn').addEventListener('click', hidePopup);

  stepInput.addEventListener('input', () => {
    actionBtn.disabled = (stepInput.value.trim().length === 0);
  });

  popup.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      activeTabIdx = +tab.dataset.i;
      ta.value = list[activeTabIdx].text;
      popup.querySelectorAll('.tab').forEach((t, i) =>
        t.classList.toggle('active', i === activeTabIdx)
      );
    });
  });

  attachModalActionLogic(actionBtn, ta, stepInput);
}

function attachModalActionLogic(actionBtn, outputTextArea, stepInput) {
  actionBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    e.stopPropagation();

    // ─────────────────────────────────────────────────────────────
    // STAGE 1: Submit Steps & Run Auto-Expound
    // ─────────────────────────────────────────────────────────────
    if (actionBtn.textContent === "Submit") {
      const manualSteps = stepInput.value.trim();
      if (!manualSteps) return;

      actionBtn.textContent = "Processing...";
      actionBtn.disabled = true;

      try {
        // Prepare the combined text
        const originalDraft = outputTextArea.value.trim();
        const payloadText = `Original Context:\n${originalDraft}\n\nUser Resolution Steps to incorporate:\n${manualSteps}`;
        
        console.log("[BYUH AI] Sending refined steps to expander backend...");
        // callBackend will now receive the combined instructions
        const refinedVariations = await callBackend(payloadText, ticketCtx); 
        
        if (refinedVariations && refinedVariations.length > 0) {
          activeVariations = refinedVariations;
          activeTabIdx = 0;
          
          outputTextArea.value = refinedVariations[0].text;
          outputTextArea.classList.remove('draft-mode');
          
          actionBtn.textContent = "Insert into Ticket";
          actionBtn.disabled = false;
          
          // Clear and hide steps input
          stepInput.value = "";
          stepInput.parentElement.style.display = 'none';
        }
      } catch (err) {
        console.error("[BYUH AI] Auto-Expound action pipeline failed:", err);
        actionBtn.textContent = "Submit";
        actionBtn.disabled = false;
        alert("Failed to refine steps: " + err.message);
      }
      return;
    }

    // ─────────────────────────────────────────────────────────────
    // STAGE 2: Insert into TeamDynamix
    // ─────────────────────────────────────────────────────────────
    if (actionBtn.textContent === "Insert into Ticket") {
      const finalApprovedText = outputTextArea.value.trim();
      if (!finalApprovedText) return;

      actionBtn.disabled = true; 

      const directOk = currentMode !== 'selection' && tryParentSideInsert(finalApprovedText);

      if (!directOk) {
        const msgType = currentMode === 'selection' ? 'TDX_AI_INSERT_SELECTION' : 'TDX_AI_INSERT';
        Array.from(document.querySelectorAll('iframe')).forEach(f => {
          try { f.contentWindow.postMessage({ type: msgType, text: finalApprovedText }, '*'); } catch (_) {}
        });
      }

      showInsertedConfirmation();
      setTimeout(() => { hidePopup(); }, 600);
    }
  });
}

// Mutate the text node we stashed during tryDirectDomFallback. Returns
// true on success, false if no usable node is available — caller falls
// through to the postMessage path in that case.
function tryParentSideInsert(text) {
  const node = parentSideTargetNode;
  const win  = parentSideTargetWindow;

  if (!node || !win) return false;

  try {
    // Zombie node check — node.isConnected is the canonical signal
    // for "still in the document tree." False means TDX detached
    // this node (typically during an SPA navigation iframe swap).
    if (!node.isConnected || node.nodeType !== Node.TEXT_NODE) {
      console.log('[BYUH AI Parent] 🧟 Stashed targetNode is a zombie (isConnected=false) — skipping direct mutation.');
      parentSideTargetNode = parentSideTargetWindow = null;
      return false;
    }
    if (!win.document?.body?.contains(node)) {
      console.log('[BYUH AI Parent] Stashed targetNode no longer in its containing document — skipping direct mutation.');
      parentSideTargetNode = parentSideTargetWindow = null;
      return false;
    }

    node.nodeValue = text;
    console.log(`[BYUH AI Parent] ✂️ Direct mutation OK — node.nodeValue set (${text.length} chars).`);

    // Wake the Save button watcher in the editor frame's window.
    const editable =
      win.document.querySelector('body.cke_editable') ||
      win.document.querySelector('body[contenteditable="true"]') ||
      win.document.body;

    if (editable) {
      editable.dispatchEvent(new win.Event('input',  { bubbles: true }));
      editable.dispatchEvent(new win.Event('change', { bubbles: true }));
    }

    parentSideTargetNode = parentSideTargetWindow = null;
    return true;
  } catch (err) {
    console.warn('[BYUH AI Parent] Direct mutation failed, falling back to postMessage:', err.message);
    parentSideTargetNode = parentSideTargetWindow = null;
    return false;
  }
}

// Inline confirmation: morph the Insert button to "✅ Inserted" so
// the user knows the click landed, then revert after ~1.5s so they
// can insert another variation or tweak and insert again. The popup
// stays open until the user dismisses it manually.
function showInsertedConfirmation() {
  const insertBtn = popup.querySelector('.insert-btn');
  if (!insertBtn) return;

  const originalText = insertBtn.dataset.originalText || insertBtn.textContent;
  insertBtn.dataset.originalText = originalText;

  insertBtn.textContent      = '✅ Inserted';
  insertBtn.style.background = '#16a34a';
  insertBtn.disabled         = true;

  setTimeout(() => {
    // Only revert if the popup is still mounted with the same button
    if (insertBtn.isConnected) {
      insertBtn.textContent      = originalText;
      insertBtn.style.background = '';
      insertBtn.disabled         = false;
    }
  }, 1500);
}

// ── Brief confirmation toast inside the Shadow DOM ────────────
function showToast(msg) {
  if (!shadowRoot) return;
  const t = document.createElement('div');
  t.className   = 'toast';
  t.textContent = msg;
  shadowRoot.appendChild(t);
  // force reflow then add .show so the CSS transition fires
  void t.offsetWidth;
  t.classList.add('show');
  setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => t.remove(), 250);
  }, 1800);
}

// ╔═══════════════════════════════════════════════════════════╗
// ║  BACKEND                                                 ║
// ╚═══════════════════════════════════════════════════════════╝

async function callBackend(draftText, ctx) {
  const url         = `${BACKEND_URL}/expound`;
  const ticketTitle = ctx?.title ?? '';
  const TIMEOUT_MS  = 20000;

  console.log('[BYUH AI Parent] 🌐 POST →', url);
  console.log('[BYUH AI Parent] ticketTitle:', ticketTitle);
  console.log('[BYUH AI Parent] draftText (first 120 chars):', draftText.substring(0, 120));

  const controller = new AbortController();
  const timer      = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type':               'application/json',
        'ngrok-skip-browser-warning': 'true',
      },
      body: JSON.stringify({
        userInput:     draftText,
        ticketContext: { ticketId: ctx?.ticketId ?? null, title: ticketTitle },
        role:          userRole,
        draftText,
        ticketTitle,
      }),
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(`Backend timed out after ${TIMEOUT_MS / 1000}s. Is your local server still running?`);
    }
    throw new Error(`Cannot reach backend at ${BACKEND_URL}. Check that ngrok is running and your local server is up. (${err.message})`);
  } finally {
    clearTimeout(timer);
  }

  console.log('[BYUH AI Parent] Fetch response status:', res.status);

  if (res.status === 502 || res.status === 503 || res.status === 504) {
    throw new Error(`Backend offline (${res.status}). ngrok is up but your local server isn't responding on its forwarded port. Run "npm run dev" in /backend.`);
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Server error ${res.status}`);
  }

  const data = await res.json();
  console.log('[BYUH AI Parent] ✅ Received', data.variations?.length, 'variations.');
  return data.variations;
}

// ╔═══════════════════════════════════════════════════════════╗
// ║  CHILD FRAME                                             ║
// ╚═══════════════════════════════════════════════════════════╝
//
// KEY DESIGN: window.addEventListener is registered HERE, at the
// very top of initChildFrame, before any conditional logic.
// This guarantees the child can respond to GET_AI_DRAFT even if
// activateEditorListener hasn't fired yet (e.g. slow CKEditor init).

function initChildFrame() {
  console.log('[BYUH AI Child] 🟡 Script loaded in child frame:', window.location.href);

  // ── STEP 1: Attach listener IMMEDIATELY, unconditionally ──
  console.log('[BYUH AI Child] I am listening for messages!');
  window.addEventListener('message', handleChildMessage);

  // Attach the typing watcher and DevTools helper in EVERY frame so
  // you can localize where keystrokes are landing across the
  // top → middle → editor iframe chain.
  attachTypingWatcher();
  installDebugHelper();

  // ── STEP 2: Watch-and-Wait for the editor body to become editable ──
  // CKEditor initializes asynchronously — at script load time the body
  // often has no contenteditable attribute and no cke_editable class.
  // We can't activate listeners until those signals are present.

  let activated = false;

  const isBodyReady = () => {
    const b = document.body;
    return !!b && (
      b.hasAttribute('contenteditable') ||
      b.classList.contains('cke_editable')
    );
  };

  const tryActivate = (source) => {
    if (activated) return false;
    if (!isBodyReady()) return false;
    activated = true;
    console.log(
      `[BYUH AI Child] ✅ Body Ready (via ${source}) — ` +
      `class="${document.body.className}" ` +
      `contenteditable="${document.body.getAttribute('contenteditable')}"`
    );
    activateEditorListener(document.body);
    return true;
  };

  // Tier 1 — synchronous attempt (script may already be late enough).
  if (tryActivate('immediate')) return;

  console.log('[BYUH AI Child] ⏳ Body not ready yet — starting Watch-and-Wait…');

  // Tier 2 — MutationObserver, the efficient signal. Fires the moment
  // CKEditor adds contenteditable="true" or the cke_editable class.
  const mo = new MutationObserver(() => {
    if (tryActivate('MutationObserver')) {
      mo.disconnect();
      clearInterval(pollTimer);
    }
  });
  mo.observe(document.documentElement, {
    subtree:        true,   // watch through to <body> wherever it is
    childList:      true,   // catch <body> being replaced wholesale
    attributes:     true,
    attributeFilter: ['contenteditable', 'class'],
  });

  // Tier 3 — Polling fallback. Some CKEditor builds set the attributes
  // in a way the observer misses (script-injected innerHTML rewrites,
  // for example). Poll every 500 ms for 5 s as a safety net.
  let attempts          = 0;
  const MAX_ATTEMPTS    = 10;
  const pollTimer = setInterval(() => {
    attempts++;
    if (tryActivate(`poll #${attempts}`)) {
      clearInterval(pollTimer);
      mo.disconnect();
      return;
    }
    if (attempts >= MAX_ATTEMPTS) {
      clearInterval(pollTimer);
      // Classify the frame so we don't shout "warning" at a middle frame
      // (e.g. homeTab_sidepanel_iframe) that was NEVER going to become
      // an editable body — it's just a wrapper around the editor.
      const innerIframes = document.querySelectorAll('iframe').length;
      if (innerIframes > 0) {
        console.log(
          `[BYUH AI Child:MIDDLE] Polling done — this is a wrapper frame ` +
          `(${innerIframes} iframe(s) inside). Acting as message forwarder.`
        );
      } else {
        console.log(
          `[BYUH AI Child] Polling done — frame has no editable body and no ` +
          `inner iframes. Likely a non-editor sidebar/widget. Observer left ` +
          `armed in case CKEditor mounts later.`
        );
      }
    }
  }, 500);

  console.log('[BYUH AI Child] 🟢 Watch-and-Wait armed (observer + 5s poll).');
}

// ── Typing diagnostics ───────────────────────────────────────
// Lights up every keystroke + focus change in the console so you
// can see exactly which frame and element you're typing in. Logs
// are throttled to one entry per 250ms per frame to keep the
// console readable while still being responsive.
function attachTypingWatcher() {
  const frameLabel = () =>
    window === window.top ? 'TOP'
    : isThisFrameTheEditor() ? 'EDITOR'
    : 'MIDDLE';

  const frameUrl  = window.location.href.replace(/^https?:\/\//, '').substring(0, 70);
  const briefDesc = (el) => {
    if (!el || !el.tagName) return '?';
    const tag = el.tagName.toLowerCase();
    const cls = el.className && typeof el.className === 'string'
      ? '.' + el.className.split(/\s+/).slice(0, 2).join('.')
      : '';
    const id  = el.id ? '#' + el.id : '';
    const ttl = el.getAttribute?.('title') ? `[title="${el.getAttribute('title')}"]` : '';
    return `<${tag}${id}${cls}${ttl}>`;
  };

  let lastInputLog = 0;
  document.addEventListener('input', (ev) => {
    const now = Date.now();
    if (now - lastInputLog < 250) return;
    lastInputLog = now;

    const t       = ev.target;
    const liveLen = (t?.innerText ?? t?.value ?? '').length;
    const draft   = lastKnownDraft?.text ?? '';
    const preview = draft.substring(0, 40) + (draft.length > 40 ? '…' : '');

    console.log(
      `[BYUH AI:${frameLabel()}] ⌨️  TYPING — ${briefDesc(t)} | ` +
      `live: ${liveLen} chars | cached: "${preview}" | frame: ${frameUrl}`
    );
  }, true /* capture so we see it before stopPropagation runs */);

  let lastFocusLog = 0;
  document.addEventListener('focusin', (ev) => {
    const now = Date.now();
    if (now - lastFocusLog < 100) return;
    lastFocusLog = now;
    console.log(`[BYUH AI:${frameLabel()}] 👁️  FOCUS — ${briefDesc(ev.target)} | frame: ${frameUrl}`);
  }, true);

  console.log(`[BYUH AI:${frameLabel()}] 🔬 Typing watcher attached on ${frameUrl}`);
}

// Console helper — call window.BYUHDebug.status() at any time
// from the DevTools console to get a live snapshot of what the
// extension thinks the current draft is.
function installDebugHelper() {
  const frameLabel = () =>
    window === window.top ? 'TOP'
    : isThisFrameTheEditor() ? 'EDITOR'
    : 'MIDDLE';

  window.BYUHDebug = {
    status() {
      const node = window.lastTargetNode || cachedDraftNode;
      const snap = {
        frame:           frameLabel(),
        frameUrl:        window.location.href,
        bodyTag:         document.body?.tagName,
        bodyClasses:     document.body?.className ?? '',
        bodyContentEditable: document.body?.contentEditable,
        bodyTitle:       document.body?.getAttribute?.('title') ?? null,
        cachedDraft:     lastKnownDraft?.text ?? '(none)',
        cachedNodeAttached: !!(node && document.body?.contains(node)),
        nodeParentTag:   node?.parentNode?.nodeName?.toLowerCase() ?? null,
        nodeValue:       node?.nodeValue?.substring(0, 80) ?? null,
        activeElement:   document.activeElement?.tagName,
        iframeCount:     document.querySelectorAll('iframe').length,
      };
      console.table(snap);
      return snap;
    },
    refreshTarget() {
      const node = findFirstText(document.body);
      const text = node ? (node.nodeValue || '').trim() : '';
      lastKnownDraft        = { node, text };
      window.lastTargetNode = node;
      console.log(`[BYUHDebug] Re-locked target → "${text}"`);
      return { node, text };
    },
    walkAllFrames() {
      // Useful from the TOP frame to see the iframe tree.
      const out = [];
      const walk = (win, depth) => {
        try {
          out.push({
            depth,
            url:     win.location.href.substring(0, 80),
            bodyTag: win.document.body?.tagName,
            classes: win.document.body?.className?.substring(0, 80),
            iframes: win.document.querySelectorAll('iframe').length,
          });
          for (const frame of win.frames) walk(frame, depth + 1);
        } catch (e) {
          out.push({ depth, error: e.message });
        }
      };
      walk(window, 0);
      console.table(out);
      return out;
    },
  };
  console.log(
    `[BYUH AI:${frameLabel()}] 🛠️  DevTools helper ready — type ` +
    `BYUHDebug.status(), BYUHDebug.refreshTarget(), or BYUHDebug.walkAllFrames()`
  );
}

// True if THIS frame's body is the CKEditor editable. Used to decide
// whether the frame should respond to GET_AI_DRAFT / TDX_AI_INSERT
// directly, or rebroadcast them to its own child iframes.
function isThisFrameTheEditor() {
  const b = document.body;
  if (!b) return false;
  if (b.classList && Array.from(b.classList).some((c) => c.startsWith('cke_editable'))) return true;
  if (b.contentEditable === 'true') return true;
  if (b.getAttribute && b.getAttribute('contenteditable') === 'true') return true;
  return false;
}

// Forward a message DOWN to every iframe inside this frame.
// Used by middle frames (e.g. homeTab_sidepanel_iframe) that sit
// between the top page and the deeply-nested CKEditor frame.
function forwardDown(message) {
  const iframes = Array.from(document.querySelectorAll('iframe'));
  console.log(`[BYUH AI Child] 🔁 Forwarding ${message.type} DOWN to ${iframes.length} child iframe(s).`);
  iframes.forEach((f) => {
    try { f.contentWindow.postMessage(message, '*'); } catch (_) {}
  });
}

// Forward a message UP to this frame's parent. Used to bubble
// SEND_AI_DRAFT and EDITOR_READY responses back to the top.
function forwardUp(message) {
  console.log(`[BYUH AI Child] 🔁 Forwarding ${message.type} UP to parent frame.`);
  try { window.parent.postMessage(message, '*'); } catch (_) {}
}

// ── Central message handler for child frame ──────────────────
//
// Runs in EVERY non-top frame. Each frame plays one of two roles:
//   • EDITOR  — body is cke_editable; handles requests directly.
//   • MIDDLE  — not the editor and not the top; forwards messages
//               down to its own iframes (for requests) or up to its
//               parent (for responses).

function handleChildMessage(e) {
  if (!e.data?.type) return;

  const isEditor = isThisFrameTheEditor();
  const role     = isEditor ? 'EDITOR' : 'MIDDLE';
  console.log(`[BYUH AI Child:${role}] 📨 Received message: ${e.data.type}`);

  switch (e.data.type) {

    case 'GET_AI_DRAFT': {
      if (!isEditor) {
        // Middle frame: pass the request down to my own iframes.
        forwardDown(e.data);
        return;
      }

      // ── EDITOR FRAME — winner path ────────────────────────────
      console.log(`[BYUH AI Child] Winner! Found the editor body (req ${e.data.requestId}). Sending text back...`);

      // forceFresh: bypass the live-pulse cache and re-read the DOM.
      // Critical when the user navigated tickets — lastKnownDraft may
      // still hold the previous ticket's text.
      if (e.data.forceFresh) {
        lastKnownDraft        = { node: null, text: '' };
        window.lastTargetNode = null;
        cachedDraftNode       = null;
      }

      let { node, text } = lastKnownDraft;
      if (!node || !text) {
        node = findFirstText(document.body);
        text = node ? (node.nodeValue || '').trim() : '';
        lastKnownDraft = { node, text };
      }

      window.lastTargetNode = node;
      cachedDraftNode       = node;

      if (node) {
        console.log(`[BYUH AI Child] 🎯 Targeted text: "${text}".`);
      } else {
        console.warn('[BYUH AI Child] ⚠️ No visible text node found — body may be empty.');
      }

      const hasRealWords = text.replace(/\s+/g, '').length > 3;
      const payload = {
        type:          'SEND_AI_DRAFT',
        requestId:     e.data.requestId,        // echo back so parent can match
        frameUrl:      window.location.href,    // parent uses this to verify
        bodyTitle:     document.body?.getAttribute?.('title') ?? null,
        draftText:     hasRealWords ? text : '',
        signatureHtml: '',
        ticketCtx,
      };

      if (hasRealWords) {
        console.log(`[BYUH AI Child] Sending payload: "${text}".`);
      }
      window.parent.postMessage(payload, '*');
      break;
    }

    // ── Response messages: bubble up if I'm a middle frame ──
    case 'SEND_AI_DRAFT':
    case 'EDITOR_READY':
      if (!isEditor && window !== window.top) {
        forwardUp(e.data);
      }
      break;

    case 'TDX_AI_INSERT': {
      if (!isEditor) {
        forwardDown(e.data);
        return;
      }
      safeInject(document.body, e.data.text);
      break;
    }

    case 'TDX_AI_INSERT_SELECTION':
      if (!isEditor) {
        forwardDown(e.data);
        return;
      }
      console.log('[BYUH AI Child] TDX_AI_INSERT_SELECTION received.');
      if (childEditorBody) {
        insertAtSelection(childEditorBody, e.data.text);
      } else {
        console.warn('[BYUH AI Child] TDX_AI_INSERT_SELECTION: childEditorBody not set.');
      }
      break;

    // Hide-typing / draft / selection / force-show signals are
    // generated only by the editor frame and consumed only by the
    // top frame, so middle frames just pass them upward.
    case 'TDX_AI_HIDE_TYPING':
    case 'TDX_AI_DRAFT':
    case 'TDX_AI_SELECTION':
    case 'TDX_AI_FORCE_SHOW':
      if (!isEditor && window !== window.top) {
        forwardUp(e.data);
      }
      break;
  }
}

// ── Called once we have the live editor body ─────────────────

function activateEditorListener(body) {
  childEditorBody = body;
  ticketCtx       = getTicketContext();

  // ── Verify this is the CKEditor editable body, not some other div ──
  // The TDX comment editor uses:
  //   <body contenteditable="true"
  //         class="cke_editable cke_editable_themed cke_contents_ltr cke_show_borders"
  //         spellcheck="true" aria-required="true" title="Comments">
  // Inclusive check (matches the watch-and-wait gate in initChildFrame):
  // either a contenteditable attribute is present OR cke_editable class.
  const classes = body.classList ? Array.from(body.classList) : [];
  const isCkeBody =
    body.hasAttribute('contenteditable') ||
    body.classList.contains('cke_editable');

  console.log(
    '[BYUH AI Child] CKEditor body verification —',
    `tag: ${body.tagName} |`,
    `classes: [${classes.join(' ')}] |`,
    `contenteditable: ${body.getAttribute('contenteditable')} |`,
    `title: "${body.getAttribute?.('title') ?? ''}" |`,
    `verified: ${isCkeBody}`
  );

  if (!isCkeBody) {
    console.warn('[BYUH AI Child] ⚠️ Body does not look like a CKEditor editable — listeners NOT attached.');
    return;
  }

  // Immediately lock the targetNode so the very first GET_AI_DRAFT
  // (e.g. user clicks AI before typing the first character of their
  // edit) has a reference instead of an empty cache.
  const initialNode = findFirstText(document.body);
  if (initialNode) {
    const initialText = (initialNode.nodeValue || '').trim();
    lastKnownDraft       = { node: initialNode, text: initialText };
    window.lastTargetNode = initialNode;
    console.log(`[BYUH AI Child] 🎯 Initial lock on activation: "${initialText.substring(0, 40)}".`);
  }

  // ── ✅ READY SIGNAL ───────────────────────────────────────
  // Explicit confirmation that this frame's MutationObserver/poll
  // has seen the cke_editable class AND the listeners are bound.
  // The parent uses this to know it's safe to proceed with the
  // handshake against this frame (not a half-mounted iframe).
  console.log(
    `[BYUH AI Child] ✅ READY — cke_editable confirmed, listeners attached. ` +
    `frame: ${window.location.href.substring(0, 80)}`
  );

  // ── Typing debounce → trigger button ─────────────────────
  // ── Focus-Driven Visibility Handlers ─────────────────────
  // Show the button immediately when the user clicks/focuses inside the ticket comment box
  // ── Focus & Typing Driven Visibility Handlers (REPLACEMENT) ──
  let typingTimer = null;
  let isEditingActive = false;

  // ── Streamlined Focus & Input Visibility Handlers ──

  // Rule 1: Wake up the button immediately upon field focus
  body.addEventListener('focus', () => {
    const text = body.innerText?.trim() ?? '';
    window.parent.postMessage({ type: 'TDX_AI_DRAFT', text, ticketCtx }, '*');
  });

  // Rule 2: Keep the text value cached and visible as you edit words
  body.addEventListener('input', () => {
    const text = body.innerText?.trim() ?? '';
    window.parent.postMessage({ type: 'TDX_AI_DRAFT', text, ticketCtx }, '*');
  });

  // Rule 3: Passive blur helper
  body.addEventListener('blur', () => {
    console.log('[BYUH AI Child] Comment box lost focus internally.');
    // Notice we DO NOT send a hide message here anymore! 
    // This allows the button to stay active as long as the ticket window remains open.
  });

  // ── Live detection: two-tier ──────────────────────────────
  body.addEventListener('input', () => {
    // Tier 1 — instant text-only refresh
    const cur = window.lastTargetNode;
    if (cur && cur.nodeType === Node.TEXT_NODE && document.body.contains(cur)) {
      const liveText = (cur.nodeValue || '').trim();
      lastKnownDraft = { node: cur, text: liveText };
    }

    // Tier 2 — debounced full re-lock
    clearTimeout(pulseTimer);
    pulseTimer = setTimeout(() => {
      const node = findFirstText(document.body);
      const text = node ? (node.nodeValue || '').trim() : '';
      lastKnownDraft       = { node, text };
      window.lastTargetNode = node;
      if (node) {
        console.log(`[BYUH AI Child] 🎯 Targeted text: "${text}".`);
      }
    }, 500);
  });

  // ── Ctrl+Space → force AI popup ──────────────────────────
  // ── Keyboard Shortcuts (Ctrl+Space to Open / Ctrl+Enter to Expound) ──
  // ── Keyboard Shortcuts (Fixed Parent Pipeline Replacement) ──
// ── Keyboard Shortcuts (Custom Hotkey Pipeline) ──
  // ── Keyboard Shortcuts (Custom Hotkey Pipeline) ──
  // ── Keyboard Shortcuts (Custom Hotkey Pipeline) ──
  body.addEventListener('keydown', (e) => {
    // 1. Check if the pressed keys match the custom hotkey saved in settings
    const matches = (
        e.ctrlKey  === activeHotkey.ctrl &&
        e.shiftKey === activeHotkey.shift &&
        e.altKey   === activeHotkey.alt &&
        e.key.toUpperCase() === activeHotkey.key
    );

    // 2. If it matches, open the AI Modal Popup
    if (matches) {
        e.preventDefault();
        e.stopPropagation();
        
        console.log(`[BYUH AI Child] 🔥 Custom Hotkey (${activeHotkey.key}) matched! Opening popup.`);
        window.parent.postMessage({ type: 'TDX_AI_FORCE_SHOW', ticketCtx }, '*');
    }

  });
  
  // ── Mouse selection → expound button ─────────────────────
  body.addEventListener('mouseup', (e) => {
    const sel  = window.getSelection();
    const text = sel?.toString().trim() ?? '';
    if (text.length < 4) return;
    savedSelectionRange = sel.rangeCount > 0 ? sel.getRangeAt(0).cloneRange() : null;
    console.log(`[BYUH AI Child] Text selected (${text.length} chars) — sending TDX_AI_SELECTION.`);
    window.parent.postMessage({
      type: 'TDX_AI_SELECTION', text, ticketCtx,
      mouseX: e.clientX, mouseY: e.clientY,
    }, '*');
  });

  console.log('[BYUH AI Child] All editor listeners attached ✓');
}

function insertAtSelection(body, text) {
  if (savedSelectionRange) {
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(savedSelectionRange);
    document.execCommand('insertText', false, text);
    savedSelectionRange = null;
    ['input', 'keyup', 'change'].forEach(ev =>
      body.dispatchEvent(new Event(ev, { bubbles: true, cancelable: true }))
    );
    fireCKChange();
    console.log('[BYUH AI Child] ✅ Selection replacement via execCommand.');
  } else {
    // No saved range — fall through to safe injection so we never
    // smash the whole DOM and break the Save button.
    console.log('[BYUH AI Child] No saved selection — using safeInject fallback.');
    safeInject(body, text);
  }
}

// Inject a <script> into the parent page to fire CKEditor's change event,
// since content scripts cannot read page-JS globals directly. Returns true
// if the script was successfully appended (best-effort signal).
function fireCKChange() {
  try {
    const s = window.parent.document.createElement('script');
    s.textContent = `(function(){try{
      var id = Object.keys(CKEDITOR.instances)[0];
      CKEDITOR.instances[id].fire('change');
    }catch(e){}})();`;
    window.parent.document.head.appendChild(s);
    s.remove();
    return true;
  } catch (_) {
    return false;
  }
}

// ╔═══════════════════════════════════════════════════════════╗
// ║  SHARED UTILITIES (available in both parent and child)   ║
// ╚═══════════════════════════════════════════════════════════╝

// Nuclear, progressive search for the live editor body element.
// Returns { el, strategy } or null. Tries five strategies in order
// of specificity so a class rename or CKEditor quirk can't break it.
function findEditorBody() {
  const strategies = [
    ['body[contenteditable="true"]',          document],
    ['.cke_editable[contenteditable="true"]', document],
    ['.cke_editable',                         document],
    ['[contenteditable="true"]',              document],
  ];

  for (const [selector, root] of strategies) {
    const el = root.querySelector(selector);
    if (el) {
      console.log(`[BYUH AI Child] findEditorBody: matched via "${selector}"`);
      return { el, strategy: selector };
    }
  }

  // Last resort: document.body — at minimum we can read whatever is here
  if (document.body) {
    console.log('[BYUH AI Child] findEditorBody: falling back to document.body');
    return { el: document.body, strategy: 'document.body (last resort)' };
  }

  return null;
}

// Strips HTML tags while preserving paragraph/line-break structure.
// Unlike div.innerText (which needs layout), this works on detached HTML
// strings — safe to call even when CKEditor has not fully rendered.
function htmlToTextWithBreaks(html) {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p\s*>/gi,   '\n')
    .replace(/<\/div\s*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g,  ' ')
    .replace(/&amp;/g,   '&')
    .replace(/&lt;/g,    '<')
    .replace(/&gt;/g,    '>')
    .replace(/&quot;/g,  '"')
    .replace(/&#39;/g,   "'")
    .replace(/\n{3,}/g,  '\n\n')
    .trim();
}

// Splits the comment HTML at the "Mahalo" signature so the AI only
// rewrites the body; the signature block is preserved verbatim.
function splitSignature(html) {
  const lower     = html.toLowerCase();
  const mahaloIdx = lower.indexOf('mahalo');
  if (mahaloIdx === -1) return { draftHtml: html, signatureHtml: '' };
  const pIdx    = html.lastIndexOf('<p',   mahaloIdx);
  const divIdx  = html.lastIndexOf('<div', mahaloIdx);
  const splitAt = Math.max(pIdx, divIdx);
  return splitAt !== -1
    ? { draftHtml: html.slice(0, splitAt),   signatureHtml: html.slice(splitAt) }
    : { draftHtml: html.slice(0, mahaloIdx), signatureHtml: html.slice(mahaloIdx) };
}

function htmlToText(html) {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.innerText.trim();
}

// Tags whose contents are NOT visible to the user. TDX injects <noscript>
// and <script> blocks at the top of the cke_editable body — text nodes
// inside any of these are filtered out of the search.
const HIDDEN_TAGS = new Set(['SCRIPT', 'NOSCRIPT', 'STYLE', 'TEMPLATE']);

// Strict direct-children finder. Walks `root.childNodes` in document
// order and returns the first non-empty Text node, never descending
// into containers — that way the search is mathematically scoped to
// the iframe's editable body and CANNOT escape into the parent page's
// <h1> ticket title or sidebar markup.
//
// Rules:
//   1. Iterate root.childNodes one by one (NO recursion).
//   2. Skip elements named SCRIPT, NOSCRIPT, STYLE, TEMPLATE.
//   3. Stop at the first <br> — past that is the Mahalo signature.
//   4. The first Node.TEXT_NODE with non-empty trimmed content wins.
function findFirstText(root) {
  if (!root) return null;

  for (const child of root.childNodes) {
    if (child.nodeType === Node.ELEMENT_NODE) {
      if (child.nodeName === 'BR') break;            // signature divider
      if (HIDDEN_TAGS.has(child.nodeName)) continue; // SCRIPT/NOSCRIPT/STYLE/TEMPLATE
      continue;                                      // any other element — leave it alone
    }

    if (child.nodeType === Node.TEXT_NODE) {
      if (child.nodeValue && child.nodeValue.trim().length > 0) {
        return child;
      }
    }
  }

  return null;
}

// Backwards-compatible alias so existing call sites still work.
const findFirstVisibleTextNode = findFirstText;

// SAFE INJECTION — never touches innerHTML.
// Uses the saved targetNode reference from GET_AI_DRAFT directly,
// rewriting only its .nodeValue. The DOM tree, hidden TDX tracking
// nodes, the Mahalo signature, and any inline <strong>/<em> styling
// stay byte-identical. The reference is only re-resolved if it has
// been detached from the live document since extraction.
function safeInject(body, aiText) {
  // Source of truth: window.lastTargetNode (set by GET_AI_DRAFT and
  // refreshed by the live pulse). The injection NEVER searches the DOM
  // again on its own — it uses the saved reference directly. The only
  // exception is when CKEditor has detached the cached node between
  // extract and insert; only then do we re-lock.
  let target = window.lastTargetNode || cachedDraftNode;

  if (!target || target.nodeType !== Node.TEXT_NODE || !body.contains(target)) {
    console.log('[BYUH AI Child] targetNode stale — re-locking via findFirstText.');
    target = findFirstText(body);
  }

  if (target) {
    const before     = (target.nodeValue || '').length;
    const parentTag  = target.parentNode?.nodeName?.toLowerCase() ?? 'unknown';
    target.nodeValue = aiText;
    console.log(
      `[BYUH AI Child] nodeValue rewritten — ${before} → ${aiText.length} chars. ` +
      `Parent: <${parentTag}>.`
    );

    // Sanity assertion: the parent tag of the targeted text node must
    // never be the page <h1> (the ticket title lives in the parent
    // frame, but log it explicitly so a regression is obvious).
    if (parentTag === 'h1') {
      console.error('[BYUH AI Child] 🚨 Target was inside <h1> — extraction escaped the iframe!');
    }
  } else {
    body.insertBefore(document.createTextNode(aiText), body.firstChild);
    console.log('[BYUH AI Child] No target node — inserted a new text node as firstChild.');
  }

  // Invalidate caches — next extract will re-lock against the new state.
  cachedDraftNode       = null;
  window.lastTargetNode = null;
  lastKnownDraft        = { node: null, text: '' };

  // ── Save-button watcher: input + change on document.body ───
  // TDX's "form is dirty" listener is bound to these two events;
  // firing them is what un-greys the Save button.
  document.body.dispatchEvent(new Event('input',  { bubbles: true }));
  document.body.dispatchEvent(new Event('change', { bubbles: true }));

  // Belt-and-suspenders: poke the CKEditor instance directly in case
  // TDX is listening on the API rather than DOM events.
  fireCKChange();

  console.log('[BYUH AI] 🎯 Surgical Lock: Targeted text node inside CKEditor. Parent is NOT <h1>.');
}

function textToHtml(text) {
  return text.split(/\n{2,}/)
    .map(p => `<p>${p.trim().replace(/\n/g, '<br>')}</p>`)
    .join('');
}

function getTicketContext() {
  let doc, href;
  try {
    doc  = window === window.top ? document             : window.parent.document;
    href = window === window.top ? window.location.href : window.parent.location.href;
  } catch (_) { return { ticketId: null, title: null }; }

  const m = href.match(/[?&]TicketID=(\d+)/i) || href.match(/\/Tickets\/(\d+)/i);
  const selectors = [
    'h1.tdx-subject', '[data-testid="ticket-title"]',
    '.ticket-subject', '.tdx-ticket-title', 'h1', 'h2',
  ];
  let title = null;
  for (const s of selectors) {
    const el = doc.querySelector(s);
    if (el?.textContent.trim().length > 2) { title = el.textContent.trim(); break; }
  }
  const ctx = { ticketId: m?.[1] ?? null, title };
  console.log('[BYUH AI] ✅ Ticket context:', ctx.title ?? '(none)', '| ID:', ctx.ticketId ?? 'none');
  return ctx;
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
