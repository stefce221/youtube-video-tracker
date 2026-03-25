let allVideos = [];
let activeFilters = new Set();
let currentSort = 'added-desc';
let searchQuery = '';

async function loadCategories() {
  try {
    const categories = await api.fetchCategories();
    setCategoryData(categories);
  } catch (err) {
    showNotification(err.message, 'error');
  }
}

async function loadVideos() {
  try {
    allVideos = await api.fetchVideos();
    renderStats(allVideos);
    renderFilters(activeFilters, handleFilterChange);
    applyFilter();
  } catch (err) {
    showNotification(err.message, 'error');
  }
}

function parseDurationToSeconds(durationStr) {
  if (!durationStr) return 0;
  const parts = durationStr.split(':').map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

function sortVideos(videos) {
  const sorted = [...videos];
  const [field, direction] = currentSort.split('-');
  const dir = direction === 'asc' ? 1 : -1;

  sorted.sort((a, b) => {
    switch (field) {
      case 'added': {
        const dateA = new Date(a.created_at).getTime() || 0;
        const dateB = new Date(b.created_at).getTime() || 0;
        return (dateA - dateB) * dir;
      }
      case 'published': {
        const dateA = new Date(a.published_at || 0).getTime() || 0;
        const dateB = new Date(b.published_at || 0).getTime() || 0;
        return (dateA - dateB) * dir;
      }
      case 'channel': {
        const nameA = (a.channel_name || '').toLowerCase();
        const nameB = (b.channel_name || '').toLowerCase();
        return nameA.localeCompare(nameB) * dir;
      }
      case 'title': {
        const titleA = (a.title || '').toLowerCase();
        const titleB = (b.title || '').toLowerCase();
        return titleA.localeCompare(titleB) * dir;
      }
      case 'duration': {
        const durA = parseDurationToSeconds(a.duration);
        const durB = parseDurationToSeconds(b.duration);
        return (durA - durB) * dir;
      }
      default:
        return 0;
    }
  });

  return sorted;
}

function applyFilter() {
  let filtered = activeFilters.size === 0
    ? allVideos
    : allVideos.filter((v) => {
        const videoCatIds = new Set(v.categories.map((c) => c.id));
        for (const filterId of activeFilters) {
          if (!videoCatIds.has(filterId)) return false;
        }
        return true;
      });

  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter((v) =>
      (v.title || '').toLowerCase().includes(q) ||
      (v.channel_name || '').toLowerCase().includes(q)
    );
  }

  const sorted = sortVideos(filtered);

  renderVideoList(sorted, {
    onCategoryToggle: handleCategoryToggle,
    onDelete: handleDelete,
    onCommentChange: handleCommentChange,
  });
}

function handleFilterChange(categoryId) {
  if (categoryId === 'all') {
    activeFilters.clear();
  } else {
    if (activeFilters.has(categoryId)) {
      activeFilters.delete(categoryId);
    } else {
      activeFilters.add(categoryId);
    }
  }
  renderFilters(activeFilters, handleFilterChange);
  applyFilter();
}

async function handleAddVideo() {
  const input = document.getElementById('url-input');
  const url = input.value.trim();

  if (!url) {
    showNotification('Please paste a YouTube URL', 'error');
    return;
  }

  setLoading(true);
  try {
    await api.addVideo(url);
    input.value = '';
    showNotification('Video added!');
    await loadVideos();
  } catch (err) {
    showNotification(err.message, 'error');
  } finally {
    setLoading(false);
  }
}

async function handleCategoryToggle(videoId, categoryId, isActive) {
  try {
    if (isActive) {
      await api.removeVideoCategory(videoId, categoryId);
    } else {
      await api.addVideoCategory(videoId, categoryId);
    }
    await loadVideos();
  } catch (err) {
    showNotification(err.message, 'error');
  }
}

async function handleCommentChange(id, comment) {
  try {
    await api.updateVideoComment(id, comment);
  } catch (err) {
    showNotification(err.message, 'error');
  }
}

