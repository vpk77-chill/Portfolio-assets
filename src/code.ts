// Portfolio Assets Plugin - Main plugin code
// Runs in Figma's plugin sandbox (no DOM access)

figma.showUI(__html__, { width: 400, height: 500, title: 'Portfolio Assets' });

figma.ui.onmessage = async (msg: { type: string; [key: string]: unknown }) => {
  if (msg.type === 'export-assets') {
    const selection = figma.currentPage.selection;

    if (selection.length === 0) {
      figma.ui.postMessage({ type: 'error', message: 'Please select at least one frame or component.' });
      return;
    }

    const exportedAssets: Array<{ name: string; bytes: Uint8Array }> = [];

    for (const node of selection) {
      if ('exportAsync' in node) {
        const bytes = await node.exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 2 } });
        exportedAssets.push({ name: node.name, bytes });
      }
    }

    figma.ui.postMessage({ type: 'export-complete', assets: exportedAssets });
  }

  if (msg.type === 'get-page-info') {
    const page = figma.currentPage;
    figma.ui.postMessage({
      type: 'page-info',
      name: page.name,
      nodeCount: page.children.length,
    });
  }

  if (msg.type === 'cancel') {
    figma.closePlugin();
  }
};
