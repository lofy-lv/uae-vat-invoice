// Runs before the first paint so a saved dark theme never flashes light. It is a separate file
// because the Content-Security-Policy blocks inline scripts.
try {
  if (localStorage.getItem('vat-invoice-theme') === 'dark') {
    document.documentElement.classList.add('dark');
  }
} catch {
  // Storage can be blocked by the browser; the light theme is the default.
}
