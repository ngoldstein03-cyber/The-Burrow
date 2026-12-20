import { initTheBurrow } from './app.js';

function start() {
  try {
    initTheBurrow();
  } catch (error) {
    console.error('Failed to start The Burrow:', error);
    const summary = document.getElementById('catalogSummary');
    if (summary) {
      summary.textContent = 'Unable to initialize the games catalog. Check the browser console for details.';
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start, { once: true });
} else {
  start();
}
