/**
 * ===== 言 (Yan) API 客户端 =====
 * 对接 Express 后端（JWT 认证）
 */

const API_BASE = window.location.origin + '/api/';

function parseServerTime(s) {
  if (!s) return Date.now();
  s = String(s);
  if (s.indexOf('T') === -1 && s.indexOf('Z') === -1 && s.indexOf('+') === -1) {
    s = s.replace(' ', 'T') + 'Z';
  }
  return new Date(s).getTime();
}

// ===== JWT Token 管理 =====
const TOKEN_KEY = 'yan_token';

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// ===== 通用请求 =====
async function apiRequest(path, options, retries) {
  options = options || {};
  retries = retries !== undefined ? retries : 2;
  const url = API_BASE + path;
  const method = (options.method || 'GET').toUpperCase();

  var isFormData = options.body && options.body instanceof FormData;

  var headers = {
    ...options.headers,
  };

  if (!isFormData && method !== 'GET') {
    headers['Content-Type'] = 'application/json';
  }

  // JWT Bearer token
  var token = getToken();
  if (token) {
    headers['Authorization'] = 'Bearer ' + token;
  }

  for (var i = 0; i <= retries; i++) {
    try {
      var controller = new AbortController();
      var timeoutId = setTimeout(function() { controller.abort(); }, 30000);
      var fetchOptions = {
        method: method,
        headers: headers,
        signal: controller.signal,
      };
      if (options.body !== undefined) {
        fetchOptions.body = options.body;
      }
      if (options.signal) {
        fetchOptions.signal = options.signal;
      }
      var res = await fetch(url, fetchOptions);
      clearTimeout(timeoutId);
      var text = await res.text();
      var data;
      try { data = JSON.parse(text); } catch(e) { data = { error: '服务器返回了无效数据 (HTTP ' + res.status + ')' }; }
      if (!res.ok) {
        var msg = data.error || data.detail || data.message || ('请求失败: HTTP ' + res.status);
        throw new Error(msg);
      }
      return data;
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new Error('请求超时，请检查网络后重试');
      }
      if (i === retries) {
        if (err.message === 'Failed to fetch' || err.message.includes('NetworkError')) {
          throw new Error('网络连接失败，请检查网络');
        }
        throw err;
      }
      await new Promise(function(r) { setTimeout(r, 500 * (i + 1)); });
    }
  }
}

// ===== Auth API =====
const AuthAPI = {
  async register(name, email, password, handle) {
    const payload = { name: name, email: email, password: password };
    if (handle) payload.handle = handle;
    const data = await apiRequest('auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    // 后端返回 { token, user }
    if (data && data.token && data.user) {
      setToken(data.token);
      return { user: data.user, token: data.token };
    }
    return data;
  },

  async login(email, password) {
    const data = await apiRequest('auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: email, password: password }),
    });
    // 后端返回 { token, user }
    if (data && data.token && data.user) {
      setToken(data.token);
      return { user: data.user, token: data.token };
    }
    return data;
  },

  async me() {
    return await apiRequest('auth/me');
  },

  async logout() {
    clearToken();
    return { ok: true };
  },
};