async function handleDelete(id) {
  try {
    await api.deleteVideo(id);
    showNotification('Video removed');
    await loadVideos();
  } catch (err) {
    showNotification(err.message, 'error');
  }
}

// Category management
async function loadCategoryManager() {
  await loadCategories();
  renderCategoryManager(categoryList, {
    onAdd: handleAddCategory,
    onUpdate: handleUpdateCategory,
    onDelete: handleDeleteCategory,
  });
}

async function handleAddCategory() {
  const nameInput = document.getElementById('new-category-name');
  const colorInput = document.getElementById('new-category-color');
  const name = nameInput.value.trim();

  if (!name) {
    showNotification('Category name is required', 'error');
    return;
  }

  try {
    await api.addCategory(name, colorInput.value);
    nameInput.value = '';
    showNotification('Category added!');
    await loadCategories();
    await loadCategoryManager();
    await loadVideos();
  } catch (err) {
    showNotification(err.message, 'error');
  }
}

async function handleUpdateCategory(id, data) {
  try {
    await api.updateCategory(id, data);
    showNotification('Category updated');
    await loadCategories();
    await loadCategoryManager();
    await loadVideos();
  } catch (err) {
    showNotification(err.message, 'error');
  }
}

async function handleDeleteCategory(id) {
  try {
    await api.deleteCategory(id);
    showNotification('Category deleted');
    activeFilters.delete(id);
    await loadCategories();
    await loadCategoryManager();
    await loadVideos();
  } catch (err) {
    showNotification(err.message, 'error');
  }
}

// Export/Import
async function handleExport() {
  try {
    const data = await api.exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `youtube-tracker-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showNotification('Data exported!');
  } catch (err) {
    showNotification(err.message, 'error');
  }
}

function handleImport() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const result = await api.importData(data);
      showNotification(
        `Imported ${result.importedVideos} video(s), ${result.importedCategories} category(ies). Skipped ${result.skippedVideos} duplicate(s).`
      );
      await loadCategories();
      await loadCategoryManager();
      await loadVideos();
    } catch (err) {
      showNotification(err.message || 'Invalid import file', 'error');
    }
  });
  input.click();
}

// Toggle category manager panel
function toggleCategoryManager() {
  const panel = document.getElementById('category-manager');
  const isHidden = panel.style.display === 'none';
  panel.style.display = isHidden ? 'block' : 'none';
  if (isHidden) {
    loadCategoryManager();
  }
}

function showApp() {
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('main-app').style.display = 'block';
  loadCategories().then(() => loadVideos());
}

async function handleLogin() {
  const input = document.getElementById('password-input');
  const password = input.value;
  const errorEl = document.getElementById('login-error');

  try {
    await api.login(password);
    errorEl.style.display = 'none';
    showApp();
  } catch (err) {
    errorEl.style.display = 'block';
    input.value = '';
    input.focus();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (api.isLoggedIn()) {
    showApp();
  }

  document.getElementById('login-btn').addEventListener('click', handleLogin);
  document.getElementById('password-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleLogin();
  });

  document.getElementById('add-btn').addEventListener('click', handleAddVideo);
  document.getElementById('url-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleAddVideo();
  });

  // Category manager
  document.getElementById('manage-categories-btn').addEventListener('click', toggleCategoryManager);
  document.getElementById('add-category-btn').addEventListener('click', handleAddCategory);
  document.getElementById('new-category-name').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleAddCategory();
  });

  // Search
  document.getElementById('search-input').addEventListener('input', (e) => {
    searchQuery = e.target.value.trim();
    applyFilter();
  });

  // Sort
  document.getElementById('sort-select').addEventListener('change', (e) => {
    currentSort = e.target.value;
    applyFilter();
  });

  // Export/Import
  document.getElementById('export-btn').addEventListener('click', handleExport);
  document.getElementById('import-btn').addEventListener('click', handleImport);
});
