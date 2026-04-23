/**
 * Chat History Sidebar
 * Manages conversation list, creation, renaming, deletion.
 * Works alongside your existing chat/AI features.
 */

const Sidebar = (() => {
  let currentConversationId = null;
  let currentUser = null;

  // ─── DOM helpers ───────────────────────────────────────────
  function el(id) { return document.getElementById(id); }

  function createSidebarHTML() {
    return `
      <div id="chatSidebar" class="chat-sidebar">
        <div class="sidebar-header">
          <span class="sidebar-title">💬 Chat History</span>
          <button id="newChatBtn" class="new-chat-btn" title="New Chat">＋</button>
        </div>

        <div id="userInfo" class="user-info hidden">
          <span id="userName" class="user-name"></span>
          <button id="logoutBtn" class="logout-btn">Sign out</button>
        </div>

        <div id="authPrompt" class="auth-prompt">
          <a href="/login.html" class="auth-link">🔐 Sign in to save history</a>
        </div>

        <div id="convList" class="conv-list">
          <div class="conv-loading">Loading...</div>
        </div>
      </div>

      <button id="sidebarToggle" class="sidebar-toggle" title="Toggle Sidebar">☰</button>
    `;
  }

  // ─── Render conversations ───────────────────────────────────
  async function loadConversations() {
    if (!currentUser) return;
    const listEl = el('convList');
    try {
      const data = await ChatAPI.listConversations(0, 50);
      listEl.innerHTML = '';

      if (data.items.length === 0) {
        listEl.innerHTML = '<div class="conv-empty">No conversations yet</div>';
        return;
      }

      data.items.forEach(conv => {
        const item = document.createElement('div');
        item.className = 'conv-item' + (conv.id === currentConversationId ? ' active' : '');
        item.dataset.id = conv.id;

        item.innerHTML = `
          <span class="conv-title" title="${escapeHtml(conv.title)}">${escapeHtml(conv.title)}</span>
          <div class="conv-actions">
            <button class="conv-btn rename-btn" title="Rename">✏️</button>
            <button class="conv-btn delete-btn" title="Delete">🗑️</button>
          </div>
        `;

        item.querySelector('.conv-title').addEventListener('click', () => loadConversation(conv));
        item.querySelector('.rename-btn').addEventListener('click', (e) => {
          e.stopPropagation();
          renameConversation(conv, item);
        });
        item.querySelector('.delete-btn').addEventListener('click', (e) => {
          e.stopPropagation();
          deleteConversation(conv.id);
        });

        listEl.appendChild(item);
      });
    } catch (err) {
      listEl.innerHTML = '<div class="conv-error">Failed to load history</div>';
      console.error('Sidebar load error:', err);
    }
  }

  // ─── Load a conversation ────────────────────────────────────
  async function loadConversation(conv) {
    currentConversationId = conv.id;
    document.querySelectorAll('.conv-item').forEach(i => i.classList.remove('active'));
    const item = document.querySelector(`.conv-item[data-id="${conv.id}"]`);
    if (item) item.classList.add('active');

    // Load messages and render into chat window
    try {
      const data = await ChatAPI.listMessages(conv.id, 0, 200);
      if (typeof window.renderChatHistory === 'function') {
        window.renderChatHistory(data.items);
      }
    } catch (err) {
      console.error('Failed to load messages:', err);
    }

    // Notify app
    if (typeof window.onConversationSelected === 'function') {
      window.onConversationSelected(conv);
    }

    localStorage.setItem('activeConversationId', conv.id);
  }

  // ─── New chat ───────────────────────────────────────────────
  async function newChat() {
    if (!currentUser) {
      window.location.href = '/login.html';
      return;
    }
    try {
      const conv = await ChatAPI.createConversation(null);
      currentConversationId = conv.id;
      await loadConversations();
      localStorage.setItem('activeConversationId', conv.id);

      if (typeof window.onNewConversation === 'function') {
        window.onNewConversation(conv);
      }
    } catch (err) {
      console.error('New chat failed:', err);
    }
  }

  // ─── Rename ─────────────────────────────────────────────────
  async function renameConversation(conv, itemEl) {
    const titleEl = itemEl.querySelector('.conv-title');
    const oldTitle = conv.title;

    titleEl.contentEditable = 'true';
    titleEl.focus();

    const range = document.createRange();
    range.selectNodeContents(titleEl);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);

    const save = async () => {
      titleEl.contentEditable = 'false';
      const newTitle = titleEl.textContent.trim();
      if (!newTitle || newTitle === oldTitle) {
        titleEl.textContent = oldTitle;
        return;
      }
      try {
        const updated = await ChatAPI.rename(conv.id, newTitle);
        conv.title = updated.title;
        titleEl.textContent = updated.title;
      } catch {
        titleEl.textContent = oldTitle;
      }
    };

    titleEl.addEventListener('blur', save, { once: true });
    titleEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); titleEl.blur(); }
      if (e.key === 'Escape') { titleEl.textContent = oldTitle; titleEl.blur(); }
    });
  }

  // ─── Delete ─────────────────────────────────────────────────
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
      console.error('Delete failed:', err);
    }
  }

  // ─── Auto-save message ──────────────────────────────────────
  async function autoSaveMessage(content, role = 'user') {
    if (!currentUser || !currentConversationId) return;
    try {
      await ChatAPI.saveMessage(currentConversationId, content, role);
      if (role === 'user') await loadConversations(); // refresh for title update
    } catch (err) {
      console.error('Auto-save failed:', err);
    }
  }

  // ─── Expose auto-save for existing chat logic ───────────────
  window.autoSaveMessage = autoSaveMessage;
  window.getCurrentConversationId = () => currentConversationId;

  // ─── Init ───────────────────────────────────────────────────
  async function init() {
    // Inject sidebar HTML
    const sidebarContainer = document.createElement('div');
    sidebarContainer.innerHTML = createSidebarHTML();
    document.body.prepend(sidebarContainer);

    // Toggle sidebar
    el('sidebarToggle').addEventListener('click', () => {
      el('chatSidebar').classList.toggle('collapsed');
    });

    // New chat button
    el('newChatBtn').addEventListener('click', newChat);

    // Check auth
    currentUser = await AuthAPI.me();

    if (currentUser) {
      el('userInfo').classList.remove('hidden');
      el('authPrompt').classList.add('hidden');
      el('userName').textContent = currentUser.fullName || currentUser.email;

      el('logoutBtn').addEventListener('click', async () => {
        await AuthAPI.logout();
        window.location.reload();
      });

      await loadConversations();

      // Restore last active conversation
      const savedId = localStorage.getItem('activeConversationId');
      if (savedId) {
        const conv = { id: savedId, title: '' };
        await loadConversation(conv);
      }
    } else {
      el('convList').innerHTML = '';
    }
  }

  function escapeHtml(text) {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  return { init, newChat, loadConversations, autoSaveMessage };
})();

document.addEventListener('DOMContentLoaded', () => Sidebar.init());