// ===== Posts API =====
const PostsAPI = {
  async list(page, limit) {
    page = page || 0;
    limit = limit || 10;
    const data = await apiRequest('posts/?page=' + page + '&limit=' + limit);
    var posts = (data.posts || []).map(formatPost);
    var total = data.total || posts.length;
    var hasMore = data.hasMore !== undefined ? data.hasMore : false;
    return { posts: posts, hasMore: hasMore, total: total };
  },

  async get(id) {
    const data = await apiRequest('posts/' + id);
    if (data.error) return { post: null, replies: [], error: data.error };
    return {
      post: formatPost(data.post),
      replies: (data.replies || []).map(formatComment),
    };
  },

  async search(q) {
    const data = await apiRequest('posts/search?q=' + encodeURIComponent(q));
    var posts = (data.posts || []).map(formatPost);
    return { posts: posts, total: data.total || posts.length };
  },

  async create(content, media, location) {
    var body;
    if (media && media.length > 0) {
      body = new FormData();
      body.append('content', content);
      if (location) body.append('location', location);
    } else {
      var payload = { content: content };
      if (location) payload.location = location;
      body = JSON.stringify(payload);
    }
    const data = await apiRequest('posts/', {
      method: 'POST',
      body: body,
    });
    if (data.error) throw new Error(data.error);
    return formatPost(data);
  },

  async delete(id) {
    return await apiRequest('posts/' + id, { method: 'DELETE' });
  },

  async like(id) {
    const data = await apiRequest('posts/' + id + '/like', { method: 'POST' });
    return data;
  },

  async likers(postId) {
    const data = await apiRequest('posts/' + postId + '/likers');
    return (data.users || []).map(formatUserData);
  },

  async reply(postId, content) {
    const data = await apiRequest('posts/' + postId + '/reply', {
      method: 'POST',
      body: JSON.stringify({ content: content }),
    });
    if (data.error) throw new Error(data.error);
    return formatComment(data);
  },

  async deleteComment(commentId) {
    return await apiRequest('posts/comments/' + commentId, { method: 'DELETE' });
  },

  async follow(handle) {
    var cleanHandle = handle.replace('@', '');
    return await apiRequest('users/' + cleanHandle + '/follow', { method: 'POST' });
  },

  async createWithMedia(content, composeMedia, location) {
    var formData = new FormData();
    formData.append('content', content || '');
    if (location) formData.append('location', location);
    for (var i = 0; i < composeMedia.length; i++) {
      var m = composeMedia[i];
      if (m.file) {
        // For video files or files from input
        formData.append('media', m.file);
      } else if (m.url && m.url.startsWith('data:')) {
        var res = await fetch(m.url);
        var blob = await res.blob();
        var ext = m.url.match(/image\/(\w+)/);
        var filename = 'image.' + (ext ? ext[1] : 'png');
        formData.append('media', blob, filename);
      }
    }
    const data = await apiRequest('posts/', {
      method: 'POST',
      body: formData,
    });
    if (data.error) throw new Error(data.error);
    return formatPost(data);
  },
};

