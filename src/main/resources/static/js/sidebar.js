///**
// * Chat History Sidebar
// * Manages conversation list, creation, renaming, deletion.
// * Works alongside your existing chat/AI features.
// */
//
//const Sidebar = (() => {
//  let currentConversationId = null;
//  let currentUser = null;
//
//  // ─── DOM helpers ───────────────────────────────────────────
//  function el(id) { return document.getElementById(id); }
//
//  function createSidebarHTML() {
//    return `
//      <div id="chatSidebar" class="chat-sidebar">
//        <div class="sidebar-header">
//          <span class="sidebar-title">💬 Chat History</span>
//          <button id="newChatBtn" class="new-chat-btn" title="New Chat">＋</button>
//        </div>
//
//        <div id="userInfo" class="user-info hidden">
//          <span id="userName" class="user-name"></span>
//          <button id="logoutBtn" class="logout-btn">Sign out</button>
//        </div>
//
//        <div id="authPrompt" class="auth-prompt">
//          <a href="/login.html" class="auth-link">🔐 Sign in to save history</a>
//        </div>
//
//        <div id="convList" class="conv-list">
//          <div class="conv-loading">Loading...</div>
//        </div>
//      </div>
//
//      <button id="sidebarToggle" class="sidebar-toggle" title="Toggle Sidebar">☰</button>
//    `;
//  }
//
//  // ─── Render conversations ───────────────────────────────────
//  async function loadConversations() {
//    if (!currentUser) return;
//    const listEl = el('convList');
//    try {
//      const data = await ChatAPI.listConversations(0, 50);
//      listEl.innerHTML = '';
//
//      if (data.items.length === 0) {
//        listEl.innerHTML = '<div class="conv-empty">No conversations yet</div>';
//        return;
//      }
//
//      data.items.forEach(conv => {
//        const item = document.createElement('div');
//        item.className = 'conv-item' + (conv.id === currentConversationId ? ' active' : '');
//        item.dataset.id = conv.id;
//
//        item.innerHTML = `
//          <span class="conv-title" title="${escapeHtml(conv.title)}">${escapeHtml(conv.title)}</span>
//          <div class="conv-actions">
//            <button class="conv-btn rename-btn" title="Rename">✏️</button>
//            <button class="conv-btn delete-btn" title="Delete">🗑️</button>
//          </div>
//        `;
//
//        item.querySelector('.conv-title').addEventListener('click', () => loadConversation(conv));
//        item.querySelector('.rename-btn').addEventListener('click', (e) => {
//          e.stopPropagation();
//          renameConversation(conv, item);
//        });
//        item.querySelector('.delete-btn').addEventListener('click', (e) => {
//          e.stopPropagation();
//          deleteConversation(conv.id);
//        });
//
//        listEl.appendChild(item);
//      });
//    } catch (err) {
//      listEl.innerHTML = '<div class="conv-error">Failed to load history</div>';
//      console.error('Sidebar load error:', err);
//    }
//  }
//
//  // ─── Load a conversation ────────────────────────────────────
//  async function loadConversation(conv) {
//    currentConversationId = conv.id;
//    document.querySelectorAll('.conv-item').forEach(i => i.classList.remove('active'));
//    const item = document.querySelector(`.conv-item[data-id="${conv.id}"]`);
//    if (item) item.classList.add('active');
//
//    // Load messages and render into chat window
//    try {
//      const data = await ChatAPI.listMessages(conv.id, 0, 200);
//      if (typeof window.renderChatHistory === 'function') {
//        window.renderChatHistory(data.items);
//      }
//    } catch (err) {
//      console.error('Failed to load messages:', err);
//    }
//
//    // Notify app
//    if (typeof window.onConversationSelected === 'function') {
//      window.onConversationSelected(conv);
//    }
//
//    localStorage.setItem('activeConversationId', conv.id);
//  }
//
//  // ─── New chat ───────────────────────────────────────────────
//  async function newChat() {
//    if (!currentUser) {
//      window.location.href = '/login.html';
//      return;
//    }
//    try {
//      const conv = await ChatAPI.createConversation(null);
//      currentConversationId = conv.id;
//      await loadConversations();
//      localStorage.setItem('activeConversationId', conv.id);
//
//      if (typeof window.onNewConversation === 'function') {
//        window.onNewConversation(conv);
//      }
//    } catch (err) {
//      console.error('New chat failed:', err);
//    }
//  }
//
//  // ─── Rename ─────────────────────────────────────────────────
//  async function renameConversation(conv, itemEl) {
//    const titleEl = itemEl.querySelector('.conv-title');
//    const oldTitle = conv.title;
//
//    titleEl.contentEditable = 'true';
//    titleEl.focus();
//
//    const range = document.createRange();
//    range.selectNodeContents(titleEl);
//    window.getSelection().removeAllRanges();
//    window.getSelection().addRange(range);
//
//    const save = async () => {
//      titleEl.contentEditable = 'false';
//      const newTitle = titleEl.textContent.trim();
//      if (!newTitle || newTitle === oldTitle) {
//        titleEl.textContent = oldTitle;
//        return;
//      }
//      try {
//        const updated = await ChatAPI.rename(conv.id, newTitle);
//        conv.title = updated.title;
//        titleEl.textContent = updated.title;
//      } catch {
//        titleEl.textContent = oldTitle;
//      }
//    };
//
//    titleEl.addEventListener('blur', save, { once: true });
//    titleEl.addEventListener('keydown', (e) => {
//      if (e.key === 'Enter') { e.preventDefault(); titleEl.blur(); }
//      if (e.key === 'Escape') { titleEl.textContent = oldTitle; titleEl.blur(); }
//    });
//  }
//
//  // ─── Delete ─────────────────────────────────────────────────
//  async function deleteConversation(id) {
//    if (!confirm('Delete this conversation? This cannot be undone.')) return;
//    try {
//      await ChatAPI.delete(id);
//      if (currentConversationId === id) {
//        currentConversationId = null;
//        localStorage.removeItem('activeConversationId');
//        if (typeof window.onConversationDeleted === 'function') {
//          window.onConversationDeleted(id);
//        }
//      }
//      await loadConversations();
//    } catch (err) {
//      console.error('Delete failed:', err);
//    }
//  }
//
//  // ─── Auto-save message ──────────────────────────────────────
//  async function autoSaveMessage(content, role = 'user') {
//    if (!currentUser || !currentConversationId) return;
//    try {
//      await ChatAPI.saveMessage(currentConversationId, content, role);
//      if (role === 'user') await loadConversations(); // refresh for title update
//    } catch (err) {
//      console.error('Auto-save failed:', err);
//    }
//  }
//
//  // ─── Expose auto-save for existing chat logic ───────────────
//  window.autoSaveMessage = autoSaveMessage;
//  window.getCurrentConversationId = () => currentConversationId;
//
//  // ─── Init ───────────────────────────────────────────────────
//  async function init() {
//    // Inject sidebar HTML
//    const sidebarContainer = document.createElement('div');
//    sidebarContainer.innerHTML = createSidebarHTML();
//    document.body.prepend(sidebarContainer);
//
//    // Toggle sidebar
//    el('sidebarToggle').addEventListener('click', () => {
//      el('chatSidebar').classList.toggle('collapsed');
//    });
//
//    // New chat button
//    el('newChatBtn').addEventListener('click', newChat);
//
//    // Check auth
//    currentUser = await AuthAPI.me();
//
//    if (currentUser) {
//      el('userInfo').classList.remove('hidden');
//      el('authPrompt').classList.add('hidden');
//      el('userName').textContent = currentUser.fullName || currentUser.email;
//
//      el('logoutBtn').addEventListener('click', async () => {
//        await AuthAPI.logout();
//        window.location.reload();
//      });
//
//      await loadConversations();
//
//      // Restore last active conversation
//      const savedId = localStorage.getItem('activeConversationId');
//      if (savedId) {
//        const conv = { id: savedId, title: '' };
//        await loadConversation(conv);
//      }
//    } else {
//      el('convList').innerHTML = '';
//    }
//  }
//
//  function escapeHtml(text) {
//    return text
//      .replace(/&/g, '&amp;')
//      .replace(/</g, '&lt;')
//      .replace(/>/g, '&gt;')
//      .replace(/"/g, '&quot;');
//  }
//
//  return { init, newChat, loadConversations, autoSaveMessage };
//})();
//
//document.addEventListener('DOMContentLoaded', () => Sidebar.init());



