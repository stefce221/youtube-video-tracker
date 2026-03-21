let allVideos = [];
let currentFilter = 'all';

async function loadVideos() {
  try {
    allVideos = await api.fetchVideos();
    renderStats(allVideos);
    applyFilter();
  } catch (err) {
    showNotification(err.message, 'error');
  }
}

function applyFilter() {
  const filtered =
    currentFilter === 'all'
      ? allVideos
      : allVideos.filter((v) => v.status === currentFilter);

  renderVideoList(filtered, {
    onStatusChange: handleStatusChange,
    onDelete: handleDelete,
    onCommentChange: handleCommentChange,
  });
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

async function handleStatusChange(id, status) {
  try {
    await api.updateVideoStatus(id, status);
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

function showApp() {
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('main-app').style.display = 'block';
  loadVideos();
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
  // Check if already logged in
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

  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      applyFilter();
    });
  });
});
