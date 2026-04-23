const ChatAPI = {
  async listConversations(page = 0, size = 30) {
    const res = await fetch(`/api/chat/conversations?page=${page}&size=${size}`, {
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Failed to load conversations');
    return res.json();
  },

  async createConversation(title) {
    const res = await fetch('/api/chat/conversations', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: title || null })
    });
    if (!res.ok) throw new Error('Failed to create conversation');
    return res.json();
  },

  async rename(id, title) {
    const res = await fetch(`/api/chat/conversations/${id}/rename`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title })
    });
    if (!res.ok) throw new Error('Rename failed');
    return res.json();
  },

  async delete(id) {
    const res = await fetch(`/api/chat/conversations/${id}`, {
      method: 'DELETE',
      credentials: 'include'
    });
    if (!res.ok) throw new Error('Delete failed');
    return res.json();
  },

  async listMessages(conversationId, page = 0, size = 100) {
    const res = await fetch(
      `/api/chat/conversations/${conversationId}/messages?page=${page}&size=${size}`,
      { credentials: 'include' }
    );
    if (!res.ok) throw new Error('Failed to load messages');
    return res.json();
  },

  async saveMessage(conversationId, content, role = 'user') {
    const res = await fetch(
      `/api/chat/conversations/${conversationId}/messages?role=${role}`,
      {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content })
      }
    );
    if (!res.ok) throw new Error('Failed to save message');
    return res.json();
  }
};
