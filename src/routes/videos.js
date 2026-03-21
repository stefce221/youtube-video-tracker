const express = require('express');
const { extractVideoId, fetchVideoMetadata } = require('../services/youtube');
const videoStore = require('../services/video-store');
const categoryStore = require('../services/category-store');

const router = express.Router();

function parseId(id) {
  const num = parseInt(id, 10);
  return Number.isFinite(num) && num > 0 ? num : null;
}

router.get('/', (req, res, next) => {
  try {
    const videos = videoStore.getAllVideos();
    res.json({ success: true, data: videos, error: null });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { url } = req.body;

    if (!url || typeof url !== 'string' || !url.trim()) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'URL is required',
      });
    }

    const videoId = extractVideoId(url.trim());
    if (!videoId) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Invalid YouTube URL',
      });
    }

    const existing = videoStore.findByVideoId(videoId);
    if (existing) {
      return res.status(409).json({
        success: false,
        data: null,
        error: 'This video is already in your list',
      });
    }

    const metadata = await fetchVideoMetadata(videoId);
    const video = videoStore.addVideo({
      url: url.trim(),
      videoId,
      title: metadata.title,
      channelName: metadata.channelName,
      duration: metadata.duration,
      publishedAt: metadata.publishedAt,
    });

    res.status(201).json({ success: true, data: video, error: null });
  } catch (err) {
    next(err);
  }
});

// Add category to video
router.post('/:id/categories/:categoryId', (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const categoryId = parseId(req.params.categoryId);
    if (!id || !categoryId) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Invalid ID',
      });
    }

    const video = videoStore.addVideoCategory(id, categoryId);
    if (!video) {
      return res.status(404).json({
        success: false,
        data: null,
        error: 'Video not found',
      });
    }

    res.json({ success: true, data: video, error: null });
  } catch (err) {
    next(err);
  }
});

// Remove category from video
router.delete('/:id/categories/:categoryId', (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const categoryId = parseId(req.params.categoryId);
    if (!id || !categoryId) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Invalid ID',
      });
    }

    const video = videoStore.removeVideoCategory(id, categoryId);
    if (!video) {
      return res.status(404).json({
        success: false,
        data: null,
        error: 'Video or category assignment not found',
      });
    }

    res.json({ success: true, data: video, error: null });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/comment', (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Invalid ID',
      });
    }

    const { comment } = req.body;
    if (typeof comment !== 'string') {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Comment must be a string',
      });
    }

    const video = videoStore.updateComment(id, comment);
    if (!video) {
      return res.status(404).json({
        success: false,
        data: null,
        error: 'Video not found',
      });
    }

    res.json({ success: true, data: video, error: null });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Invalid ID',
      });
    }

    const deleted = videoStore.deleteVideo(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        data: null,
        error: 'Video not found',
      });
    }

    res.json({ success: true, data: null, error: null });
  } catch (err) {
    next(err);
  }
});

// Export all data as JSON
router.get('/export', (req, res, next) => {
  try {
    const videos = videoStore.getAllVideos();
    const categories = categoryStore.getAllCategories();

    const exportData = {
      version: 2,
      exportedAt: new Date().toISOString(),
      categories: categories.map(({ name, color, sort_order }) => ({ name, color, sort_order })),
      videos: videos.map(({ url, video_id, title, channel_name, categories: cats, comment, duration, published_at, created_at }) => ({
        url,
        video_id,
        title,
        channel_name,
        categories: cats.map((c) => c.name),
        comment,
        duration,
        published_at,
        created_at,
      })),
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="youtube-tracker-export-${new Date().toISOString().slice(0, 10)}.json"`);
    res.json(exportData);
  } catch (err) {
    next(err);
  }
});

// Import data from JSON (supports v1 with status and v2 with categories)
router.post('/import', (req, res, next) => {
  try {
    const { categories, videos, version } = req.body;

    if (!videos || !Array.isArray(videos)) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Invalid import format: missing videos array',
      });
    }

    let importedCategories = 0;
    let importedVideos = 0;
    let skippedVideos = 0;

    // Import categories first
    if (categories && Array.isArray(categories)) {
      categories.forEach((cat) => {
        if (cat.name && typeof cat.name === 'string') {
          const existing = categoryStore.getCategoryByName(cat.name.trim());
          if (!existing) {
            categoryStore.addCategory({
              name: cat.name.trim(),
              color: cat.color || '#aaaaaa',
            });
            importedCategories++;
          }
        }
      });
    }

    // Import videos
    videos.forEach((v) => {
      if (!v.url || !v.video_id || !v.title || !v.channel_name) {
        skippedVideos++;
        return;
      }

      const existing = videoStore.findByVideoId(v.video_id);
      if (existing) {
        skippedVideos++;
        return;
      }

      // Resolve category IDs
      const categoryIds = [];
      if (version >= 2 && v.categories && Array.isArray(v.categories)) {
        // V2: categories is an array of names
        v.categories.forEach((catName) => {
          const cat = categoryStore.getCategoryByName(catName);
          if (cat) categoryIds.push(cat.id);
        });
      } else if (v.status) {
        // V1: status is a slug like "not_watched"
        const allCats = categoryStore.getAllCategories();
        const match = allCats.find((c) => c.name.toLowerCase().replace(/\s+/g, '_') === v.status);
        if (match) categoryIds.push(match.id);
      }

      videoStore.importVideo({
        url: v.url,
        videoId: v.video_id,
        title: v.title,
        channelName: v.channel_name,
        comment: v.comment || '',
        categoryIds,
      });
      importedVideos++;
    });

    res.json({
      success: true,
      data: {
        importedCategories,
        importedVideos,
        skippedVideos,
      },
      error: null,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
