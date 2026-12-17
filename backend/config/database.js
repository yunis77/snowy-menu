const { AsyncLocalStorage } = require('node:async_hooks');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { Pool } = require('pg');
const { DatabaseSync } = require('node:sqlite');

const databaseDirectory = path.resolve(__dirname, '..', '..', 'database');
const catalogFile = path.join(databaseDirectory, 'catalog.json');
const transactionStorage = new AsyncLocalStorage();
const postgres = Boolean(process.env.DATABASE_URL);
const databaseFile = path.resolve(process.env.DATABASE_FILE || path.join(databaseDirectory, 'snowy.sqlite'));
if (!postgres) fs.mkdirSync(path.dirname(databaseFile), { recursive: true });
const database = postgres ? null : new DatabaseSync(databaseFile);
const pool = postgres ? new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: true },
  max: 3,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 10000
}) : null;

if (database) {
  database.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
}

let initialization;
let sqliteTransactionQueue = Promise.resolve();

function runSqliteQuery(text, values) {
  const bindings = [];
  const sql = text.replace(/\$(\d+)/g, (_match, index) => {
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

async function query(text, values = []) {
  const context = transactionStorage.getStore();
  if (context) return context.query(text, values);
  if (pool) return pool.query(text, values);
  await sqliteTransactionQueue;
  return runSqliteQuery(text, values);
}

async function transaction(callback) {
  if (pool) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await transactionStorage.run(
        { query: (text, values = []) => client.query(text, values) },
        () => callback({ query })
      );
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  const previous = sqliteTransactionQueue;
  let release;
  sqliteTransactionQueue = new Promise((resolve) => { release = resolve; });
  await previous;
  let started = false;
  try {
    database.exec('BEGIN IMMEDIATE');
    started = true;
    const result = await transactionStorage.run(
      { query: (text, values = []) => runSqliteQuery(text, values) },
      () => callback({ query })
    );
    database.exec('COMMIT');
    started = false;
    return result;
  } catch (error) {
    if (started) database.exec('ROLLBACK');
    throw error;
  } finally {
    release();
  }
}

async function seedPostgres() {
  const { categories, items: catalog } = JSON.parse(fs.readFileSync(catalogFile, 'utf8'));
  if (!Array.isArray(categories) || !Array.isArray(catalog) || !categories.length) {
    throw new Error('The SNOWY menu catalog is missing or invalid in database/catalog.json.');
  }
  const uniqueImages = new Set(catalog.map((item) => item.image_url));
  if (uniqueImages.size !== catalog.length || catalog.some((item) => !item.image_url)) {
    throw new Error('Every SNOWY menu item must have a unique catalog photo.');
  }

  await transaction(async (tx) => {
    const categoryValues = [];
    const categoryRows = categories.map((category, index) => {
      const offset = index * 4;
      categoryValues.push(crypto.randomUUID(), category.name, category.slug, Number(category.sort_order));
      return `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4})`;
    });
    await tx.query(`
      INSERT INTO categories (id, name, slug, sort_order)
      VALUES ${categoryRows.join(', ')}
      ON CONFLICT DO NOTHING
    `, categoryValues);

    const { rows: categoryRecords } = await tx.query('SELECT id, slug FROM categories');
    const categoryIds = new Map(categoryRecords.map((category) => [category.slug, category.id]));
    const { rows: existingItems } = await tx.query(
      'SELECT category_id, lower(name) AS lower_name FROM menu_items'
    );
    const existing = new Set(existingItems.map((item) => `${item.category_id}:${item.lower_name}`));
    const missing = catalog.filter((item) => {
      const categoryId = categoryIds.get(item.category);
      if (!categoryId) throw new Error(`Missing menu category "${item.category}" for "${item.name}".`);
      if (!item.image_url) throw new Error(`Missing unique photo for menu item "${item.name}".`);
      return !existing.has(`${categoryId}:${item.name.toLowerCase()}`);
    });

    for (let offset = 0; offset < missing.length; offset += 400) {
      const chunk = missing.slice(offset, offset + 400);
      const values = [];
      const rows = chunk.map((item, index) => {
        const base = index * 11;
        values.push(
          crypto.randomUUID(),
          categoryIds.get(item.category),
          item.name,
          item.description,
          item.price,
          item.image_url,
          JSON.stringify(item.ingredients),
          JSON.stringify(item.customizations),
          1,
          Number(Boolean(item.popular)),
          Number(Boolean(item.featured))
        );
        return `(${Array.from({ length: 11 }, (_value, field) => `$${base + field + 1}`).join(', ')})`;
      });
      await tx.query(`
        INSERT INTO menu_items
          (id, category_id, name, description, price, image_url, ingredients, customizations, available, popular, featured)
        VALUES ${rows.join(', ')}
        ON CONFLICT DO NOTHING
      `, values);
    }

    const tableValues = [];
    const tableRows = Array.from({ length: 20 }, (_value, index) => {
      const offset = index * 3;
      tableValues.push(crypto.randomUUID(), index + 1, 'available');
      return `($${offset + 1}, $${offset + 2}, $${offset + 3})`;
    });
    await tx.query(`
      INSERT INTO restaurant_tables (id, table_number, status)
      VALUES ${tableRows.join(', ')}
      ON CONFLICT (table_number) DO NOTHING
    `, tableValues);
  });
}

function seedSqlite() {
  const { categories, items: catalog } = JSON.parse(fs.readFileSync(catalogFile, 'utf8'));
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
  const insertTable = database.prepare(
    "INSERT INTO restaurant_tables (id, table_number, status) VALUES (?, ?, 'available') ON CONFLICT(table_number) DO NOTHING"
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
    for (let tableNumber = 1; tableNumber <= 20; tableNumber += 1) {
      insertTable.run(crypto.randomUUID(), tableNumber);
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

async function initialize() {
  if (process.env.VERCEL && !process.env.DATABASE_URL) {
    throw new Error('Set DATABASE_URL to your Supabase Postgres connection string in Vercel.');
  }

  const schemaFile = path.join(databaseDirectory, postgres ? 'schema.postgres.sql' : 'schema.sql');
  if (postgres) {
    const { rows } = await pool.query("SELECT to_regclass('public.admin_users') AS table_name");
    if (!rows[0].table_name) await pool.query(fs.readFileSync(schemaFile, 'utf8'));
    await seedPostgres();
  } else {
    database.exec(fs.readFileSync(schemaFile, 'utf8'));
    seedSqlite();
  }
}

function ensureDatabase() {
  if (!initialization) {
    initialization = initialize().catch((error) => {
      initialization = undefined;
      throw error;
    });
  }
  return initialization;
}

async function checkConnection() {
  if (postgres) {
    await pool.query('SELECT 1');
    return;
  }
  database.prepare('SELECT 1').get();
}

async function closeDatabase() {
  if (pool) await pool.end();
  else database.close();
}

module.exports = { query, transaction, ensureDatabase, checkConnection, closeDatabase, databaseFile };
