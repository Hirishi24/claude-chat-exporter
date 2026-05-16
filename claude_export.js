/**
 * ============================================================
 *  Claude Conversation Exporter
 * ============================================================
 *  Author      : Hirishi
 *  Created     : 2025
 *  Description : Exports Claude.ai conversations to a Markdown
 *                (.md) file, including both human messages and
 *                Claude responses with timestamps.
 *
 *  Features:
 *   - Intercepts clipboard to capture message content
 *   - Fetches timestamps from Claude's internal API
 *   - Fallback selectors in case Claude's UI changes
 *   - Safe re-run: guard prevents duplicate instances
 *   - Outputs clean Markdown with You / Claude sections
 *
 *  Usage:
 *   Paste this entire script into the browser DevTools
 *   console while on a Claude.ai conversation page.
 * ============================================================
 */

(function () {

  // ── GUARD: prevent running two instances at once ──────────────────────────
  if (window.__claudeExporterActive) {
    console.warn('[Exporter] Already running – ignoring duplicate call.');
    return;
  }
  window.__claudeExporterActive = true;

  // ── CLIPBOARD: always save the REAL native function, never an intercepted one
  if (!window.__nativeClipboardWrite) {
    window.__nativeClipboardWrite = navigator.clipboard.writeText.bind(navigator.clipboard);
  }
  const nativeWrite = window.__nativeClipboardWrite;

  // ── STATE ─────────────────────────────────────────────────────────────────
  const humanMessages    = [];
  const claudeResponses  = [];
  let   currentCapture   = claudeResponses;
  let   interceptorOn    = true;
  let   conversationData = null;

  // ── SELECTORS (arrays = fallbacks tried in order) ─────────────────────────
  // Each selector is tried in order; first match wins.
  const SEL = {
    actionGroup : [
      '[role="group"][aria-label="Message actions"]',
      '[role="toolbar"]'
    ],
    copyButton  : [
      'button[data-testid="action-bar-copy"]',
      'button[aria-label*="Copy"]',
      'button[title*="Copy"]'
    ],
    feedbackBtn : [
      'button[aria-label="Give positive feedback"]',
      'button[aria-label*="feedback"]',
      'button[data-testid*="feedback"]'
    ],
    title       : [
      '[data-testid="chat-title-button"] .truncate',
      'button[data-testid="chat-title-button"] div.truncate',
      '[role="heading"]'
    ]
  };

  const DELAY_BETWEEN_CLICKS = 120;   // ms between copy-button clicks
  const CAPTURE_TIMEOUT_MS   = 3000;  // max wait for clipboard captures

  // ── UTILITIES ─────────────────────────────────────────────────────────────

  function log(icon, msg) {
    console.log(`[Exporter] ${icon} ${msg}`);
  }

  function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
  }

  function formatTimestamp(iso) {
    if (!iso) return null;
    try {
      return new Date(iso).toLocaleString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric',
        hour: 'numeric', minute: '2-digit'
      });
    } catch (_) { return null; }
  }

  function sanitizeFilename(name) {
    return name
      .replace(/[<>:"/\\|?*]/g, '_')
      .replace(/\s+/g, '_')
      .replace(/_{2,}/g, '_')
      .replace(/^_+|_+$/g, '')
      .toLowerCase()
      .substring(0, 100);
  }

  // Find first matching element from a list of CSS selectors.
  // searchRoot lets you scope to a subtree (e.g. a message group).
  function findElement(selectors, searchRoot = document) {
    for (const sel of selectors) {
      try {
        const el = searchRoot.querySelector(sel);
        if (el) return el;
      } catch (_) { /* bad selector – skip */ }
    }
    return null;
  }

  function findAllElements(selectors, searchRoot = document) {
    for (const sel of selectors) {
      try {
        const els = searchRoot.querySelectorAll(sel);
        if (els.length) return Array.from(els);
      } catch (_) { /* bad selector – skip */ }
    }
    return [];
  }

  // ── STATUS BAR ────────────────────────────────────────────────────────────

  const statusBar = document.createElement('div');
  statusBar.style.cssText = `
    position:fixed; top:10px; right:10px; z-index:999999;
    background:#2196F3; color:#fff; padding:10px 16px;
    border-radius:8px; font-family:'Courier New',monospace; font-size:12px;
    box-shadow:0 4px 14px rgba(0,0,0,.3); max-width:360px;
    line-height:1.5; word-wrap:break-word;
    border:2px solid rgba(255,255,255,.25);
    transition:background .3s;
  `;
  document.body.appendChild(statusBar);

  function setStatus(text, color = '#2196F3') {
    statusBar.textContent = text;
    statusBar.style.background = color;
    log('ℹ', text);
  }

  function updateCounts() {
    statusBar.textContent = `👤 ${humanMessages.length} captured  |  🤖 ${claudeResponses.length} captured`;
  }

  // ── CLIPBOARD INTERCEPTOR ─────────────────────────────────────────────────
  // Intercept writeText and route to whichever array is active.
  // We also call the native function so the real clipboard still works.

  navigator.clipboard.writeText = function (text) {
    if (interceptorOn && text) {
      const isHuman = (currentCapture === humanMessages);
      currentCapture.push({ type: isHuman ? 'user' : 'claude', content: text });
      log('📋', `Captured ${isHuman ? 'human' : 'claude'} message #${currentCapture.length}`);
      updateCounts();
    }
    return Promise.resolve();   // interceptor handled it; skip native write during export
  };

  // ── API DATA ──────────────────────────────────────────────────────────────

  async function fetchConversationData() {
    try {
      const conversationId = window.location.pathname.split('/').pop();
      const orgId = document.cookie.match(/lastActiveOrg=([^;]+)/)?.[1];

      if (!conversationId || !orgId) {
        throw new Error('Could not read conversation ID or org ID');
      }

      const url =
        `/api/organizations/${orgId}/chat_conversations/${conversationId}` +
        `?tree=true&rendering_mode=messages&render_all_tools=true`;

      const res = await fetch(url, {
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!res.ok) throw new Error(`API ${res.status}: ${res.statusText}`);

      const data = await res.json();
      log('✅', 'Conversation metadata fetched');
      return data;

    } catch (err) {
      log('⚠', `API fetch skipped (no timestamps): ${err.message}`);
      return null;
    }
  }

  // Build content → timestamp map from API response (human messages only).
  // Matching by content avoids index misalignment from hidden system messages.
  function buildTimestampMap(data) {
    const map = new Map();
    if (!data?.chat_messages) return map;

    for (const msg of data.chat_messages) {
      if (msg.sender !== 'human') continue;
      const text = msg.content?.map(c => c.text ?? '').join('').trim();
      const ts   = formatTimestamp(msg.created_at);
      if (text && ts) map.set(text, ts);
    }

    log('⏰', `Timestamps found for ${map.size} human messages`);
    return map;
  }

  function getConversationTitle() {
    if (conversationData?.name) {
      const t = conversationData.name.trim();
      if (t && t !== 'New conversation' && t.length > 3) return sanitizeFilename(t);
    }
    const el = findElement(SEL.title);
    const t  = el?.textContent?.trim();
    if (t && t !== 'Claude' && !t.includes('New conversation') && t.length > 3) {
      return sanitizeFilename(t);
    }
    return 'claude_conversation';
  }

  // ── BUTTON FINDING ────────────────────────────────────────────────────────
  // This is the KEY fix from Script 2:
  // We search INSIDE each action group (not the whole document).
  // Claude responses have a feedback button; human messages do not.

  function getCopyButtons(wantClaudeMessages) {
    const groups  = findAllElements(SEL.actionGroup);
    const buttons = [];

    if (!groups.length) {
      log('❌', 'No message action groups found. UI may have changed.');
      return buttons;
    }

    for (const group of groups) {
      // Check for feedback button INSIDE this group
      const hasFeedback = !!findElement(SEL.feedbackBtn, group);

      if (hasFeedback === wantClaudeMessages) {
        // Find copy button INSIDE this group
        const copyBtn = findElement(SEL.copyButton, group);
        if (copyBtn) buttons.push(copyBtn);
      }
    }

    const label = wantClaudeMessages ? 'Claude' : 'Human';
    log('🔎', `Found ${buttons.length} ${label} copy buttons`);
    return buttons;
  }

  // ── CLICKING ──────────────────────────────────────────────────────────────

  async function clickButtons(buttons, label) {
    for (let i = 0; i < buttons.length; i++) {
      try {
        const btn = buttons[i];
        btn.scrollIntoView({ behavior: 'instant', block: 'nearest' });
        await sleep(30);
        btn.click();
        log('🖱', `Clicked ${label} button ${i + 1}/${buttons.length}`);
      } catch (err) {
        log('⚠', `Button ${i + 1} click failed: ${err.message}`);
      }

      if (i < buttons.length - 1) await sleep(DELAY_BETWEEN_CLICKS);
    }
  }

  // Wait until targetArray has at least expectedCount items (or timeout).
  async function waitForCaptures(targetArray, expectedCount) {
    const interval = 80;
    let elapsed    = 0;

    while (elapsed < CAPTURE_TIMEOUT_MS) {
      if (targetArray.length >= expectedCount) {
        log('✅', `All ${expectedCount} messages captured (${elapsed}ms)`);
        return;
      }
      await sleep(interval);
      elapsed += interval;
    }

    log('⚠', `Timeout – captured ${targetArray.length}/${expectedCount}`);
  }

  // ── MARKDOWN BUILDER ──────────────────────────────────────────────────────

  function buildMarkdown(timestamps) {
    let md = `# Claude Conversation Export\n\n`;
    md    += `*Exported on ${new Date().toLocaleString()}*\n\n---\n\n`;

    const len = Math.max(humanMessages.length, claudeResponses.length);

    for (let i = 0; i < len; i++) {
      if (i < humanMessages.length && humanMessages[i].content) {
        const content = humanMessages[i].content.trim();
        const ts      = timestamps?.get(content);
        const header  = ts ? `## You (${ts})` : `## You`;
        md += `${header}\n\n${content}\n\n`;
      }

      if (i < claudeResponses.length && claudeResponses[i].content) {
        md += `## Claude\n\n${claudeResponses[i].content.trim()}\n\n`;
      }

      if (i < len - 1) md += `---\n\n`;
    }

    return md;
  }

  // ── DOWNLOAD ──────────────────────────────────────────────────────────────

  function downloadMarkdown(content, filename) {
    const blob = new Blob([content], { type: 'text/markdown' });
    const a    = document.createElement('a');
    a.href     = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
    log('💾', `Downloaded: ${filename}`);
  }

  // ── CLEANUP ───────────────────────────────────────────────────────────────

  function cleanup() {
    interceptorOn = false;
    navigator.clipboard.writeText = nativeWrite;
    window.__claudeExporterActive = false;

    if (document.body.contains(statusBar)) {
      document.body.removeChild(statusBar);
    }

    log('🧹', 'Cleanup done – exporter ready to run again');
  }

  // ── MAIN FLOW ─────────────────────────────────────────────────────────────

  async function runExport() {
    try {

      // Step 1 – fetch metadata (timestamps + title)
      setStatus('⏳ Fetching conversation data…');
      conversationData       = await fetchConversationData();
      const timestamps       = buildTimestampMap(conversationData);

      // Step 2 – discover buttons
      setStatus('🔎 Scanning messages…');
      const humanButtons  = getCopyButtons(false);
      const claudeButtons = getCopyButtons(true);
      const total         = humanButtons.length + claudeButtons.length;

      if (total === 0) {
        throw new Error('No copy buttons found – try scrolling through all messages first');
      }

      log('📊', `${humanButtons.length} human + ${claudeButtons.length} Claude buttons`);

      // Step 3 – capture human messages
      setStatus('📥 Copying your messages…', '#FF9800');
      currentCapture = humanMessages;
      await clickButtons(humanButtons, 'Human');
      await waitForCaptures(humanMessages, humanButtons.length);

      // Step 4 – capture Claude responses
      setStatus('📥 Copying Claude responses…', '#FF9800');
      currentCapture = claudeResponses;
      await clickButtons(claudeButtons, 'Claude');
      await waitForCaptures(claudeResponses, claudeButtons.length);

      // Step 5 – build and save
      const captured = humanMessages.length + claudeResponses.length;
      if (captured === 0) throw new Error('No text was captured from clipboard');

      const markdown = buildMarkdown(timestamps);
      const filename = `${getConversationTitle()}.md`;
      downloadMarkdown(markdown, filename);

      setStatus(`✅ Saved: ${filename}`, '#4CAF50');
      log('🎉', `Export done – ${humanMessages.length} human, ${claudeResponses.length} Claude`);

    } catch (err) {
      log('💥', `Export failed: ${err.message}`);
      setStatus(`❌ ${err.message}`, '#f44336');
    } finally {
      setTimeout(cleanup, 4000);
    }
  }

  // Slight delay so the page finishes any pending renders before we start
  setTimeout(runExport, 800);

})();