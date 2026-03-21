const API_BASE = '/api/videos';

function getToken() {
  return localStorage.getItem('auth_token');
}

async function apiRequest(url, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['x-auth-token'] = token;
  }

  const response = await fetch(url, { headers, ...options });

  if (response.status === 401) {
    localStorage.removeItem('auth_token');
    window.location.reload();
    throw new Error('Unauthorized');
  }

  const data = await response.json();

  if (!data.success) {
    throw new Error(data.error || 'Something went wrong');
  }

  return data.data;
}

const api = {
  async login(password) {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const data = await response.json();
    if (!data.success) {
      throw new Error(data.error || 'Login failed');
    }
    localStorage.setItem('auth_token', data.data.token);
    return data.data;
  },

  isLoggedIn() {
    return Boolean(getToken());
  },

  logout() {
    localStorage.removeItem('auth_token');
    window.location.reload();
  },

  fetchVideos() {
    return apiRequest(API_BASE);
  },

  addVideo(url) {
    return apiRequest(API_BASE, {
      method: 'POST',
      body: JSON.stringify({ url }),
    });
  },

  addVideoCategory(videoId, categoryId) {
    return apiRequest(`${API_BASE}/${videoId}/categories/${categoryId}`, {
      method: 'POST',
    });
  },

  removeVideoCategory(videoId, categoryId) {
    return apiRequest(`${API_BASE}/${videoId}/categories/${categoryId}`, {
      method: 'DELETE',
    });
  },

  updateVideoComment(id, comment) {
    return apiRequest(`${API_BASE}/${id}/comment`, {
      method: 'PATCH',
      body: JSON.stringify({ comment }),
    });
  },

  deleteVideo(id) {
    return apiRequest(`${API_BASE}/${id}`, {
      method: 'DELETE',
    });
  },

  // Categories
  fetchCategories() {
    return apiRequest('/api/categories');
  },

  addCategory(name, color) {
    return apiRequest('/api/categories', {
      method: 'POST',
      body: JSON.stringify({ name, color }),
    });
  },

  updateCategory(id, data) {
    return apiRequest(`/api/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  deleteCategory(id) {
    return apiRequest(`/api/categories/${id}`, {
      method: 'DELETE',
    });
  },

  // Export
  async exportData() {
    const token = getToken();
    const response = await fetch(`${API_BASE}/export`, {
      headers: { 'x-auth-token': token },
    });
    if (!response.ok) {
      throw new Error('Export failed');
    }
    return response.json();
  },

  // Import
  importData(data) {
    return apiRequest(`${API_BASE}/import`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};
