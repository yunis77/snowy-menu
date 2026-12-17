document.addEventListener('DOMContentLoaded', () => {
  const { request, escapeHtml, formatPrice, addToCart, notify, translate } = window.Snowy;
  const list = document.querySelector('#menu-items');
  const categoryFilters = document.querySelector('#category-filters');
  const dialog = document.querySelector('#dish-dialog');
  let items = [];
  let currency = 'IQD';
  let activeCategory = new URLSearchParams(window.location.search).get('category') || '';
  let search = '';
  let sort = 'name';
  let debounce;

  function itemCard(item) {
    return `<article class="dish-card">
      <div class="dish-image-wrap">${item.image_url ? `<img class="dish-image" src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}" loading="lazy">` : ''}${item.popular ? '<span class="dish-badge">BEST LOVED</span>' : ''}</div>
      <div class="dish-info"><span class="dish-meta">${escapeHtml(item.categories?.name || '')}</span>
      <div class="dish-title-row"><h2 class="dish-title">${escapeHtml(item.name)}</h2><span class="dish-price">${formatPrice(item.price, currency)}</span></div>
      <p class="dish-description">${escapeHtml(item.description)}</p>
      <div class="dish-actions"><button class="small-action detail-button" data-i18n="ingredientsOptions" data-id="${escapeHtml(item.id)}">${escapeHtml(translate('ingredientsOptions'))}</button><button class="quick-add" aria-label="Add ${escapeHtml(item.name)} to bag" data-add="${escapeHtml(item.id)}">+</button></div></div></article>`;
  }

  async function loadItems() {
    list.innerHTML = '<div class="loading-skeleton"></div><div class="loading-skeleton"></div><div class="loading-skeleton"></div>';
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (activeCategory) params.set('category', activeCategory);
    if (sort !== 'name') params.set('sort', sort);
    try {
      items = await request(`/api/menu?${params}`);
      list.innerHTML = items.length ? items.map(itemCard).join('') :
        `<div class="empty-state"><h3 data-i18n="noDishes">${escapeHtml(translate('noDishes'))}</h3><p data-i18n="noDishesHint">${escapeHtml(translate('noDishesHint'))}</p></div>`;
    } catch (error) {
      list.innerHTML = `<div class="empty-state"><h3>We couldn’t load the menu.</h3><p>${escapeHtml(error.message)}</p><button class="button button-outline" id="retry-menu">Try again</button></div>`;
      document.querySelector('#retry-menu')?.addEventListener('click', loadItems);
    }
  }

  async function openDish(item) {
    const groups = Array.isArray(item.customizations) ? item.customizations : [];
    const optionName = (option) => typeof option === 'string' ? option : option.name;
    const optionDelta = (option) => typeof option === 'string' ? 0 : Number(option.price_delta) || 0;
    document.querySelector('#dish-dialog-content').innerHTML = `
      ${item.image_url ? `<img class="dialog-image" src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}">` : ''}
      <div class="dialog-body"><span class="dish-meta">${escapeHtml(item.categories?.name || '')}</span>
      <h2>${escapeHtml(item.name)} <span class="dish-price">${formatPrice(item.price, currency)}</span></h2>
      <p>${escapeHtml(item.description)}</p>${item.ingredients?.length ? `<p><strong>Ingredients:</strong> ${item.ingredients.map(escapeHtml).join(', ')}</p>` : ''}
      ${groups.length ? `<div class="dialog-options">${groups.map((group, index) => `<label>${escapeHtml(group.name)}<select data-option="${index}">${group.options.map((option) => `<option value="${escapeHtml(optionName(option))}">${escapeHtml(optionName(option))}${optionDelta(option) ? ` (+${formatPrice(optionDelta(option), currency)})` : ''}</option>`).join('')}</select></label>`).join('')}</div>` : ''}
      <div class="dialog-add-row"><strong id="dialog-total">${formatPrice(item.price, currency)}</strong><button class="button button-dark" id="dialog-add">Add to bag <span>+</span></button></div></div>`;
    dialog.showModal();
    const updateDialogTotal = () => {
      const extras = [...dialog.querySelectorAll('[data-option]')].reduce((total, select) => {
        const group = groups[Number(select.dataset.option)];
        const selected = group.options.find((option) => optionName(option) === select.value);
        return total + optionDelta(selected);
      }, 0);
      dialog.querySelector('#dialog-total').textContent = formatPrice(Number(item.price) + extras, currency);
    };
    dialog.querySelectorAll('[data-option]').forEach((select) => select.addEventListener('change', updateDialogTotal));
    document.querySelector('#dialog-add').addEventListener('click', () => {
      const customizations = {};
      dialog.querySelectorAll('[data-option]').forEach((select) => {
        customizations[groups[Number(select.dataset.option)].name] = select.value;
      });
      addToCart(item, customizations);
      dialog.close();
    });
  }

  categoryFilters.addEventListener('click', (event) => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    activeCategory = button.dataset.category;
    categoryFilters.querySelectorAll('.filter-chip').forEach((chip) => chip.classList.toggle('selected', chip === button));
    loadItems();
  });
  list.addEventListener('click', (event) => {
    const addButton = event.target.closest('[data-add]');
    if (addButton) {
      const item = items.find((entry) => entry.id === addButton.dataset.add);
      if (item?.customizations?.length) openDish(item);
      else if (item) addToCart(item);
      return;
    }
    const detailButton = event.target.closest('.detail-button');
    if (detailButton) {
      const item = items.find((entry) => entry.id === detailButton.dataset.id);
      if (item) openDish(item);
    }
  });
  document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  document.querySelector('#menu-search').addEventListener('input', (event) => {
    window.clearTimeout(debounce);
    debounce = window.setTimeout(() => { search = event.target.value.trim(); loadItems(); }, 250);
  });
  document.querySelector('#menu-sort').addEventListener('change', (event) => { sort = event.target.value; loadItems(); });
  document.querySelector('#qr-toggle').addEventListener('click', async () => {
    const panel = document.querySelector('#qr-panel');
    if (!panel.hidden) {
      panel.hidden = true;
      return;
    }
    try {
      const { image, menuUrl } = await request('/api/qr/menu');
      document.querySelector('#menu-qr').src = image;
      document.querySelector('#qr-menu-link').href = menuUrl;
      document.querySelector('#qr-download').href = image;
      panel.hidden = false;
    } catch (error) {
      notify(error.message, 'error');
    }
  });

  Promise.all([request('/api/menu/categories'), request('/api/settings')]).then(([categories, settings]) => {
    currency = settings.currency || 'IQD';
    if (activeCategory && !categories.some((category) => category.slug === activeCategory)) activeCategory = '';
    categoryFilters.innerHTML = `<button class="filter-chip selected" data-category="" data-i18n="everything">${escapeHtml(translate('everything'))}</button>${categories.map((category) =>
      `<button class="filter-chip${category.slug === activeCategory ? ' selected' : ''}" data-category="${escapeHtml(category.slug)}">${escapeHtml(category.name)}</button>`
    ).join('')}`;
    if (activeCategory) categoryFilters.querySelector('[data-category=""]').classList.remove('selected');
    loadItems();
  }).catch((error) => {
    notify(error.message, 'error');
    list.innerHTML = '<div class="empty-state"><h3>The menu is unavailable right now.</h3><p>Please try again in a moment.</p></div>';
  });
});
