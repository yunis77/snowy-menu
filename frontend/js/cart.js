document.addEventListener('DOMContentLoaded', async () => {
  const { request, readCart, saveCart, escapeHtml, formatPrice, notify, translate } = window.Snowy;
  const root = document.querySelector('#cart-root');
  let currency = 'IQD';
  let tables = [];
  let tableLoadError = '';
  try {
    const [settings, tableData] = await Promise.all([request('/api/settings'), request('/api/tables')]);
    currency = settings.currency || 'IQD';
    tables = tableData;
  } catch (error) {
    notify(error.message, 'error');
    tableLoadError = error.message;
  }

  function render() {
    const cart = readCart();
    if (!cart.length) {
      root.innerHTML = `<div class="empty-state"><h3 data-i18n="emptyCart">${escapeHtml(translate('emptyCart'))}</h3><p data-i18n="emptyCartHint">${escapeHtml(translate('emptyCartHint'))}</p><a class="button button-dark" href="/menu.html"><span data-i18n="exploreMenu">${escapeHtml(translate('exploreMenu'))}</span> <span>↗</span></a>
        <form id="track-form" class="track-form"><input name="orderNumber" data-i18n-placeholder="orderNumber" placeholder="${escapeHtml(translate('orderNumber'))}" required aria-label="${escapeHtml(translate('orderNumber'))}"><input name="contact" data-i18n-placeholder="contactPlaceholder" placeholder="${escapeHtml(translate('contactPlaceholder'))}" required aria-label="${escapeHtml(translate('contactPlaceholder'))}"><button class="button button-outline" data-i18n="trackOrder">${escapeHtml(translate('trackOrder'))}</button></form><p id="track-result" class="track-result" aria-live="polite"></p></div>`;
      document.querySelector('#track-form').addEventListener('submit', track);
      return;
    }
    const total = cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
    const availableTables = tables.filter((table) => table.available);
    root.innerHTML = `<section class="cart-panel"><h2><span data-i18n="yourPicks">${escapeHtml(translate('yourPicks'))}</span> <span class="dish-meta">(${cart.reduce((sum, item) => sum + item.quantity, 0)})</span></h2>
      ${cart.map((item) => `<article class="cart-line"><img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.name)}"><div><h3>${escapeHtml(item.name)}</h3><small>${escapeHtml(Object.entries(item.customizations || {}).map(([key, value]) => `${key}: ${value}`).join(' · '))}</small><div class="quantity-control"><button data-quantity="-1" data-key="${escapeHtml(item.key)}" aria-label="Decrease quantity">−</button><span>${item.quantity}</span><button data-quantity="1" data-key="${escapeHtml(item.key)}" aria-label="Increase quantity">+</button></div></div><div class="cart-line-total">${formatPrice(item.price * item.quantity, currency)}<div class="cart-line-controls"><button class="remove-item" data-i18n="remove" data-remove="${escapeHtml(item.key)}">${escapeHtml(translate('remove'))}</button></div></div></article>`).join('')}
      <div class="cart-total-row"><span data-i18n="total">${escapeHtml(translate('total'))}</span><strong>${formatPrice(total, currency)}</strong></div></section>
      <section class="checkout-panel"><h2 data-i18n="checkout">${escapeHtml(translate('checkout'))}</h2><form id="checkout-form">
        <label><span data-i18n="customerName">${escapeHtml(translate('customerName'))}</span><input name="customerName" required minlength="2" maxlength="120" autocomplete="name"></label>
        <label><span data-i18n="contactLabel">${escapeHtml(translate('contactLabel'))}</span><input name="contact" required minlength="5" maxlength="40" autocomplete="tel"></label>
        <div><label data-i18n="serviceType">${escapeHtml(translate('serviceType'))}</label><div class="service-options"><label><input type="radio" name="serviceType" value="dine-in" checked> <span data-i18n="dineIn">${escapeHtml(translate('dineIn'))}</span></label><label><input type="radio" name="serviceType" value="takeaway"> <span data-i18n="takeaway">${escapeHtml(translate('takeaway'))}</span></label><label><input type="radio" name="serviceType" value="delivery"> <span data-i18n="delivery">${escapeHtml(translate('delivery'))}</span></label></div></div>
        <label id="table-label"><span data-i18n="chooseTable">${escapeHtml(translate('chooseTable'))}</span><select name="tableId" required ${availableTables.length ? '' : 'disabled'}><option value="">${escapeHtml(translate('selectAvailableTable'))}</option>${availableTables.map((table) => `<option value="${escapeHtml(table.id)}">Table ${String(table.table_number).padStart(2, '0')}</option>`).join('')}</select><small class="table-availability">${availableTables.length ? `${availableTables.length} ${escapeHtml(translate('tablesAvailable'))}` : escapeHtml(tableLoadError || translate('noTablesAvailable'))}</small></label>
        <label id="address-label" hidden><span data-i18n="deliveryAddress">${escapeHtml(translate('deliveryAddress'))}</span><input name="address" maxlength="300" autocomplete="street-address"></label>
        <label><span data-i18n="notes">${escapeHtml(translate('notes'))}</span><textarea name="notes" maxlength="1000" data-i18n-placeholder="notesPlaceholder" placeholder="${escapeHtml(translate('notesPlaceholder'))}"></textarea></label>
        <p id="checkout-error" class="form-error" role="alert"></p>
        <button class="button button-dark button-full" type="submit"><span data-i18n="placeOrder">${escapeHtml(translate('placeOrder'))}</span> · ${formatPrice(total, currency)} <span>↗</span></button>
      </form></section>`;
    root.querySelectorAll('[data-quantity]').forEach((button) => button.addEventListener('click', () => {
      const next = readCart().map((item) => item.key === button.dataset.key
        ? { ...item, quantity: Math.min(50, item.quantity + Number(button.dataset.quantity)) } : item)
        .filter((item) => item.quantity > 0);
      saveCart(next);
      render();
    }));
    root.querySelectorAll('[data-remove]').forEach((button) => button.addEventListener('click', () => {
      saveCart(readCart().filter((item) => item.key !== button.dataset.remove));
      render();
    }));
    root.querySelectorAll('[name="serviceType"]').forEach((radio) => radio.addEventListener('change', () => {
      const delivery = root.querySelector('[name="serviceType"]:checked').value === 'delivery';
      const dineIn = root.querySelector('[name="serviceType"]:checked').value === 'dine-in';
      root.querySelector('#address-label').hidden = !delivery;
      root.querySelector('[name="address"]').required = delivery;
      root.querySelector('#table-label').hidden = !dineIn;
      root.querySelector('[name="tableId"]').required = dineIn;
    }));
    root.querySelector('[name="serviceType"]:checked').dispatchEvent(new Event('change'));
    root.querySelector('#checkout-form').addEventListener('submit', submitOrder);
  }

  async function submitOrder(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const errorEl = form.querySelector('#checkout-error');
    const button = form.querySelector('button[type="submit"]');
    const serviceType = form.elements.serviceType.value;
    if (serviceType === 'dine-in' && !form.elements.tableId.value) {
      form.querySelector('#checkout-error').textContent = 'Choose an available table or select takeaway or delivery.';
      return;
    }
    button.disabled = true;
    button.textContent = translate('sendingOrder');
    errorEl.textContent = '';
    const formData = new FormData(form);
    try {
      const order = await request('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName: formData.get('customerName'),
          contact: formData.get('contact'),
          serviceType: formData.get('serviceType'),
          tableId: formData.get('serviceType') === 'dine-in' ? formData.get('tableId') : null,
          address: formData.get('address'),
          notes: formData.get('notes'),
          items: readCart().map((item) => ({
            menuItemId: item.menuItemId, quantity: item.quantity, customizations: item.customizations
          }))
        })
      });
      saveCart([]);
      root.innerHTML = `<section class="confirmation"><div class="confirm-mark">✓</div><p class="eyebrow" data-i18n="orderReceived">${escapeHtml(translate('orderReceived'))}</p><h2><span data-i18n="thankYou">${escapeHtml(translate('thankYou'))}</span>, ${escapeHtml(formData.get('customerName'))}.</h2><p data-i18n="orderNo">${escapeHtml(translate('orderNo'))}</p><code>${escapeHtml(order.orderNumber)}</code>${order.tableNumber ? `<p>${escapeHtml(translate('diningAtTable'))} ${String(order.tableNumber).padStart(2, '0')}</p>` : ''}<p><span data-i18n="orderTotal">${escapeHtml(translate('orderTotal'))}</span>: ${formatPrice(order.total, order.currency || currency)}</p><p data-i18n="trackingHint">${escapeHtml(translate('trackingHint'))}</p>
        <form id="track-form" class="track-form"><input name="orderNumber" data-i18n-placeholder="orderNumber" value="${escapeHtml(order.orderNumber)}" required aria-label="${escapeHtml(translate('orderNumber'))}"><input name="contact" value="${escapeHtml(formData.get('contact'))}" required aria-label="${escapeHtml(translate('contactPlaceholder'))}"><button class="button button-outline" data-i18n="trackOrder">${escapeHtml(translate('trackOrder'))}</button></form><p id="track-result" class="track-result" aria-live="polite"></p><a class="text-link" href="/menu.html" data-i18n="backToMenu">${escapeHtml(translate('backToMenu'))}</a></section>`;
      document.querySelector('#track-form').addEventListener('submit', track);
    } catch (error) {
      errorEl.textContent = error.message;
      button.disabled = false;
      button.innerHTML = 'Try placing your order again <span>↗</span>';
    }
  }

  async function track(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const result = form.parentElement.querySelector('#track-result');
    result.textContent = translate('checking');
    const data = new FormData(form);
    try {
      const order = await request('/api/orders/track', {
        method: 'POST',
        body: JSON.stringify({ orderNumber: data.get('orderNumber'), contact: data.get('contact') })
      });
      const tableNumber = order.restaurant_tables?.table_number;
      result.textContent = `Status: ${order.status.replaceAll('_', ' ')}${tableNumber ? ` · Table ${String(tableNumber).padStart(2, '0')}` : ''} · ${formatPrice(order.total, order.currency || currency)}`;
    } catch (error) {
      result.textContent = error.message;
    }
  }

  render();
});
