const STATUS_LABELS = {
  not_watched: 'Not Watched',
  watching: 'Watching',
  watched: 'Watched',
};

const STATUSES = ['not_watched', 'watching', 'watched'];

function renderVideoList(videos, { onStatusChange, onDelete, onCommentChange }) {
  const list = document.getElementById('video-list');
  const emptyState = document.getElementById('empty-state');

  list.innerHTML = '';

  if (videos.length === 0) {
    emptyState.style.display = 'block';
    return;
  }

  emptyState.style.display = 'none';

  videos.forEach((video) => {
    const card = document.createElement('div');
    card.className = 'video-card';
    card.dataset.id = video.id;

    const thumbnailLink = document.createElement('a');
    thumbnailLink.href = video.url;
    thumbnailLink.target = '_blank';
    thumbnailLink.rel = 'noopener noreferrer';
    thumbnailLink.className = 'video-thumbnail';
    const img = document.createElement('img');
    img.src = `https://img.youtube.com/vi/${video.video_id}/mqdefault.jpg`;
    img.alt = video.title;
    img.loading = 'lazy';
    thumbnailLink.appendChild(img);

    const info = document.createElement('div');
    info.className = 'video-info';

    const title = document.createElement('a');
    title.className = 'video-title';
    title.textContent = video.title;
    title.title = video.title;
    title.href = video.url;
    title.target = '_blank';
    title.rel = 'noopener noreferrer';

    const channel = document.createElement('div');
    channel.className = 'video-channel';
    channel.textContent = video.channel_name;

    const meta = document.createElement('div');
    meta.className = 'video-meta';

    const select = document.createElement('select');
    select.className = 'status-select';
    STATUSES.forEach((s) => {
      const option = document.createElement('option');
      option.value = s;
      option.textContent = STATUS_LABELS[s];
      if (s === video.status) option.selected = true;
      select.appendChild(option);
    });
    select.addEventListener('change', () => onStatusChange(video.id, select.value));

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => onDelete(video.id));

    const date = document.createElement('span');
    date.className = 'video-date';
    date.textContent = `Added ${new Date(video.created_at + 'Z').toLocaleDateString()}`;

    meta.appendChild(select);
    meta.appendChild(deleteBtn);
    meta.appendChild(date);

    const commentInput = document.createElement('input');
    commentInput.type = 'text';
    commentInput.className = 'comment-input';
    commentInput.placeholder = 'Add a comment...';
    commentInput.value = video.comment || '';
    let commentTimer = null;
    commentInput.addEventListener('input', () => {
      clearTimeout(commentTimer);
      commentTimer = setTimeout(() => {
        onCommentChange(video.id, commentInput.value);
      }, 500);
    });

    info.appendChild(title);
    info.appendChild(channel);
    info.appendChild(commentInput);
    info.appendChild(meta);

    card.appendChild(thumbnailLink);
    card.appendChild(info);

    list.appendChild(card);
  });
}

function renderStats(videos) {
  document.getElementById('stat-total').textContent = videos.length;
  document.getElementById('stat-not-watched').textContent = videos.filter(
    (v) => v.status === 'not_watched'
  ).length;
  document.getElementById('stat-watching').textContent = videos.filter(
    (v) => v.status === 'watching'
  ).length;
  document.getElementById('stat-watched').textContent = videos.filter(
    (v) => v.status === 'watched'
  ).length;
}

let notificationTimeout = null;

function showNotification(message, type = 'success') {
  const el = document.getElementById('notification');
  el.textContent = message;
  el.className = `notification ${type}`;

  clearTimeout(notificationTimeout);
  notificationTimeout = setTimeout(() => {
    el.className = 'notification hidden';
  }, 3000);
}

function setLoading(isLoading) {
  const btn = document.getElementById('add-btn');
  btn.disabled = isLoading;
  btn.textContent = isLoading ? 'Adding...' : 'Add Video';
}
