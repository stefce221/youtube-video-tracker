let categoryList = [];

function setCategoryData(categories) {
  categoryList = categories;
}

function renderVideoList(videos, { onCategoryToggle, onDelete, onCommentChange }) {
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
    const safeId = /^[a-zA-Z0-9_-]{11}$/.test(video.video_id) ? video.video_id : '';
    img.src = safeId
      ? `https://img.youtube.com/vi/${safeId}/mqdefault.jpg`
      : '';
    img.alt = video.title;
    img.loading = 'lazy';
    thumbnailLink.appendChild(img);

    if (video.duration) {
      const durationBadge = document.createElement('span');
      durationBadge.className = 'video-duration';
      durationBadge.textContent = video.duration;
      thumbnailLink.appendChild(durationBadge);
    }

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
    const channelParts = [video.channel_name];
    if (video.published_at) {
      const pubDate = new Date(video.published_at);
      if (!isNaN(pubDate)) {
        channelParts.push(`• Published ${pubDate.toLocaleDateString()}`);
      }
    }
    channel.textContent = channelParts.join(' ');

    // Category tag chips
    const videoCatIds = new Set(video.categories.map((c) => c.id));
    const tagsContainer = document.createElement('div');
    tagsContainer.className = 'category-tags';

    categoryList.forEach((cat) => {
      const tag = document.createElement('span');
      const isActive = videoCatIds.has(cat.id);
      tag.className = `category-tag${isActive ? ' active' : ''}`;
      tag.textContent = cat.name;
      tag.style.backgroundColor = cat.color;
      tag.style.color = getContrastColor(cat.color);
      tag.addEventListener('click', () => onCategoryToggle(video.id, cat.id, isActive));
      tagsContainer.appendChild(tag);
    });

    const meta = document.createElement('div');
    meta.className = 'video-meta';

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => onDelete(video.id));

    const date = document.createElement('span');
    date.className = 'video-date';
    const parsed = new Date(video.created_at.endsWith('Z') ? video.created_at : video.created_at + 'Z');
    date.textContent = `Added ${isNaN(parsed) ? '-' : parsed.toLocaleDateString()}`;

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
    info.appendChild(tagsContainer);
    info.appendChild(commentInput);
    info.appendChild(meta);

    card.appendChild(thumbnailLink);
    card.appendChild(info);

    list.appendChild(card);
  });
}

function renderStats(videos) {
  const statsBar = document.getElementById('stats-bar');
  statsBar.innerHTML = '';

  // Total stat
  const totalStat = document.createElement('div');
  totalStat.className = 'stat';
  totalStat.innerHTML = `<span class="stat-count">${videos.length}</span><span class="stat-label">Total</span>`;
  statsBar.appendChild(totalStat);

  // Dynamic category stats
  categoryList.forEach((cat) => {
    const count = videos.filter((v) => v.categories.some((c) => c.id === cat.id)).length;
    const stat = document.createElement('div');
    stat.className = 'stat';
    stat.innerHTML = `<span class="stat-count" style="color: ${cat.color}">${count}</span><span class="stat-label">${cat.name}</span>`;
    statsBar.appendChild(stat);
  });
}

function renderFilters(activeFilterIds, onFilterChange) {
  const filtersSection = document.getElementById('filters-section');
  filtersSection.innerHTML = '';

  const allBtn = document.createElement('button');
  allBtn.className = `filter-btn${activeFilterIds.size === 0 ? ' active' : ''}`;
  allBtn.textContent = 'All';
  allBtn.addEventListener('click', () => onFilterChange('all'));
  filtersSection.appendChild(allBtn);

  categoryList.forEach((cat) => {
    const btn = document.createElement('button');
    const isActive = activeFilterIds.has(cat.id);
    btn.className = `filter-btn${isActive ? ' active' : ''}`;
    btn.textContent = cat.name;
    if (isActive) {
      btn.style.background = cat.color;
      btn.style.borderColor = cat.color;
      btn.style.color = getContrastColor(cat.color);
    }
    btn.addEventListener('click', () => onFilterChange(cat.id));
    filtersSection.appendChild(btn);
  });
}

function renderCategoryManager(categories, { onAdd, onUpdate, onDelete }) {
  const container = document.getElementById('category-manager-list');
  container.innerHTML = '';

  categories.forEach((cat) => {
    const row = document.createElement('div');
    row.className = 'category-row';

    const colorInput = document.createElement('input');
    colorInput.type = 'color';
    colorInput.className = 'category-color-input';
    colorInput.value = cat.color;
    colorInput.addEventListener('change', () => onUpdate(cat.id, { color: colorInput.value }));

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'category-name-input';
    nameInput.value = cat.name;
    let nameTimer = null;
    nameInput.addEventListener('input', () => {
      clearTimeout(nameTimer);
      nameTimer = setTimeout(() => {
        if (nameInput.value.trim()) {
          onUpdate(cat.id, { name: nameInput.value.trim() });
        }
      }, 500);
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'category-delete-btn';
    deleteBtn.textContent = 'X';
    deleteBtn.title = 'Delete category';
    deleteBtn.addEventListener('click', () => onDelete(cat.id));

    row.appendChild(colorInput);
    row.appendChild(nameInput);
    row.appendChild(deleteBtn);
    container.appendChild(row);
  });
}

// Returns black or white depending on background color brightness
function getContrastColor(hexColor) {
  const r = parseInt(hexColor.slice(1, 3), 16);
  const g = parseInt(hexColor.slice(3, 5), 16);
  const b = parseInt(hexColor.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? '#111111' : '#ffffff';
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