// ===== Users API =====
const UsersAPI = {
  async get(handle) {
    var cleanHandle = handle.replace('@', '');
    const data = await apiRequest('users/' + cleanHandle);
    if (data.error) return null;
    return formatUserData(data);
  },

  async posts(handle, page) {
    page = page || 0;
    var cleanHandle = handle.replace('@', '');
    const data = await apiRequest('users/' + cleanHandle + '/posts?page=' + (page + 1));
    var posts = (data.posts || []).map(formatPost);
    return { posts: posts, hasMore: false };
  },

  async follow(handle) {
    var cleanHandle = handle.replace('@', '');
    return await apiRequest('users/' + cleanHandle + '/follow', { method: 'POST' });
  },

  async search(keyword) {
    const data = await apiRequest('users/search/' + encodeURIComponent(keyword));
    return (data || []).map(formatUserData);
  },

  async updateProfile(data) {
    return await apiRequest('users/profile/update', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async uploadAvatar(file) {
    var formData = new FormData();
    formData.append('avatar', file);
    return await apiRequest('users/profile/avatar', {
      method: 'POST',
      body: formData,
    });
  },

  async changePassword(oldPassword, newPassword) {
    return await apiRequest('users/profile/password', {
      method: 'POST',
      body: JSON.stringify({
        old_password: oldPassword,
        new_password: newPassword,
      }),
    });
  },

  async list() {
    try {
      const data = await apiRequest('users/list');
      return (data.users || []).map(formatUserData);
    } catch(e) {
      return [];
    }
  },

  async sendSMS(phone) {
    return await apiRequest('users/sms/send', {
      method: 'POST',
      body: JSON.stringify({ phone: phone }),
    });
  },

  async following(id) {
    const data = await apiRequest('users/' + id + '/following');
    return (data.users || []).map(formatUserData);
  },

  async followers(id) {
    const data = await apiRequest('users/' + id + '/followers');
    return (data.users || []).map(formatUserData);
  },

  async likes(id) {
    const data = await apiRequest('users/' + id + '/likes');
    var posts = (data.posts || []).map(formatPost);
    return { posts: posts, total: data.total || posts.length };
  },
};

// ===== Messages API =====
const MessagesAPI = {
  async list() {
    const data = await apiRequest('messages/');
    return data.conversations || [];
  },

  async create(username, content) {
    const data = await apiRequest('messages/create', {
      method: 'POST',
      body: JSON.stringify({ username: username, content: content }),
    });
    if (data.error) throw new Error(data.error);
    return data;
  },

  async getMessages(conversationId, beforeId, limit) {
    limit = limit || 30;
    var url = 'messages/' + conversationId + '?limit=' + limit;
    if (beforeId) url += '&before_id=' + beforeId;
    const data = await apiRequest(url);
    if (data.error) throw new Error(data.error);
    return data.messages || [];
  },

  async sendMessage(conversationId, content) {
    const data = await apiRequest('messages/' + conversationId, {
      method: 'POST',
      body: JSON.stringify({ content: content }),
    });
    if (data.error) throw new Error(data.error);
    return data;
  },

  async deleteConversation(conversationId) {
    return await apiRequest('messages/' + conversationId, { method: 'DELETE' });
  },

  async unreadCount() {
    const data = await apiRequest('messages/unread-count');
    return data.count || 0;
  },
};

// ===== Bookmarks API =====
const BookmarksAPI = {
  async list(page, pageSize) {
    page = page || 1;
    pageSize = pageSize || 10;
    const data = await apiRequest('bookmarks?page=' + page + '&page_size=' + pageSize);
    var posts = (data.posts || []).map(formatPost);
    return {
      posts: posts,
      hasMore: data.hasMore !== undefined ? data.hasMore : false,
      total: data.total || posts.length,
    };
  },

  async toggle(postId) {
    const data = await apiRequest('bookmarks/' + postId, { method: 'POST' });
    return data;
  },
};

// ===== Notifications API =====
const NotificationsAPI = {
  async list() {
    const data = await apiRequest('notifications/');
    return data.notifications || [];
  },

  async markRead() {
    return await apiRequest('notifications/read', { method: 'POST' });
  },

  async unreadCount() {
    const data = await apiRequest('notifications/unread-count');
    return data.count || 0;
  },
};

// ===== Reposts API =====
const RepostsAPI = {
  async create(postId) {
    const data = await apiRequest('reposts/' + postId, { method: 'POST' });
    if (data.error) throw new Error(data.error);
    return data;
  },

  async delete(postId) {
    return await apiRequest('reposts/' + postId, { method: 'DELETE' });
  },
};

// ===== Communities API =====
const CommunitiesAPI = {
  async list(page, limit, filter) {
    page = page || 0;
    limit = limit || 20;
    filter = filter || 'all';
    const data = await apiRequest('communities?page=' + (page + 1) + '&limit=' + limit + '&filter=' + filter);
    return {
      communities: data.communities || [],
      hasMore: data.hasMore || false,
      total: data.total || 0
    };
  },

  async get(id) {
    const data = await apiRequest('communities/' + id);
    if (data.error) return null;
    return data;
  },

  async create(name, description) {
    const data = await apiRequest('communities', {
      method: 'POST',
      body: JSON.stringify({ name: name, description: description }),
    });
    if (data.error) throw new Error(data.error);
    return data;
  },

  async join(id) {
    const data = await apiRequest('communities/' + id + '/join', { method: 'POST' });
    return data;
  },

  async getPosts(id, page, limit) {
    page = page || 0;
    limit = limit || 10;
    const data = await apiRequest('communities/' + id + '/posts?page=' + (page + 1) + '&limit=' + limit);
    var posts = (data.posts || []).map(formatPost);
    return { posts: posts, hasMore: data.hasMore || false, total: data.total || 0 };
  },

  async createPost(id, content) {
    const data = await apiRequest('communities/' + id + '/posts', {
      method: 'POST',
      body: JSON.stringify({ content: content }),
    });
    if (data.error) throw new Error(data.error);
    return formatPost(data);
  },

  async getMembers(id, page, limit) {
    page = page || 0;
    limit = limit || 20;
    const data = await apiRequest('communities/' + id + '/members?page=' + (page + 1) + '&limit=' + limit);
    return {
      members: data.members || [],
      hasMore: data.hasMore || false,
      total: data.total || 0
    };
  },

  async search(keyword) {
    const data = await apiRequest('communities/search/' + encodeURIComponent(keyword));
    return data.communities || [];
  },
};

// ===== Spaces API =====
const SpacesAPI = {
  async list(page, limit, filter) {
    page = page || 0;
    limit = limit || 20;
    filter = filter || 'all';
    const data = await apiRequest('spaces?page=' + (page + 1) + '&limit=' + limit + '&filter=' + filter);
    return {
      spaces: data.spaces || [],
      hasMore: data.hasMore || false,
      total: data.total || 0
    };
  },

  async get(id) {
    const data = await apiRequest('spaces/' + id);
    if (data.error) return null;
    return data;
  },

  async create(title) {
    const data = await apiRequest('spaces', {
      method: 'POST',
      body: JSON.stringify({ title: title }),
    });
    if (data.error) throw new Error(data.error);
    return data;
  },

  async start(id) {
    const data = await apiRequest('spaces/' + id + '/start', { method: 'POST' });
    return data;
  },

  async end(id) {
    const data = await apiRequest('spaces/' + id + '/end', { method: 'POST' });
    return data;
  },

  async join(id) {
    const data = await apiRequest('spaces/' + id + '/join', { method: 'POST' });
    return data;
  },

  async leave(id) {
    const data = await apiRequest('spaces/' + id + '/leave', { method: 'POST' });
    return data;
  },

  async inviteSpeaker(spaceId, userId) {
    const data = await apiRequest('spaces/' + spaceId + '/invite-speaker', {
      method: 'POST',
      body: JSON.stringify({ userId: userId }),
    });
    return data;
  },

  async getListeners(id, page, limit) {
    page = page || 0;
    limit = limit || 50;
    const data = await apiRequest('spaces/' + id + '/listeners?page=' + (page + 1) + '&limit=' + limit);
    return {
      listeners: data.listeners || [],
      hasMore: data.hasMore || false,
      total: data.total || 0
    };
  },
};

// ===== Polls API =====
const PollsAPI = {
  async getByPost(postId) {
    const data = await apiRequest('polls/post/' + postId);
    return data.poll || null;
  },

  async create(postId, question, options, duration) {
    const data = await apiRequest('polls', {
      method: 'POST',
      body: JSON.stringify({
        postId: postId,
        question: question,
        options: options,
        duration: duration || 24
      }),
    });
    if (data.error) throw new Error(data.error);
    return data.poll;
  },

  async vote(pollId, optionId) {
    const data = await apiRequest('polls/' + pollId + '/vote', {
      method: 'POST',
      body: JSON.stringify({ optionId: optionId }),
    });
    if (data.error) throw new Error(data.error);
    return data.poll;
  },

  async getResults(pollId) {
    const data = await apiRequest('polls/' + pollId + '/results');
    if (data.error) return null;
    return data.poll;
  },
};

// ===== Lists API =====
const ListsAPI = {
  async getMy() {
    const data = await apiRequest('lists/my');
    return data.lists || [];
  },

  async getFollowing() {
    const data = await apiRequest('lists/following');
    return data.lists || [];
  },

  async getDiscover(page, limit) {
    page = page || 0;
    limit = limit || 20;
    const data = await apiRequest('lists/discover?page=' + (page + 1) + '&limit=' + limit);
    return {
      lists: data.lists || [],
      hasMore: data.hasMore || false,
      total: data.total || 0
    };
  },

  async get(id) {
    const data = await apiRequest('lists/' + id);
    if (data.error) return null;
    return data;
  },

  async create(name, description, isPublic) {
    const data = await apiRequest('lists', {
      method: 'POST',
      body: JSON.stringify({
        name: name,
        description: description,
        isPublic: isPublic !== false
      }),
    });
    if (data.error) throw new Error(data.error);
    return data;
  },

  async update(id, name, description, isPublic) {
    const data = await apiRequest('lists/' + id, {
      method: 'PUT',
      body: JSON.stringify({
        name: name,
        description: description,
        isPublic: isPublic
      }),
    });
    if (data.error) throw new Error(data.error);
    return data;
  },

  async delete(id) {
    return await apiRequest('lists/' + id, { method: 'DELETE' });
  },

  async follow(id) {
    const data = await apiRequest('lists/' + id + '/follow', { method: 'POST' });
    return data;
  },

  async addMember(listId, userId) {
    const data = await apiRequest('lists/' + listId + '/members', {
      method: 'POST',
      body: JSON.stringify({ userId: userId }),
    });
    if (data.error) throw new Error(data.error);
    return data;
  },

  async removeMember(listId, userId) {
    return await apiRequest('lists/' + listId + '/members/' + userId, { method: 'DELETE' });
  },

  async getMembers(listId, page, limit) {
    page = page || 0;
    limit = limit || 20;
    const data = await apiRequest('lists/' + listId + '/members?page=' + (page + 1) + '&limit=' + limit);
    return {
      members: data.members || [],
      hasMore: data.hasMore || false,
      total: data.total || 0
    };
  },

  async getPosts(listId, page, limit) {
    page = page || 0;
    limit = limit || 10;
    const data = await apiRequest('lists/' + listId + '/posts?page=' + (page + 1) + '&limit=' + limit);
    var posts = (data.posts || []).map(formatPost);
    return { posts: posts, hasMore: data.hasMore || false, total: data.total || 0 };
  },

  async search(keyword) {
    const data = await apiRequest('lists/search/' + encodeURIComponent(keyword));
    return data.lists || [];
  },
};

// ===== 数据格式转换 =====

function formatPost(p) {
  if (!p || !p.id) return { id: 0, name: '?', handle: '@?', avatar: '?', avatarBg: 'linear-gradient(135deg,#667eea,#764ba2)', text: '', time: '', createdAt: 0, likes: 0, retweets: 0, replies: 0, views: '', liked: false, retweeted: false, bookmarked: false };
  var now = Date.now();
  var created = parseServerTime(p.created_at);
  var diff = now - created;
  var timeStr;
  if (diff < 60000) timeStr = '刚刚';
  else if (diff < 3600000) timeStr = Math.floor(diff / 60000) + '分钟';
  else if (diff < 86400000) timeStr = Math.floor(diff / 3600000) + '小时';
  else if (diff < 172800000) timeStr = '1天前';
  else timeStr = Math.floor(diff / 86400000) + '天前';

  var authorName = p.author_name || p.name || '用户';
  var authorHandle = p.author_handle ? '@' + p.author_handle : (p.author_name ? '@' + p.author_name : (p.handle || '@?'));
  var avatarBg = p.avatar_bg || p.author_avatar_bg || 'linear-gradient(135deg,#667eea,#764ba2)';

  return {
    id: p.id,
    author_id: p.author_id || p.user_id,
    name: authorName,
    handle: authorHandle,
    verified: !!p.verified,
    time: timeStr,
    createdAt: created,
    text: p.content || p.text || '',
    avatar: authorName.slice(0, 1),
    avatarBg: avatarBg,
    avatarUrl: null,
    likes: p.likes_count || p.likes || 0,
    retweets: p.retweets_count || p.retweets || 0,
    replies: p.replies_count || p.replies || 0,
    views: p.views_count || p.views || '',
    liked: p.liked || false,
    retweeted: p.retweeted || false,
    bookmarked: p.bookmarked || false,
    media: (p.image && typeof p.image === 'string') ? [{url: p.image.startsWith('http') ? p.image : window.location.origin + p.image}] : (p.media ? (typeof p.media === 'string' ? JSON.parse(p.media) : p.media) : []),
    location: p.location || null,
  };
}

function formatComment(c) {
  if (!c) return {};
  var authorName = c.author_name || c.name || '用户';
  return {
    id: c.id,
    name: authorName,
    handle: c.handle || '@' + authorName,
    avatar: authorName.slice(0, 1),
    avatarBg: c.avatar_bg || 'linear-gradient(135deg,#667eea,#764ba2)',
    avatarUrl: null,
    text: c.content || '',
    time: formatTime(parseServerTime(c.created_at)),
    createdAt: parseServerTime(c.created_at),
    likes: c.likes_count || 0,
    liked: false,
  };
}

function formatUserData(u) {
  if (!u) return {};
  var name = u.name || u.username || '用户';
  return {
    id: u.id || u.user_id,
    name: name,
    handle: u.handle || '@' + name,
    avatar: name.slice(0, 1),
    avatarBg: u.avatar_bg || 'linear-gradient(135deg,#667eea,#764ba2)',
    avatarUrl: (u.avatar && typeof u.avatar === 'string') ? (u.avatar.startsWith('http') ? u.avatar : window.location.origin + u.avatar) : null,
    bio: u.bio || '',
    location: u.location || '',
    website: u.website || '',
    verified: !!u.verified,
    followers: u.followers || u.followers_count || 0,
    following: u.following || u.following_count || 0,
    posts: u.posts || u.posts_count || 0,
    is_following: u.is_following || u.isFollowing || false,
    created_at: u.created_at || '',
  };
}

function formatTime(ts) {
  var diff = Date.now() - ts;
  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return Math.floor(diff / 60000) + '分钟';
  if (diff < 86400000) return Math.floor(diff / 3600000) + '小时';
  if (diff < 172800000) return '1天前';
  return Math.floor(diff / 86400000) + '天前';
}

// ===== 健康检查 =====
async function checkAPI() {
  try {
    var url = API_BASE + 'posts/?page=1&limit=1';
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch(e) {
    return false;
  }
}

// ===== Toast 通知 =====
function showToast(msg, type) {
  type = type || 'info';
  var existing = document.getElementById('apiToast');
  if (existing) existing.remove();

  var toast = document.createElement('div');
  toast.id = 'apiToast';
  var colors = { info: '#1d9bf0', error: '#f4212e', success: '#00ba7c' };
  toast.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:' + (colors[type] || colors.info) + ';color:#fff;padding:12px 24px;border-radius:12px;font-size:14px;font-weight:600;z-index:99999;box-shadow:0 4px 12px rgba(0,0,0,0.3);animation:slideUp 0.3s ease';
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(function() { if (toast.parentNode) toast.remove(); }, 3000);
}