/**
 * Claude-style Chat History Sidebar
 * - Auto-saves analysis results to history
 * - Shows login/signup for guests
 * - Full CRUD on conversations
 */

const Sidebar = (() => {
  let currentConversationId = null;
  let currentUser = null;

  // ─── DOM helper ──────────────────────────────────────────────
  function el(id) { return document.getElementById(id); }

  // ─── Escape HTML ─────────────────────────────────────────────
  function esc(text) {
    if (!text) return '';
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ─── Relative time ───────────────────────────────────────────
  function relativeTime(isoString) {
    if (!isoString) return '';
    const now  = Date.now();
    const then = new Date(isoString).getTime();
    const diff = Math.floor((now - then) / 1000);
    if (diff < 60)     return 'Just now';
    if (diff < 3600)   return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400)  return Math.floor(diff / 3600) + 'h ago';
    if (diff < 604800) return Math.floor(diff / 86400) + 'd ago';
    return new Date(isoString).toLocaleDateString();
  }

  // ─── Group conversations by date ─────────────────────────────
  function groupByDate(items) {
    const groups = { Today: [], Yesterday: [], 'This Week': [], Older: [] };
    const now   = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today - 86400000);
    const weekAgo   = new Date(today - 6 * 86400000);

    for (const item of items) {
      const d = new Date(item.updatedAt || item.createdAt);
      const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      if (day >= today)          groups['Today'].push(item);
      else if (day >= yesterday) groups['Yesterday'].push(item);
      else if (day >= weekAgo)   groups['This Week'].push(item);
      else                       groups['Older'].push(item);
    }
    return groups;
  }

  // ─── Render sidebar HTML ──────────────────────────────────────
  function buildSidebar() {
    const wrap = document.createElement('div');
    wrap.id = 'sidebarWrap';
    wrap.innerHTML = `
      <!-- Overlay for mobile -->
      <div id="sidebarOverlay" class="sidebar-overlay" onclick="Sidebar.close()"></div>

      <aside id="sidebar" class="sidebar">

        <!-- Header -->
        <div class="sidebar-header">
          <div class="sidebar-logo">
            <span class="logo-icon">🚀</span>
            <span class="logo-text">DevOpsPilot</span>
          </div>
          <button class="sidebar-close" onclick="Sidebar.close()" title="Close">✕</button>
        </div>

        <!-- New Analysis button -->
        <button class="new-analysis-btn" onclick="startNewAnalysis()">
          <span class="btn-plus">+</span>
          <span>New Analysis</span>
        </button>

        <!-- Navigation -->
        <nav class="sidebar-nav">
          <div class="nav-label">Tools</div>
          <div class="nav-item active" data-tab="repo"      onclick="switchTab('repo')">
            <span class="nav-icon">🔗</span><span>GitHub URL</span>
          </div>
          <div class="nav-item" data-tab="upload"   onclick="switchTab('upload')">
            <span class="nav-icon">📁</span><span>ZIP Upload</span>
          </div>
          <div class="nav-item" data-tab="diagram"  onclick="switchTab('diagram')">
            <span class="nav-icon">🗺️</span><span>Architecture</span>
          </div>
          <div class="nav-item" data-tab="apidocs"  onclick="switchTab('apidocs')">
            <span class="nav-icon">📄</span><span>API Docs</span>
          </div>
          <div class="nav-item" data-tab="debug"    onclick="switchTab('debug')">
            <span class="nav-icon">🐛</span><span>Debug Error</span>
          </div>
        </nav>

        <!-- History section -->
        <div class="history-section">

          <div class="history-header">
            <span class="nav-label" style="padding:0">History</span>
          </div>

          <!-- Guest: auth prompt -->
          <div id="historyAuthPrompt" class="history-auth-prompt hidden">
            <p class="history-auth-text">Sign in to save your analysis history</p>
            <div class="history-auth-btns">
              <a href="/login.html"  class="auth-small-btn">Sign In</a>
              <a href="/signup.html" class="auth-small-btn auth-small-btn--outline">Sign Up</a>
            </div>
          </div>

          <!-- Signed-in: conversation list -->
          <div id="historyList" class="history-list hidden">
            <div class="history-loading">Loading history…</div>
          </div>

        </div>

        <!-- Footer -->
        <div class="sidebar-footer">

          <!-- Signed-in user info -->
          <div id="sidebarUserInfo" class="sidebar-user-info hidden">
            <div id="userAvatar" class="user-avatar">?</div>
            <div class="user-details">
              <div id="userDisplayName" class="user-name">—</div>
              <div id="userDisplayEmail" class="user-email">—</div>
            </div>
            <button class="logout-icon-btn" title="Sign out" id="sidebarLogoutBtn">↩</button>
          </div>

          <!-- Footer bottom row (theme toggle) -->
          <div class="sidebar-footer-bottom">
            <span class="sidebar-footer-text">DevOpsPilot AI</span>
            <button class="theme-toggle-btn" onclick="toggleTheme()" title="Toggle theme">
              <span id="themeIcon">🌙</span>
            </button>
          </div>

        </div>
      </aside>
    `;
    return wrap;
  }

  // ─── Load & render conversations ──────────────────────────────
  async function loadConversations() {
    if (!currentUser) return;
    const listEl = el('historyList');
    if (!listEl) return;

    try {
      const data = await ChatAPI.listConversations(0, 100);
      listEl.innerHTML = '';

      if (!data.items || data.items.length === 0) {
        listEl.innerHTML = '<div class="history-empty">No history yet.<br><small>Run an analysis to start.</small></div>';
        return;
      }

      const groups = groupByDate(data.items);

      for (const [label, items] of Object.entries(groups)) {
        if (items.length === 0) continue;

        const groupLabel = document.createElement('div');
        groupLabel.className = 'history-group-label';
        groupLabel.textContent = label;
        listEl.appendChild(groupLabel);

        for (const conv of items) {
          listEl.appendChild(buildConvItem(conv));
        }
      }

    } catch (err) {
      if (listEl) listEl.innerHTML = '<div class="history-error">Failed to load history</div>';
      console.error('[Sidebar] load error:', err);
    }
  }

  // ─── Build a single conversation row ──────────────────────────
  function buildConvItem(conv) {
    const item = document.createElement('div');
    item.className = 'history-item' + (conv.id === currentConversationId ? ' active' : '');
    item.dataset.id = conv.id;

    item.innerHTML = `
      <span class="history-item-icon">💬</span>
      <span class="history-item-title" title="${esc(conv.title)}">${esc(conv.title)}</span>
      <div class="history-item-actions">
        <button class="history-action-btn rename-btn" title="Rename">✏️</button>
        <button class="history-action-btn delete-btn delete" title="Delete">🗑️</button>
      </div>
    `;

    // Click title → load conversation
    item.querySelector('.history-item-title').addEventListener('click', (e) => {
      if (item.querySelector('.history-item-title').contentEditable === 'true') return;
      selectConversation(conv, item);
    });

    // Rename
    item.querySelector('.rename-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      startRename(conv, item);
    });

    // Delete
    item.querySelector('.delete-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      deleteConversation(conv.id);
    });

    return item;
  }

  // ─── Select / load conversation ───────────────────────────────
  async function selectConversation(conv, itemEl) {
    currentConversationId = conv.id;
    localStorage.setItem('activeConversationId', conv.id);

    // Highlight
    document.querySelectorAll('.history-item').forEach(i => i.classList.remove('active'));
    if (itemEl) itemEl.classList.add('active');

    // Load messages
    try {
      const data = await ChatAPI.listMessages(conv.id, 0, 200);
      if (typeof window.renderChatHistory === 'function') {
        window.renderChatHistory(data.items, conv);
      }
    } catch (err) {
      console.error('[Sidebar] load messages error:', err);
    }

    if (typeof window.onConversationSelected === 'function') {
      window.onConversationSelected(conv);
    }

    Sidebar.close(); // close on mobile
  }

  // ─── Inline rename ────────────────────────────────────────────
  function startRename(conv, itemEl) {
    const titleEl = itemEl.querySelector('.history-item-title');
    const old = conv.title;

    titleEl.contentEditable = 'true';
    titleEl.focus();

    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(titleEl);
    sel.removeAllRanges();
    sel.addRange(range);

    const save = async () => {
      titleEl.contentEditable = 'false';
      const newTitle = titleEl.textContent.trim();
      if (!newTitle || newTitle === old) { titleEl.textContent = old; return; }
      try {
        const updated = await ChatAPI.rename(conv.id, newTitle);
        conv.title = updated.title;
        titleEl.textContent = updated.title;
        titleEl.title = updated.title;
      } catch {
        titleEl.textContent = old;
      }
    };

    titleEl.addEventListener('blur', save, { once: true });
    titleEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter')  { e.preventDefault(); titleEl.blur(); }
      if (e.key === 'Escape') { titleEl.textContent = old; titleEl.blur(); }
    });
  }

  // ─── Delete conversation ──────────────────────────────────────
  async function deleteConversation(id) {
    if (!confirm('Delete this conversation? This cannot be undone.')) return;
    try {
      await ChatAPI.delete(id);
      if (currentConversationId === id) {
        currentConversationId = null;
        localStorage.removeItem('activeConversationId');
        if (typeof window.onConversationDeleted === 'function') {
          window.onConversationDeleted(id);
        }
      }
      await loadConversations();
    } catch (err) {
      console.error('[Sidebar] delete error:', err);
    }
  }

  // ─── New chat / conversation ──────────────────────────────────
  async function newConversation(title) {
    if (!currentUser) return null;
    try {
      const conv = await ChatAPI.createConversation(title || null);
      currentConversationId = conv.id;
      localStorage.setItem('activeConversationId', conv.id);
      await loadConversations();
      highlightActive();
      return conv;
    } catch (err) {
      console.error('[Sidebar] newConversation error:', err);
      return null;
    }
  }

  function highlightActive() {
    document.querySelectorAll('.history-item').forEach(i => {
      i.classList.toggle('active', i.dataset.id === currentConversationId);
    });
  }

  // ─── Auto-save analysis result ────────────────────────────────
  // Called by app.js after every successful analysis
  async function saveAnalysisResult(type, inputLabel, resultSummary) {
    if (!currentUser) return;
    try {
      // Create a new conversation titled after what was analysed
      const title = buildTitle(type, inputLabel);
      const conv  = await newConversation(title);
      if (!conv) return;

      // Save user "message" = what they submitted
      await ChatAPI.saveMessage(conv.id, `**${type}**: ${inputLabel}`, 'user');

      // Save assistant "message" = summary of result
      if (resultSummary) {
        await ChatAPI.saveMessage(conv.id, resultSummary, 'assistant');
      }

      await loadConversations();
      highlightActive();

    } catch (err) {
      console.error('[Sidebar] saveAnalysisResult error:', err);
    }
  }

  function buildTitle(type, inputLabel) {
    const short = (inputLabel || '').replace('https://github.com/', '').split('/').slice(0, 2).join('/');
    const label = short.length > 0 ? short : inputLabel;
    const trimmed = label.length > 44 ? label.substring(0, 44) + '…' : label;
    return `[${type}] ${trimmed}`;
  }

  // Expose to window so app.js can call it
  window.saveAnalysisResult = saveAnalysisResult;
  window.getCurrentConversationId = () => currentConversationId;

  // ─── Open / Close (mobile) ────────────────────────────────────
  function open() {
    el('sidebar') && el('sidebar').classList.add('open');
    el('sidebarOverlay') && el('sidebarOverlay').classList.add('open');
  }

  function close() {
    el('sidebar') && el('sidebar').classList.remove('open');
    el('sidebarOverlay') && el('sidebarOverlay').classList.remove('open');
  }

  // ─── Init ─────────────────────────────────────────────────────
  async function init() {
    // Inject sidebar
    document.body.prepend(buildSidebar());

    // Mobile hamburger (topbar button with id="hamburgerBtn" in index.html)
    const ham = el('hamburgerBtn');
    if (ham) ham.addEventListener('click', open);

    // Check auth
    currentUser = await AuthAPI.me();

    const historyList       = el('historyList');
    const historyAuthPrompt = el('historyAuthPrompt');
    const sidebarUserInfo   = el('sidebarUserInfo');

    if (currentUser) {
      // Show user info
      if (sidebarUserInfo) sidebarUserInfo.classList.remove('hidden');
      if (historyList)     historyList.classList.remove('hidden');
      if (historyAuthPrompt) historyAuthPrompt.classList.add('hidden');

      // Avatar initials
      const avatarEl = el('userAvatar');
      if (avatarEl) {
        const initials = (currentUser.fullName || currentUser.email || '?')
          .split(' ').map(w => w[0]).join('').toUpperCase().substring(0, 2);
        avatarEl.textContent = initials;
      }

      const nameEl  = el('userDisplayName');
      const emailEl = el('userDisplayEmail');
      if (nameEl)  nameEl.textContent  = currentUser.fullName  || '';
      if (emailEl) emailEl.textContent = currentUser.email || '';

      // Logout
      const logoutBtn = el('sidebarLogoutBtn');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
          await AuthAPI.logout();
          window.location.reload();
        });
      }

      await loadConversations();

      // Restore last active
      const savedId = localStorage.getItem('activeConversationId');
      if (savedId) {
        currentConversationId = savedId;
        highlightActive();
      }

    } else {
      // Guest
      if (historyAuthPrompt) historyAuthPrompt.classList.remove('hidden');
      if (historyList)       historyList.classList.add('hidden');
      if (sidebarUserInfo)   sidebarUserInfo.classList.add('hidden');
    }
  }

  return { init, open, close, loadConversations, saveAnalysisResult, newConversation };

})();

document.addEventListener('DOMContentLoaded', () => Sidebar.init());
