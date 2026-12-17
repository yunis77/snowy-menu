(function () {
  const TOKEN_KEY = 'snowy_admin_token';
  const CART_KEY = 'snowy_cart';
  const translations = {
    en: {
      navHome: 'Home', navMenu: 'Our menu', navStory: 'Our story', navVisit: 'Find us', exploreMenu: 'Explore the menu', added: 'Added to your bag.',
      menuEyebrow: 'FRESH FROM OUR KITCHEN', menuTitle: 'A menu for <em>every mood.</em>', menuIntro: 'Made with good ingredients, a generous spirit, and plenty of love.',
      chooseTable: 'Choose your table', selectAvailableTable: 'Select an available table', tablesAvailable: 'tables available',
      noTablesAvailable: 'No tables are currently available. You can choose takeaway or delivery.', diningAtTable: 'Dining at table',
      heroEyebrow: 'A TABLE FOR EVERY MOMENT', heroTitle: 'A little magic,<br><em>served daily.</em>',
      heroDescription: 'Seasonal plates, familiar favorites, and the kind of welcome that makes you stay a little longer.',
      introTitle: 'Food tastes better<br>when it feels like <em>home.</em>',
      introDescription: 'We bring thoughtful ingredients and a little imagination together, creating honest food for sharing, celebrating, and everyday moments worth savoring.',
      everything: 'Everything', searchPlaceholder: 'Find your favorite…', sortBy: 'Sort by', sortPicks: 'Our picks',
      priceAsc: 'Price: low to high', priceDesc: 'Price: high to low', menuQr: 'Menu QR', scanQr: 'Scan to explore SNOWY.',
      shareQr: 'Share the menu with a quick scan.', openMenu: 'Open menu ↗', downloadQr: 'Download QR',
      cartEyebrow: 'THE GOOD PART', cartTitle: 'Your <em>bag.</em>', cartIntro: 'Just a moment away from something delicious.',
      emptyCart: 'Your bag is taking a little break.', emptyCartHint: 'Find something lovely on our menu.', orderNumber: 'Order number',
      contactPlaceholder: 'Phone or contact', trackOrder: 'Track order', yourPicks: 'Your picks', checkout: 'Let’s make it happen.',
      customerName: 'Your name', contactLabel: 'Phone or contact', serviceType: 'How would you like it?', dineIn: 'Dine in',
      takeaway: 'Takeaway', delivery: 'Delivery', deliveryAddress: 'Delivery address', notes: 'Anything we should know?',
      notesPlaceholder: 'Allergies, preferences, or a note for the kitchen', placeOrder: 'Place order', sendingOrder: 'Sending your order…',
      remove: 'Remove', total: 'Total', orderTotal: 'Order total', orderReceived: 'ORDER RECEIVED', thankYou: 'Thank you', orderNo: 'Your order number is',
      trackingHint: 'Use your order number and contact details below to check its progress.', checking: 'Checking your order…',
      backToMenu: 'Back to the menu ↗', ingredientsOptions: 'Ingredients & options', noDishes: 'No dishes found.',
      noDishesHint: 'Try another search or category.', dishUnavailable: 'This dish is currently unavailable.'
    },
    ar: {
      navHome: 'الرئيسية', navMenu: 'قائمتنا', navStory: 'قصتنا', navVisit: 'موقعنا', exploreMenu: 'استكشف القائمة', added: 'أُضيف إلى حقيبتك.',
      menuEyebrow: 'طازج من مطبخنا', menuTitle: 'قائمة تناسب <em>كل مزاج.</em>', menuIntro: 'مكونات طازجة، وكرم في التقديم، والكثير من الحب.',
      chooseTable: 'اختر طاولتك', selectAvailableTable: 'اختر طاولة متاحة', tablesAvailable: 'طاولات متاحة',
      noTablesAvailable: 'لا توجد طاولات متاحة الآن. يمكنك اختيار الاستلام أو التوصيل.', diningAtTable: 'تناول الطعام على الطاولة',
      heroEyebrow: 'مائدة لكل لحظة', heroTitle: 'قليل من السحر،<br><em>يُقدّم كل يوم.</em>',
      heroDescription: 'أطباق موسمية ونكهات مألوفة وترحيب يجعلك ترغب في البقاء قليلًا.',
      introTitle: 'الطعام ألذّ<br>حين يمنحك شعور <em>المنزل.</em>',
      introDescription: 'نجمع المكونات المختارة مع لمسة من الخيال لنقدم طعامًا صادقًا للمشاركة والاحتفال واللحظات اليومية الجميلة.',
      everything: 'الكل', searchPlaceholder: 'ابحث عن طبقك المفضل…', sortBy: 'ترتيب حسب', sortPicks: 'اختياراتنا',
      priceAsc: 'السعر: من الأقل إلى الأعلى', priceDesc: 'السعر: من الأعلى إلى الأقل', menuQr: 'رمز القائمة', scanQr: 'امسح الرمز لاستكشاف SNOWY.',
      shareQr: 'شارك القائمة بمسح سريع.', openMenu: 'افتح القائمة ↗', downloadQr: 'تنزيل الرمز',
      cartEyebrow: 'الجزء الألذ', cartTitle: '<em>حقيبتك.</em>', cartIntro: 'لحظات قليلة تفصلك عن وجبة لذيذة.',
      emptyCart: 'حقيبتك تأخذ استراحة قصيرة.', emptyCartHint: 'اختر شيئًا شهيًا من قائمتنا.', orderNumber: 'رقم الطلب',
      contactPlaceholder: 'الهاتف أو وسيلة التواصل', trackOrder: 'تتبع الطلب', yourPicks: 'اختياراتك', checkout: 'لنُكمل طلبك.',
      customerName: 'اسمك', contactLabel: 'الهاتف أو وسيلة التواصل', serviceType: 'كيف تفضل طلبك؟', dineIn: 'داخل المطعم',
      takeaway: 'للاستلام', delivery: 'توصيل', deliveryAddress: 'عنوان التوصيل', notes: 'هل هناك ما ينبغي أن نعرفه؟',
      notesPlaceholder: 'الحساسية أو تفضيلاتك أو ملاحظة للمطبخ', placeOrder: 'تأكيد الطلب', sendingOrder: 'جارٍ إرسال طلبك…',
      remove: 'إزالة', total: 'الإجمالي', orderTotal: 'إجمالي الطلب', orderReceived: 'تم استلام الطلب', thankYou: 'شكرًا لك', orderNo: 'رقم طلبك هو',
      trackingHint: 'استخدم رقم الطلب وبيانات التواصل أدناه لمتابعة حالته.', checking: 'جارٍ التحقق من طلبك…',
      backToMenu: 'العودة إلى القائمة ↗', ingredientsOptions: 'المكونات والخيارات', noDishes: 'لم نعثر على أطباق.',
      noDishesHint: 'جرّب بحثًا أو فئة أخرى.', dishUnavailable: 'هذا الطبق غير متوفر حاليًا.'
    },
    ku: {
      navHome: 'سەرەتا', navMenu: 'مێنیو', navStory: 'چیرۆکمان', navVisit: 'شوێنمان', exploreMenu: 'مێنیو ببینە', added: 'زیادکرا بۆ جانتاکەت.',
      menuEyebrow: 'تازە لە چێشتخانەکەمان', menuTitle: 'مێنیو بۆ <em>هەموو حاڵەتێک.</em>', menuIntro: 'پێکهاتەی باش، میوانداریی گەرم و زۆر خۆشەویستی.',
      chooseTable: 'مێزەکەت هەڵبژێرە', selectAvailableTable: 'مێزێکی بەردەست هەڵبژێرە', tablesAvailable: 'مێز بەردەستن',
      noTablesAvailable: 'ئێستا هیچ مێزێک بەردەست نییە. دەتوانیت وەرگرتن یان گەیاندن هەڵبژێریت.', diningAtTable: 'خواردن لەسەر مێز',
      heroEyebrow: 'مێزێک بۆ هەموو ساتێک', heroTitle: 'کەمێک جادوو،<br><em>هەموو ڕۆژێک.</em>',
      heroDescription: 'خواردنی وەرزی، تامی ئاشنا و پێشوازییەک کە وا دەکات زیاتر بمێنیتەوە.',
      introTitle: 'خواردن خۆشترە<br>کاتێک هەستی <em>ماڵ</em> دەدات.',
      introDescription: 'پێکهاتەی هەڵبژێردراو و خەیاڵێکی کەم تێکەڵ دەکەین بۆ خواردنی ڕاستەقینە بۆ هاوبەشی، جەژن و ساتە جوانەکانی ڕۆژانە.',
      everything: 'هەمووی', searchPlaceholder: 'خواردنی دڵخوازت بدۆزەوە…', sortBy: 'ڕیزکردن بەپێی', sortPicks: 'هەڵبژاردەکانمان',
      priceAsc: 'نرخ: لە کەمەوە بۆ زۆر', priceDesc: 'نرخ: لە زۆرەوە بۆ کەم', menuQr: 'QR ـی مێنیو', scanQr: 'بۆ بینینی SNOWY سکەن بکە.',
      shareQr: 'مێنیو بە سکەنێکی خێرا هاوبەش بکە.', openMenu: 'مێنیو بکەرەوە ↗', downloadQr: 'داگرتنی QR',
      cartEyebrow: 'بەشی خۆشەکە', cartTitle: '<em>جانتا.</em>', cartIntro: 'تەنها چرکەیەک ماوە بۆ خواردنێکی خۆش.',
      emptyCart: 'جانتاکەت کەمێک پشووی داوە.', emptyCartHint: 'خواردنێکی خۆش لە مێنیوکەمان هەڵبژێرە.', orderNumber: 'ژمارەی داواکاری',
      contactPlaceholder: 'تەلەفۆن یان زانیاری پەیوەندی', trackOrder: 'شوێنکەوتنی داواکاری', yourPicks: 'هەڵبژاردەکانت', checkout: 'با داواکارییەکەت تەواو بکەین.',
      customerName: 'ناوت', contactLabel: 'تەلەفۆن یان پەیوەندی', serviceType: 'چۆن دەتەوێت؟', dineIn: 'لێرە بخۆ',
      takeaway: 'بۆ بردن', delivery: 'گەیاندن', deliveryAddress: 'ناونیشانی گەیاندن', notes: 'شتێک هەیە پێمان بڵێیت؟',
      notesPlaceholder: 'هەستیاری، ئارەزوو، یان تێبینی بۆ چێشتخانە', placeOrder: 'ناردنی داواکاری', sendingOrder: 'داواکارییەکەت دەنێردرێت…',
      remove: 'لابردن', total: 'کۆی گشتی', orderTotal: 'کۆی داواکاری', orderReceived: 'داواکاری وەرگیرا', thankYou: 'سوپاس', orderNo: 'ژمارەی داواکارییەکەت',
      trackingHint: 'ژمارەی داواکاری و زانیاری پەیوەندی لە خوارەوە بەکاربهێنە بۆ بینینی دۆخەکەی.', checking: 'داواکارییەکەت دەپشکنرێت…',
      backToMenu: 'گەڕانەوە بۆ مێنیو ↗', ingredientsOptions: 'پێکهاتە و هەڵبژاردەکان', noDishes: 'هیچ خواردنێک نەدۆزرایەوە.',
      noDishesHint: 'وشەیەک یان پۆلێکی تر تاقی بکەرەوە.', dishUnavailable: 'ئەم خواردنە ئێستا بەردەست نییە.'
    }
  };

  async function request(url, options = {}) {
    const headers = new Headers(options.headers || {});
    if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
    if (options.auth) {
      const token = localStorage.getItem(TOKEN_KEY);
      if (token) headers.set('Authorization', 'Bearer ' + token);
    }
    const response = await fetch(url, { ...options, headers });
    if (response.status === 204) return null;
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || `Request failed (${response.status}).`);
      error.status = response.status;
      error.details = data.details;
      throw error;
    }
    return data;
  }

  function readCart() {
    try {
      const value = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(value) ? value.filter((item) =>
        item && typeof item.menuItemId === 'string' && Number.isInteger(item.quantity) && item.quantity > 0
      ) : [];
    } catch (error) {
      return [];
    }
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartCount();
    document.dispatchEvent(new CustomEvent('snowy:cart-updated'));
  }

  function updateCartCount() {
    const count = readCart().reduce((sum, item) => sum + item.quantity, 0);
    document.querySelectorAll('.cart-count').forEach((element) => { element.textContent = String(count); });
  }

  function notify(message, type = 'success') {
    const region = document.querySelector('.toast-region');
    if (!region) return;
    const toast = document.createElement('div');
    toast.className = `toast${type === 'error' ? ' error' : ''}`;
    toast.textContent = message;
    region.append(toast);
    window.setTimeout(() => {
      toast.classList.add('is-leaving');
      window.setTimeout(() => toast.remove(), 240);
    }, 3500);
  }

  function escapeHtml(value = '') {
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }

  function formatPrice(value, currency = 'IQD') {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(value) || 0);
  }

  function addToCart(item, customizations = {}) {
    const selection = Object.fromEntries(Object.entries(customizations).sort(([a], [b]) => a.localeCompare(b)));
    const key = `${item.id}:${JSON.stringify(selection)}`;
    const optionPrice = (option) => typeof option === 'string' ? 0 : Number(option.price_delta) || 0;
    const selectedExtras = (item.customizations || []).reduce((total, group) => {
      const selected = selection[group.name];
      const option = (group.options || []).find((entry) =>
        (typeof entry === 'string' ? entry : entry.name) === selected
      );
      return total + (option ? optionPrice(option) : 0);
    }, 0);
    const unitPrice = Number(item.price) + selectedExtras;
    const cart = readCart();
    const existing = cart.find((line) => line.key === key);
    if (existing) existing.quantity = Math.min(50, existing.quantity + 1);
    else cart.push({
      key, menuItemId: item.id, name: item.name, price: unitPrice,
      imageUrl: item.image_url || '', category: item.categories?.name || '',
      quantity: 1, customizations: selection
    });
    saveCart(cart);
    notify(translations[localStorage.getItem('snowy_language') || 'en'].added);
  }

  function translate(key) {
    const language = localStorage.getItem('snowy_language') || 'en';
    return translations[language]?.[key] || translations.en[key] || key;
  }

  function applyLanguage(language) {
    const selected = translations[language] ? language : 'en';
    localStorage.setItem('snowy_language', selected);
    document.documentElement.lang = selected;
    document.documentElement.dir = selected === 'ar' || selected === 'ku' ? 'rtl' : 'ltr';
    document.querySelectorAll('.language-select').forEach((select) => { select.value = selected; });
    document.querySelectorAll('[data-i18n]').forEach((element) => {
      const translation = translations[selected][element.dataset.i18n];
      if (translation) element.textContent = translation;
    });
    document.querySelectorAll('[data-i18n-html]').forEach((element) => {
      const translation = translations[selected][element.dataset.i18nHtml];
      if (translation) element.innerHTML = translation;
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((element) => {
      const translation = translations[selected][element.dataset.i18nPlaceholder];
      if (translation) element.placeholder = translation;
    });
  }

  function initializeSharedUi() {
    updateCartCount();
    document.querySelectorAll('.current-year').forEach((element) => { element.textContent = String(new Date().getFullYear()); });
    const theme = localStorage.getItem('snowy_theme');
    if (theme === 'dark') document.body.classList.add('dark-mode');
    document.querySelectorAll('.theme-toggle').forEach((button) => {
      button.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        localStorage.setItem('snowy_theme', document.body.classList.contains('dark-mode') ? 'dark' : 'light');
      });
    });
    document.querySelectorAll('.language-select').forEach((select) => {
      select.addEventListener('change', () => applyLanguage(select.value));
    });
    document.querySelectorAll('.nav-toggle').forEach((button) => {
      button.addEventListener('click', () => {
        const nav = document.querySelector('.main-nav');
        const open = nav.classList.toggle('open');
        button.setAttribute('aria-expanded', String(open));
      });
    });
    applyLanguage(localStorage.getItem('snowy_language') || 'en');
  }

  window.Snowy = {
    request, readCart, saveCart, updateCartCount, notify, escapeHtml,
    formatPrice, addToCart, translate, initializeSharedUi, tokenKey: TOKEN_KEY, cartKey: CART_KEY
  };
  document.addEventListener('DOMContentLoaded', initializeSharedUi);
})();
