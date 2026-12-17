document.addEventListener('DOMContentLoaded', async () => {
  const { request, escapeHtml, formatPrice } = window.Snowy;
  const featured = document.querySelector('#featured-items');
  try {
    const [items, settings, categories] = await Promise.all([
      request('/api/menu'), request('/api/settings'), request('/api/menu/categories')
    ]);
    const picks = items.filter((item) => item.featured || item.popular).slice(0, 3);
    featured.innerHTML = picks.length
      ? picks.map((item) => `
        <article class="dish-card">
          <div class="dish-image-wrap"><img class="dish-image" src="${escapeHtml(item.image_url || '')}" alt="${escapeHtml(item.name)}" loading="lazy">${item.popular ? '<span class="dish-badge">BEST LOVED</span>' : ''}</div>
          <div class="dish-info"><span class="dish-meta">${escapeHtml(item.categories?.name || '')}</span><div class="dish-title-row"><h3 class="dish-title">${escapeHtml(item.name)}</h3><span class="dish-price">${formatPrice(item.price, settings.currency || 'IQD')}</span></div><p class="dish-description">${escapeHtml(item.description)}</p><a class="small-action" href="/menu.html">Discover on the menu ↗</a></div>
        </article>`).join('')
      : '<div class="empty-state"><h3>Something lovely is in the works.</h3><p>Our kitchen favorites will be right here soon.</p></div>';
    document.querySelector('#popular-categories').innerHTML = categories.slice(0, 6).map((category, index) =>
      `<a class="category-card" href="/menu.html?category=${encodeURIComponent(category.slug)}"><span>0${index + 1}</span><strong>${escapeHtml(category.name)}</strong><small>Explore category ↗</small></a>`
    ).join('');

    if (settings.tagline) document.querySelector('.hero-description').textContent = settings.tagline;
    document.querySelector('#restaurant-name').textContent = settings.restaurant_name || 'SNOWY';
    document.querySelector('#restaurant-address').textContent = settings.address || 'Come visit us and make yourself at home.';
    if (settings.logo_url) {
      document.querySelectorAll('.brand-mark').forEach((mark) => {
        mark.innerHTML = `<img src="${escapeHtml(settings.logo_url)}" alt="">`;
      });
    }
    document.querySelector('#restaurant-phone').textContent = settings.phone || 'Contact details coming soon';
    if (settings.phone) document.querySelector('#restaurant-phone').href = `tel:${settings.phone.replace(/[^\d+]/g, '')}`;
    if (settings.address) document.querySelector('#map-link').href = `https://maps.google.com/?q=${encodeURIComponent(settings.address)}`;
    const socialLinks = Object.entries(settings.social_links || {}).filter(([, url]) => /^https?:\/\//i.test(url));
    document.querySelector('#social-links').innerHTML = socialLinks.map(([name, url]) =>
      `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(name)}</a>`
    ).join('');
    const hours = settings.opening_hours || {};
    document.querySelector('#opening-hours').innerHTML = Object.entries(hours).map(([day, time]) =>
      `<div class="hours-row"><span>${escapeHtml(day)}</span><span>${escapeHtml(time)}</span></div>`
    ).join('') || '<p class="dish-meta">Hours will be announced soon.</p>';
  } catch (error) {
    featured.innerHTML = '<div class="empty-state"><h3>Our menu is taking a moment.</h3><p>Please try again shortly.</p></div>';
    window.Snowy.notify(error.message, 'error');
  }
});
