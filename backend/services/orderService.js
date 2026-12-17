const crypto = require('node:crypto');
const { query, transaction } = require('../config/database');

function orderError(message) {
  const error = new Error(message);
  error.code = 'ORDER_INVALID';
  return error;
}

function getOptionName(option) {
  return typeof option === 'string' ? option : option?.name;
}

async function createOrder(order) {
  return transaction(async (tx) => {
    let table = null;
    if (order.serviceType === 'dine-in') {
      table = (await tx.query(
        `UPDATE restaurant_tables
         SET status = 'has_active_order', updated_at = CURRENT_TIMESTAMP
         WHERE id = $1 AND status = 'available'
         RETURNING id, table_number`,
        [order.tableId]
      )).rows[0];
      if (!table) throw orderError('That table is not available. Choose another table.');
    }

    let total = 0;
    const lines = [];
    for (const requestedItem of order.items) {
      const item = (await tx.query(
        'SELECT id, name, price, customizations FROM menu_items WHERE id = $1 AND available = 1',
        [requestedItem.menuItemId]
      )).rows[0];
      if (!item) throw orderError('An item is unavailable. Refresh the menu and try again.');
      const groups = typeof item.customizations === 'string'
        ? JSON.parse(item.customizations)
        : item.customizations;
      const selections = requestedItem.customizations || {};
      let unitPrice = Number(item.price);

      for (const [groupName, selectedName] of Object.entries(selections)) {
        const group = groups.find((candidate) => candidate.name === groupName);
        const option = group?.options.find((candidate) => getOptionName(candidate) === selectedName);
        if (!option) throw orderError('One of the selected menu options is invalid.');
        unitPrice += typeof option === 'string' ? 0 : Number(option.price_delta) || 0;
      }

      total += unitPrice * requestedItem.quantity;
      lines.push({
        id: crypto.randomUUID(),
        menu_item_id: item.id,
        name: item.name,
        unit_price: unitPrice,
        quantity: requestedItem.quantity,
        customizations: selections
      });
    }

    const orderId = crypto.randomUUID();
    const orderNumber = `SNW-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
    const currency = (await tx.query('SELECT currency FROM restaurant_settings WHERE id = 1')).rows[0]?.currency || 'IQD';
    await tx.query(`
      INSERT INTO orders
        (id, order_number, customer_name, contact, service_type, table_id, address, notes, status, currency, subtotal, total)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending', $9, $10, $10)
    `, [orderId, orderNumber, order.customerName.trim(), order.contact.trim(), order.serviceType,
      table?.id || null, order.address?.trim() || null, order.notes?.trim() || null,
      currency, total]);

    for (const line of lines) {
      await tx.query(`
        INSERT INTO order_items (id, order_id, menu_item_id, name, unit_price, quantity, customizations)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [line.id, orderId, line.menu_item_id, line.name, line.unit_price, line.quantity,
        JSON.stringify(line.customizations)]);
    }

    return {
      id: orderId,
      orderNumber,
      status: 'pending',
      total,
      currency,
      tableNumber: table?.table_number || null
    };
  });
}

async function trackOrder(orderNumber, contact) {
  const order = (await query(`
    SELECT id, order_number, status, service_type, total, currency, created_at, table_id
    FROM orders WHERE order_number = $1 AND contact = $2
  `, [orderNumber, contact])).rows[0];
  if (!order) return null;
  const orderItems = (await query(
    'SELECT name, quantity FROM order_items WHERE order_id = $1 ORDER BY created_at, id',
    [order.id]
  )).rows;
  const table = order.table_id
    ? (await query('SELECT table_number FROM restaurant_tables WHERE id = $1', [order.table_id])).rows[0]
    : null;
  return {
    ...order,
    order_items: orderItems,
    restaurant_tables: table || null
  };
}

module.exports = { createOrder, trackOrder };
