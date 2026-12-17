const { query: dbQuery } = require('../config/database');
const crypto = require('node:crypto');

function parseJson(value, fallback) {
  if (typeof value !== 'string') return value ?? fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function serializeMenuItem(row) {
  return {
    ...row,
    ingredients: parseJson(row.ingredients, []),
    customizations: parseJson(row.customizations, []),
    available: Boolean(row.available),
    popular: Boolean(row.popular),
    featured: Boolean(row.featured),
    categories: row.category_name === undefined ? undefined : {
      id: row.category_id,
      name: row.category_name,
      slug: row.category_slug
    }
  };
}

async function listItems(filters) {
  const values = [];
  const conditions = [];
  if (!filters.includeUnavailable) conditions.push('item.available = 1');
  if (filters.category) {
    values.push(filters.category);
    conditions.push(`category.slug = $${values.length}`);
  }
  if (filters.search) {
    values.push(`%${filters.search.toLocaleLowerCase()}%`);
    const parameter = `$${values.length}`;
    conditions.push(`(
      lower(item.name) LIKE ${parameter}
      OR lower(item.description) LIKE ${parameter}
      OR lower(CAST(item.ingredients AS TEXT)) LIKE ${parameter}
    )`);
  }

  const orderBy = filters.sort === 'price-asc' ? 'item.price ASC, item.name ASC'
    : filters.sort === 'price-desc' ? 'item.price DESC, item.name ASC'
      : 'item.featured DESC, item.name ASC';
  const { rows } = await dbQuery(`
    SELECT item.*, category.name AS category_name, category.slug AS category_slug
    FROM menu_items item
    JOIN categories category ON category.id = item.category_id
    ${conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''}
    ORDER BY ${orderBy}
  `, values);
  return rows.map(serializeMenuItem);
}

async function listCategories() {
  const { rows } = await dbQuery('SELECT * FROM categories ORDER BY sort_order, name');
  return rows;
}

const itemColumns = {
  name: 'name',
  description: 'description',
  price: 'price',
  category_id: 'category_id',
  image_url: 'image_url',
  ingredients: 'ingredients',
  customizations: 'customizations',
  available: 'available',
  popular: 'popular',
  featured: 'featured'
};

async function createItem(item) {
  const id = crypto.randomUUID();
  await dbQuery(`
    INSERT INTO menu_items
      (id, name, description, price, category_id, image_url, ingredients, customizations, available, popular, featured)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
  `, [id, item.name, item.description, item.price, item.category_id, item.image_url ?? null,
    JSON.stringify(item.ingredients), JSON.stringify(item.customizations),
    Number(item.available), Number(item.popular), Number(item.featured)]);
  const { rows } = await dbQuery(`
    SELECT item.*, category.name AS category_name, category.slug AS category_slug
    FROM menu_items item JOIN categories category ON category.id = item.category_id
    WHERE item.id = $1
  `, [id]);
  return serializeMenuItem(rows[0]);
}

async function updateItem(id, changes) {
  const fields = Object.keys(changes);
  if (!fields.length) return null;
  const values = fields.map((field) => {
    const value = changes[field];
    if (field === 'ingredients' || field === 'customizations') return JSON.stringify(value);
    if (['available', 'popular', 'featured'].includes(field)) return Number(value);
    return value;
  });
  const setters = fields.map((field, index) => `${itemColumns[field]} = $${index + 2}`);
  const { rows } = await dbQuery(`
    UPDATE menu_items SET ${setters.join(', ')}, updated_at = CURRENT_TIMESTAMP
    WHERE id = $1
    RETURNING *
  `, [id, ...values]);
  if (!rows[0]) return null;
  const updated = await listItems({ includeUnavailable: true, category: '', search: '', sort: 'name' });
  return updated.find((item) => item.id === id) || null;
}

async function deleteItem(id) {
  const { rowCount } = await dbQuery('DELETE FROM menu_items WHERE id = $1', [id]);
  return rowCount > 0;
}

module.exports = { listItems, listCategories, createItem, updateItem, deleteItem };
