document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('#login-form');
  if (localStorage.getItem(window.Snowy.tokenKey)) window.location.replace('/admin.html');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button');
    const error = document.querySelector('#login-error');
    button.disabled = true;
    error.textContent = '';
    try {
      const result = await window.Snowy.request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      });
      localStorage.setItem(window.Snowy.tokenKey, result.token);
      localStorage.setItem('snowy_admin_name', result.admin.name);
      window.location.replace('/admin.html');
    } catch (failure) {
      error.textContent = failure.message;
      button.disabled = false;
    }
  });
});
