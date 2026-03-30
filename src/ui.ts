// Portfolio Assets Plugin - UI logic
// Runs in the browser iframe (has DOM access)

document.addEventListener('DOMContentLoaded', () => {
  const exportBtn = document.getElementById('export-btn') as HTMLButtonElement;
  const cancelBtn = document.getElementById('cancel-btn') as HTMLButtonElement;
  const statusEl = document.getElementById('status') as HTMLElement;

  exportBtn.addEventListener('click', () => {
    statusEl.textContent = 'Exporting...';
    parent.postMessage({ pluginMessage: { type: 'export-assets' } }, '*');
  });

  cancelBtn.addEventListener('click', () => {
    parent.postMessage({ pluginMessage: { type: 'cancel' } }, '*');
  });

  // Request page info on load
  parent.postMessage({ pluginMessage: { type: 'get-page-info' } }, '*');
});

window.onmessage = (event: MessageEvent) => {
  const msg = event.data.pluginMessage;
  if (!msg) return;

  const statusEl = document.getElementById('status') as HTMLElement;
  const pageInfoEl = document.getElementById('page-info') as HTMLElement;

  if (msg.type === 'page-info') {
    pageInfoEl.textContent = `Page: ${msg.name} (${msg.nodeCount} top-level nodes)`;
  }

  if (msg.type === 'export-complete') {
    statusEl.textContent = `Exported ${msg.assets.length} asset(s) successfully.`;
  }

  if (msg.type === 'error') {
    statusEl.textContent = `Error: ${msg.message}`;
  }
};
