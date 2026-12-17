const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const databaseDirectory = path.resolve(__dirname, '..', '..', 'database');
const databaseFile = path.resolve(process.env.DATABASE_FILE || path.join(databaseDirectory, 'snowy.sqlite'));
fs.mkdirSync(path.dirname(databaseFile), { recursive: true });

const database = new DatabaseSync(databaseFile);
database.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
database.exec(fs.readFileSync(path.join(databaseDirectory, 'schema.sql'), 'utf8'));

function seedMenu() {
  const { categories, items: catalog } = JSON.parse(
    fs.readFileSync(path.join(databaseDirectory, 'catalog.json'), 'utf8')
  );
  if (!Array.isArray(categories) || !Array.isArray(catalog) || !categories.length) {
    throw new Error('The SNOWY menu catalog is missing or invalid in database/catalog.json.');
  }
  const uniqueImages = new Set(catalog.map((item) => item.image_url));
  if (uniqueImages.size !== catalog.length || catalog.some((item) => !item.image_url)) {
    throw new Error('Every SNOWY menu item must have a unique catalog photo.');
  }

  const insertCategory = database.prepare(
    'INSERT INTO categories (id, name, slug, sort_order) VALUES (?, ?, ?, ?) ON CONFLICT(slug) DO NOTHING'
  );
  const getCategory = database.prepare('SELECT id FROM categories WHERE slug = ?');
  const insertMenuItem = database.prepare(`
    INSERT INTO menu_items
      (id, category_id, name, description, price, image_url, ingredients, customizations, available, popular, featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);
  const existingMenuItem = database.prepare(
    'SELECT id FROM menu_items WHERE category_id = ? AND lower(name) = lower(?)'
  );

  database.exec('BEGIN IMMEDIATE');
  try {
    for (const category of categories) {
      insertCategory.run(crypto.randomUUID(), category.name, category.slug, Number(category.sort_order));
    }

    for (const item of catalog) {
      const category = getCategory.get(item.category);
      if (!category) throw new Error(`Missing menu category "${item.category}" for "${item.name}".`);
      if (!item.image_url) throw new Error(`Missing unique photo for menu item "${item.name}".`);
      if (existingMenuItem.get(category.id, item.name)) continue;
      insertMenuItem.run(
        crypto.randomUUID(),
        category.id,
        item.name,
        item.description,
        item.price,
        item.image_url,
        JSON.stringify(item.ingredients),
        JSON.stringify(item.customizations),
        Number(Boolean(item.popular)),
        Number(Boolean(item.featured))
      );
    }

    const insertTable = database.prepare(
      "INSERT INTO restaurant_tables (id, table_number, status) VALUES (?, ?, 'available') ON CONFLICT(table_number) DO NOTHING"
    );
    for (let tableNumber = 1; tableNumber <= 20; tableNumber += 1) {
      insertTable.run(crypto.randomUUID(), tableNumber);
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

seedMenu();

function query(text, values = []) {
  const bindings = [];
  const sql = text
    .replace(/\$(\d+)/g, (_match, index) => {
      bindings.push(values[Number(index) - 1]);
      return '?';
    });
  const statement = database.prepare(sql);
  if (statement.columns().length) {
    const rows = statement.all(...bindings);
    return { rows, rowCount: rows.length };
  }
  const result = statement.run(...bindings);
  return { rows: [], rowCount: Number(result.changes) };
}

function transaction(callback) {
  database.exec('BEGIN IMMEDIATE');
  try {
    const result = callback();
    database.exec('COMMIT');
    return result;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

function checkConnection() {
  database.prepare('SELECT 1').get();
}

function closeDatabase() {
  database.close();
}

module.exports = { query, transaction, checkConnection, closeDatabase, databaseFile };
