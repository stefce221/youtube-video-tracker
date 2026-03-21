const db = require('../db/connection');

function getAllCategories() {
  return db.prepare('SELECT * FROM categories ORDER BY sort_order ASC, id ASC').all();
}

function getCategoryById(id) {
  return db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
}

function getCategoryByName(name) {
  return db.prepare('SELECT * FROM categories WHERE name = ?').get(name);
}

function addCategory({ name, color }) {
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) as max_order FROM categories').get();
  const sortOrder = maxOrder.max_order + 1;

  const stmt = db.prepare('INSERT INTO categories (name, color, sort_order) VALUES (?, ?, ?)');
  const result = stmt.run(name, color, sortOrder);
  return db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);
}

function updateCategory(id, { name, color }) {
  const updates = [];
  const values = [];

  if (name !== undefined) {
    updates.push('name = ?');
    values.push(name);
  }
  if (color !== undefined) {
    updates.push('color = ?');
    values.push(color);
  }

  if (updates.length === 0) {
    return getCategoryById(id);
  }

  values.push(id);
  const stmt = db.prepare(`UPDATE categories SET ${updates.join(', ')} WHERE id = ?`);
  const result = stmt.run(...values);

  if (result.changes === 0) {
    return null;
  }

  return db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
}

function deleteCategory(id) {
  // Don't allow deleting if videos use this category
  const category = getCategoryById(id);
  if (!category) {
    return null;
  }

  const slug = nameToSlug(category.name);
  const videosUsing = db.prepare('SELECT COUNT(*) as count FROM videos WHERE status = ?').get(slug);
  if (videosUsing.count > 0) {
    return { error: `Cannot delete: ${videosUsing.count} video(s) use this category. Change their status first.` };
  }

  const result = db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  return result.changes > 0 ? { success: true } : null;
}

function nameToSlug(name) {
  return name.toLowerCase().replace(/\s+/g, '_');
}

function getValidStatuses() {
  const categories = getAllCategories();
  return categories.map((c) => nameToSlug(c.name));
}

function getCategoryMap() {
  const categories = getAllCategories();
  const map = {};
  categories.forEach((c) => {
    map[nameToSlug(c.name)] = { name: c.name, color: c.color };
  });
  return map;
}

module.exports = {
  getAllCategories,
  getCategoryById,
  getCategoryByName,
  addCategory,
  updateCategory,
  deleteCategory,
  nameToSlug,
  getValidStatuses,
  getCategoryMap,
};
