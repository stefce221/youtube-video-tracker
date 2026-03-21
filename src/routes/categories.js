const express = require('express');
const categoryStore = require('../services/category-store');

const router = express.Router();

function parseId(id) {
  const num = parseInt(id, 10);
  return Number.isFinite(num) && num > 0 ? num : null;
}

router.get('/', (req, res, next) => {
  try {
    const categories = categoryStore.getAllCategories();
    const categoryMap = categoryStore.getCategoryMap();
    res.json({ success: true, data: { categories, categoryMap }, error: null });
  } catch (err) {
    next(err);
  }
});

router.post('/', (req, res, next) => {
  try {
    const { name, color } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Category name is required',
      });
    }

    if (color && !/^#[0-9a-fA-F]{6}$/.test(color)) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Color must be a valid hex color (e.g. #ff0000)',
      });
    }

    const existing = categoryStore.getCategoryByName(name.trim());
    if (existing) {
      return res.status(409).json({
        success: false,
        data: null,
        error: 'A category with this name already exists',
      });
    }

    const category = categoryStore.addCategory({
      name: name.trim(),
      color: color || '#aaaaaa',
    });

    res.status(201).json({ success: true, data: category, error: null });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Invalid ID',
      });
    }

    const { name, color } = req.body;

    if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Category name cannot be empty',
      });
    }

    if (color && !/^#[0-9a-fA-F]{6}$/.test(color)) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Color must be a valid hex color (e.g. #ff0000)',
      });
    }

    const category = categoryStore.updateCategory(id, {
      name: name ? name.trim() : undefined,
      color,
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        data: null,
        error: 'Category not found',
      });
    }

    res.json({ success: true, data: category, error: null });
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

    const result = categoryStore.deleteCategory(id);

    if (!result) {
      return res.status(404).json({
        success: false,
        data: null,
        error: 'Category not found',
      });
    }

    if (result.error) {
      return res.status(400).json({
        success: false,
        data: null,
        error: result.error,
      });
    }

    res.json({ success: true, data: null, error: null });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
