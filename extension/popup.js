'use strict';

// Cross-browser API alias (Chrome / Edge / Firefox).
const ext = (typeof browser !== 'undefined' && browser.runtime)
  ? browser
  : chrome;

const DEFAULT_BACKEND_URL = 'https://sadness-mourner-doctrine.ngrok-free.dev';
const DEFAULT_ROLE        = 'Student ITO CSR Technical Consultant at BYU-Hawaii';
const DEFAULT_TONE        = 'all';
const DEFAULT_HOTKEY      = 'Ctrl+Shift+Y'; // Default fallback hotkey
const DEFAULT_PROMPT_MODE = 'default';      // Default prompt mode

const $ = (id) => document.getElementById(id);

// ── Hotkey Recorder Logic ───────────────────────────────────────
const hotkeyInput = $('customHotkey');
let isRecording = false;

hotkeyInput.addEventListener('click', () => {
    isRecording = true;
    hotkeyInput.value = "Recording...";
    hotkeyInput.style.backgroundColor = "#fff3cd"; // Yellow highlight
});

hotkeyInput.addEventListener('keydown', (e) => {
    if (!isRecording) return;
    e.preventDefault();
    e.stopPropagation();

    // Prevent recording the modifier keys themselves as the trigger key
    if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;

    let keys = [];
    if (e.ctrlKey) keys.push('Ctrl');
    if (e.shiftKey) keys.push('Shift');
    if (e.altKey) keys.push('Alt');
    keys.push(e.key.toUpperCase());

    hotkeyInput.value = keys.join('+');
    hotkeyInput.style.backgroundColor = "#d4edda"; // Green success
    isRecording = false;
});

// ── Load saved settings ─────────────────────────────────────────
function loadSettings() {
  // Added 'promptMode' to the syncKeys
  const syncKeys  = ['backendUrl', 'role', 'tone', 'customHotkey', 'promptMode'];
  const localKeys = ['customSystemPrompt', 'customUserPrompt'];

  Promise.all([
    ext.storage.sync.get(syncKeys),
    ext.storage.local.get(localKeys),
  ]).then(([sync, local]) => {
    $('backendUrl').value         = sync.backendUrl         || DEFAULT_BACKEND_URL;
    $('role').value               = sync.role               || DEFAULT_ROLE;
    $('tone').value               = sync.tone               || DEFAULT_TONE;
    $('customHotkey').value       = sync.customHotkey       || DEFAULT_HOTKEY;
    $('promptMode').value         = sync.promptMode         || DEFAULT_PROMPT_MODE; // Load Mode
    
    $('customSystemPrompt').value = local.customSystemPrompt || '';
    $('customUserPrompt').value   = local.customUserPrompt   || '';
  });
}

loadSettings();

// ── Save ────────────────────────────────────────────────────────
$('save').addEventListener('click', () => {
  const url = $('backendUrl').value.trim().replace(/\/$/, '');

  if (!url.startsWith('http')) {
    showStatus('Backend URL must start with http:// or https://', true);
    return;
  }

  const syncSettings = {
    backendUrl:   url,
    role:         $('role').value.trim(),
    tone:         $('tone').value,
    customHotkey: $('customHotkey').value,
    promptMode:   $('promptMode').value // Save Mode
  };
  
  const localSettings = {
    customSystemPrompt: $('customSystemPrompt').value, 
    customUserPrompt:   $('customUserPrompt').value,
  };

  Promise.all([
    ext.storage.sync.set(syncSettings),
    ext.storage.local.set(localSettings),
  ]).then(() => {
    const sysLen = localSettings.customSystemPrompt.trim().length;
    const usrLen = localSettings.customUserPrompt.trim().length;
    if (syncSettings.promptMode === 'custom' && (sysLen > 0 || usrLen > 0)) {
      showStatus(`Saved — CUSTOM prompts active (sys: ${sysLen}, usr: ${usrLen} chars)`);
    } else {
      showStatus(`Saved — DEFAULT built-in prompts active`);
    }
  });
});

// ── Reset to Defaults ───────────────────────────────────────────
$('reset').addEventListener('click', () => {
  const ok = confirm('Reset Backend URL, role, tone, hotkey, prompt mode, and clear all custom prompts?');
  if (!ok) return;

  Promise.all([
    ext.storage.sync.set({
      backendUrl:   DEFAULT_BACKEND_URL,
      role:         DEFAULT_ROLE,
      tone:         DEFAULT_TONE,
      customHotkey: DEFAULT_HOTKEY,
      promptMode:   DEFAULT_PROMPT_MODE // Reset Mode
    }),
    ext.storage.local.remove(['customSystemPrompt', 'customUserPrompt']),
  ]).then(() => {
    $('backendUrl').value         = DEFAULT_BACKEND_URL;
    $('role').value               = DEFAULT_ROLE;
    $('tone').value               = DEFAULT_TONE;
    $('customHotkey').value       = DEFAULT_HOTKEY;
    $('promptMode').value         = DEFAULT_PROMPT_MODE; // Update UI
    $('customSystemPrompt').value = '';
    $('customUserPrompt').value   = '';
    hotkeyInput.style.backgroundColor = ""; 
    showStatus('Reset to defaults');
  });
});

function showStatus(msg, isError = false) {
  const el = $('status');
  el.textContent = msg;
  el.style.color = isError ? '#dc2626' : '#059669';
  setTimeout(() => { el.textContent = ''; }, 3000);
}