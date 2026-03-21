const express = require('express');
const { extractVideoId, fetchVideoMetadata } = require('../services/youtube');
const videoStore = require('../services/video-store');
const { VALID_STATUSES } = require('../config');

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
    });

    res.status(201).json({ success: true, data: video, error: null });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Invalid ID',
      });
    }

    const { status } = req.body;
    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        data: null,
        error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`,
      });
    }

    const video = videoStore.updateStatus(id, status);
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

module.exports = router;
