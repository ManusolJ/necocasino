try {
  if (localStorage.getItem('necocasino-theme') === 'light') {
    document.documentElement.dataset.theme = 'light';
  }
} catch {}
