document.addEventListener('DOMContentLoaded', () => {
  const { request, escapeHtml, formatPrice, notify, tokenKey } = window.Snowy;
  const token = localStorage.getItem(tokenKey);
  if (!token) {
    window.location.replace('/login.html');
    return;
  }
  document.querySelector('#admin-name').textContent = `${localStorage.getItem('snowy_admin_name') || 'team'}.`;
  let categories = [];
  let menu = [];
  let tables = [];
  let currency = 'IQD';
  const orderStatuses = ['pending', 'accepted', 'preparing', 'ready', 'completed', 'rejected'];
  const tableStatuses = ['available', 'occupied', 'needs_cleaning'];
  function uploadedImageFilename(url) {
    if (!url) return null;
    try {
      const imageUrl = new URL(url, window.location.origin);
      if (imageUrl.origin !== window.location.origin) return null;
      const match = imageUrl.pathname.match(/^\/uploads\/([\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}\.(?:jpg|png|webp))$/i);
      return match?.[1] || null;
    } catch {
      return null;
    }
  }
  async function deleteUploadedImage(url) {
    const filename = uploadedImageFilename(url);
    if (!filename) return null;
    try {
      await request(`/api/uploads/${encodeURIComponent(filename)}`, { method: 'DELETE', auth: true });
      return null;
    } catch (error) {
      return error.message;
    }
  }
  const tableStatusLabels = {
    available: 'Available',
    occupied: 'Occupied',
    has_active_order: 'Has active order',
    needs_cleaning: 'Needs cleaning'
  };

  async function loadAll() {
    try {
      const [dashboard, orders, items, categoryData, settings, tableData] = await Promise.all([
        request('/api/dashboard', { auth: true }),
        request('/api/orders', { auth: true }),
        request('/api/menu?admin=true', { auth: true }),
        request('/api/menu/categories'),
        request('/api/settings'),
        request('/api/tables?admin=true', { auth: true })
      ]);
      categories = categoryData;
      menu = items;
      tables = tableData;
      currency = settings.currency || 'IQD';
      document.querySelector('#stat-total').textContent = dashboard.totalOrders;
      document.querySelector('#stat-pending').textContent = dashboard.pendingOrders;
      document.querySelector('#stat-completed').textContent = dashboard.completedOrders;
      document.querySelector('#stat-items').textContent = dashboard.menuItems;
      document.querySelector('#pending-badge').textContent = dashboard.pendingOrders || '';
      renderOrders(orders);
      renderTables();
      renderMenu();
      renderCategories();
      populateCategorySelect();
      populateSettings(settings);
    } catch (error) {
      if (error.status === 401) {
        localStorage.removeItem(tokenKey);
        window.location.replace('/login.html');
        return;
      }
      notify(error.message, 'error');
      document.querySelector('#orders-list').innerHTML = `<p class="admin-empty">${escapeHtml(error.message)}</p>`;
    }
  }

  function renderOrders(orders) {
    const list = document.querySelector('#orders-list');
    if (!orders.length) {
      list.innerHTML = '<p class="admin-empty">No orders yet. They’ll appear here when guests place an order.</p>';
      return;
    }
    list.innerHTML = orders.map((order) => `<article class="order-row">
      <div><strong>${escapeHtml(order.order_number)}</strong><small>${escapeHtml(order.customer_name)} · ${escapeHtml(order.contact)}</small></div>
      <div>${order.order_items.map((item) => `${item.quantity} × ${escapeHtml(item.name)}`).join('<br>')}<small>${escapeHtml(order.service_type)}${order.restaurant_tables?.table_number ? ` · Table ${String(order.restaurant_tables.table_number).padStart(2, '0')}` : ''}${order.address ? ` · ${escapeHtml(order.address)}` : ''}${order.notes ? ` · Note: ${escapeHtml(order.notes)}` : ''}</small></div>
      <span class="order-status">${escapeHtml(order.status)}</span><div class="order-total">${formatPrice(order.total, order.currency || currency)}<div class="order-actions"><select aria-label="Update status" data-status-id="${escapeHtml(order.id)}">${orderStatuses.map((status) => `<option value="${status}"${status === order.status ? ' selected' : ''}>${status}</option>`).join('')}</select></div></div>
      </article>`).join('');
  }

  function renderTables() {
    const list = document.querySelector('#tables-list');
    list.innerHTML = tables.map((table) => {
      const active = table.status === 'has_active_order';
      const status = tableStatusLabels[table.status] || table.status;
      return `<article class="table-admin-row"><div class="table-admin-number">Table ${String(table.table_number).padStart(2, '0')}</div><span class="table-status table-status--${escapeHtml(table.status)}">${escapeHtml(status)}</span>${table.active_order ? `<small class="table-active-order">${escapeHtml(table.active_order.order_number)} · ${escapeHtml(table.active_order.customer_name)}</small>` : '<small class="table-active-order">No active dine-in order</small>'}<label class="table-status-control">Update status<select aria-label="Update status for table ${String(table.table_number).padStart(2, '0')}" data-table-status-id="${escapeHtml(table.id)}" ${active ? 'disabled' : ''}>${active ? `<option value="has_active_order" selected>Has active order</option>` : ''}${tableStatuses.map((value) => `<option value="${value}"${value === table.status ? ' selected' : ''}>${tableStatusLabels[value]}</option>`).join('')}</select></label></article>`;
    }).join('') || '<p class="admin-empty">No restaurant tables have been configured.</p>';
  }

  function renderMenu() {
    const list = document.querySelector('#admin-menu-list');
    list.innerHTML = menu.map((item) => `<article class="admin-item-row"><img src="${escapeHtml(item.image_url || '')}" alt=""><strong>${escapeHtml(item.name)}${item.available ? '' : ' · Unavailable'}</strong><small>${escapeHtml(item.categories?.name || '')} · ${formatPrice(item.price, currency)}</small><button data-edit="${escapeHtml(item.id)}">Edit</button><button class="delete-button" data-delete-item="${escapeHtml(item.id)}">Delete</button></article>`).join('') || '<p class="admin-empty">Your menu is ready for its first dish.</p>';
  }

  function renderCategories() {
    document.querySelector('#category-list').innerHTML = categories.map((category) =>
      `<article class="category-admin-row"><strong>${escapeHtml(category.name)}</strong><small>${escapeHtml(category.slug)} · order ${category.sort_order}</small><button data-edit-category="${escapeHtml(category.id)}">Edit</button><button class="delete-button" data-delete-category="${escapeHtml(category.id)}">Delete</button></article>`
    ).join('') || '<p class="admin-empty">Add categories to organize your menu.</p>';
  }

  function populateCategorySelect() {
    document.querySelector('#item-category').innerHTML = categories.map((category) =>
      `<option value="${escapeHtml(category.id)}">${escapeHtml(category.name)}</option>`
    ).join('');
  }

  function populateSettings(settings) {
    const form = document.querySelector('#settings-form');
    for (const [key, value] of Object.entries(settings)) {
      const field = form.elements.namedItem(key);
      if (field && value !== null) field.value = typeof value === 'object' ? JSON.stringify(value, null, 2) : value;
    }
  }

  document.querySelector('#logout-button').addEventListener('click', () => {
    localStorage.removeItem(tokenKey);
    localStorage.removeItem('snowy_admin_name');
    window.location.replace('/login.html');
  });
  document.querySelector('#refresh-orders').addEventListener('click', loadAll);
  document.querySelector('#refresh-tables').addEventListener('click', loadAll);
  document.querySelector('#orders-list').addEventListener('change', async (event) => {
    const select = event.target.closest('[data-status-id]');
    if (!select) return;
    select.disabled = true;
    try {
      await request(`/api/orders/${select.dataset.statusId}/status`, {
        method: 'PATCH', auth: true, body: JSON.stringify({ status: select.value })
      });
      notify('Order status updated.');
      await loadAll();
    } catch (error) {
      notify(error.message, 'error');
      select.disabled = false;
    }
  });
  document.querySelector('#tables-list').addEventListener('change', async (event) => {
    const select = event.target.closest('[data-table-status-id]');
    if (!select) return;
    select.disabled = true;
    try {
      await request(`/api/tables/${select.dataset.tableStatusId}/status`, {
        method: 'PATCH', auth: true, body: JSON.stringify({ status: select.value })
      });
      notify('Table status updated.');
      await loadAll();
    } catch (error) {
      notify(error.message, 'error');
      select.disabled = false;
    }
  });

  document.querySelector('#menu-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const message = document.querySelector('#menu-form-message');
    const submit = form.querySelector('[type="submit"]');
    const id = form.elements.id.value;
    const current = menu.find((item) => item.id === id);
    let replacedImageUrl = null;
    let newlyUploadedImageUrl = null;
    submit.disabled = true;
    message.textContent = '';
    try {
      const payload = {
        name: form.elements.name.value.trim(),
        category_id: form.elements.category_id.value,
        description: form.elements.description.value.trim(),
        price: Number(form.elements.price.value),
        ingredients: form.elements.ingredients.value.split(',').map((item) => item.trim()).filter(Boolean),
        customizations: form.elements.customizations.value.trim() ? JSON.parse(form.elements.customizations.value) : [],
        available: form.elements.available.checked,
        popular: form.elements.popular.checked,
        featured: form.elements.featured.checked
      };
      const file = form.elements.image.files[0];
      if (file) {
        const data = new FormData();
        data.append('image', file);
        const uploaded = await request('/api/uploads', { method: 'POST', auth: true, body: data });
        payload.image_url = uploaded.url;
        newlyUploadedImageUrl = uploaded.url;
        if (current?.image_url && current.image_url !== uploaded.url) replacedImageUrl = current.image_url;
      } else if (form.elements.remove_image.checked) {
        payload.image_url = null;
        replacedImageUrl = current?.image_url || null;
      } else {
        if (current?.image_url) payload.image_url = current.image_url;
      }
      await request(id ? `/api/menu/${id}` : '/api/menu', {
        method: id ? 'PATCH' : 'POST', auth: true, body: JSON.stringify(payload)
      });
      newlyUploadedImageUrl = null;
      const imageCleanupError = await deleteUploadedImage(replacedImageUrl);
      form.reset();
      form.elements.available.checked = true;
      form.elements.id.value = '';
      message.textContent = imageCleanupError
        ? `Menu item saved, but the previous image could not be deleted: ${imageCleanupError}`
        : 'Menu item saved.';
      await loadAll();
    } catch (error) {
      const uploadCleanupError = await deleteUploadedImage(newlyUploadedImageUrl);
      const saveError = error instanceof SyntaxError ? 'Customization options must be valid JSON.' : error.message;
      message.textContent = uploadCleanupError
        ? `${saveError} Uploaded image cleanup failed: ${uploadCleanupError}`
        : saveError;
    } finally {
      submit.disabled = false;
    }
  });
  document.querySelector('#cancel-edit').addEventListener('click', () => {
    window.setTimeout(() => { document.querySelector('#menu-form').elements.id.value = ''; }, 0);
  });
  document.querySelector('#admin-menu-list').addEventListener('click', async (event) => {
    const edit = event.target.closest('[data-edit]');
    const remove = event.target.closest('[data-delete-item]');
    if (edit) {
      const item = menu.find((entry) => entry.id === edit.dataset.edit);
      const form = document.querySelector('#menu-form');
      form.elements.id.value = item.id;
      form.elements.name.value = item.name;
      form.elements.category_id.value = item.category_id;
      form.elements.description.value = item.description;
      form.elements.price.value = item.price;
      form.elements.ingredients.value = (item.ingredients || []).join(', ');
      form.elements.customizations.value = JSON.stringify(item.customizations || [], null, 2);
      form.elements.available.checked = item.available;
      form.elements.popular.checked = item.popular;
      form.elements.featured.checked = item.featured;
      form.elements.remove_image.checked = false;
      document.querySelector('#menu-management').scrollIntoView({ behavior: 'smooth' });
    } else if (remove && window.confirm('Delete this menu item? Existing order records will remain intact.')) {
      try {
        const item = menu.find((entry) => entry.id === remove.dataset.deleteItem);
        await request(`/api/menu/${remove.dataset.deleteItem}`, { method: 'DELETE', auth: true });
        const imageCleanupError = await deleteUploadedImage(item?.image_url);
        notify(imageCleanupError
          ? `Menu item deleted. Its image could not be deleted: ${imageCleanupError}`
          : 'Menu item deleted.');
        await loadAll();
      } catch (error) { notify(error.message, 'error'); }
    }
  });
  document.querySelector('#category-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const id = form.elements.id.value;
    try {
      await request(id ? `/api/menu/categories/${id}` : '/api/menu/categories', {
        method: id ? 'PATCH' : 'POST', auth: true,
        body: JSON.stringify({ name: data.get('name'), slug: data.get('slug'), sort_order: Number(data.get('sort_order')) })
      });
      form.reset();
      form.elements.id.value = '';
      form.querySelector('[type="submit"]').innerHTML = 'Add category <span>+</span>';
      notify(id ? 'Category updated.' : 'Category added.');
      await loadAll();
    } catch (error) { notify(error.message, 'error'); }
  });
  document.querySelector('#category-list').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-delete-category]');
    const edit = event.target.closest('[data-edit-category]');
    if (edit) {
      const category = categories.find((item) => item.id === edit.dataset.editCategory);
      const form = document.querySelector('#category-form');
      form.elements.id.value = category.id;
      form.elements.name.value = category.name;
      form.elements.slug.value = category.slug;
      form.elements.sort_order.value = category.sort_order;
      form.querySelector('[type="submit"]').innerHTML = 'Save category <span>↗</span>';
      form.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (!button || !window.confirm('Delete this category? Categories with menu items cannot be deleted.')) return;
    try {
      await request(`/api/menu/categories/${button.dataset.deleteCategory}`, { method: 'DELETE', auth: true });
      notify('Category deleted.');
      await loadAll();
    } catch (error) { notify(error.message, 'error'); }
  });
  document.querySelector('#cancel-category-edit').addEventListener('click', () => {
    window.setTimeout(() => {
      const form = document.querySelector('#category-form');
      form.elements.id.value = '';
      form.querySelector('[type="submit"]').innerHTML = 'Add category <span>+</span>';
    }, 0);
  });
  document.querySelector('#settings-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const message = document.querySelector('#settings-message');
    const payload = {};
    try {
      for (const key of ['restaurant_name', 'tagline', 'address', 'phone', 'currency']) payload[key] = form.elements[key].value.trim();
      payload.email = form.elements.email.value.trim() || null;
      payload.logo_url = form.elements.logo_url.value.trim() || null;
      payload.opening_hours = JSON.parse(form.elements.opening_hours.value || '{}');
      payload.social_links = JSON.parse(form.elements.social_links.value || '{}');
      if (form.elements.logo.files[0]) {
        const image = new FormData();
        image.append('image', form.elements.logo.files[0]);
        const uploaded = await request('/api/uploads', { method: 'POST', auth: true, body: image });
        payload.logo_url = uploaded.url;
      }
      await request('/api/settings', { method: 'PATCH', auth: true, body: JSON.stringify(payload) });
      message.textContent = 'Restaurant settings saved.';
    } catch (error) {
      message.textContent = error instanceof SyntaxError ? 'Hours and social links must be valid JSON.' : error.message;
    }
  });

  loadAll();
});
