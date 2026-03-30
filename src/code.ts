// Portfolio Assets Plugin - Main plugin code
// Runs in Figma's plugin sandbox (no DOM access)

import type { UiToPluginMessage, DesignSpec, NodeSpec, RGB } from './types';

figma.showUI(__html__, { width: 420, height: 560, title: 'Portfolio Assets — AI Design Generator' });

figma.ui.onmessage = async (msg: UiToPluginMessage) => {
  if (msg.type === 'cancel') {
    figma.closePlugin();
    return;
  }

  if (msg.type === 'render-design') {
    try {
      await renderDesign(msg.spec);
      figma.ui.postMessage({ type: 'render-complete', frameName: msg.spec.frame.name });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      figma.ui.postMessage({ type: 'render-error', message });
    }
  }
};

async function renderDesign(spec: DesignSpec): Promise<void> {
  const { frame: frameSpec } = spec;

  // Create the root frame
  const frame = figma.createFrame();
  frame.name = frameSpec.name;
  frame.resize(frameSpec.width, frameSpec.height);
  frame.fills = [{ type: 'SOLID', color: frameSpec.backgroundColor }];

  // Pre-load all fonts needed by text nodes
  const fontStyles = new Set<string>();
  for (const node of frameSpec.children) {
    if (node.type === 'TEXT') {
      fontStyles.add(node.fontStyle);
    }
  }
  await Promise.all(
    [...fontStyles].map((style) =>
      figma.loadFontAsync({ family: 'Inter', style })
    )
  );

  // Render children
  for (const nodeSpec of frameSpec.children) {
    const child = createNode(nodeSpec);
    if (child) frame.appendChild(child);
  }

  // Place the frame in the center of the viewport
  figma.currentPage.appendChild(frame);
  figma.viewport.scrollAndZoomIntoView([frame]);
  figma.currentPage.selection = [frame];
}

function createNode(spec: NodeSpec): RectangleNode | TextNode | null {
  if (spec.type === 'RECTANGLE') {
    const rect = figma.createRectangle();
    rect.name = spec.name;
    rect.x = spec.x;
    rect.y = spec.y;
    rect.resize(spec.width, spec.height);
    rect.fills = [{ type: 'SOLID', color: spec.fill }];
    if (spec.cornerRadius !== undefined) rect.cornerRadius = spec.cornerRadius;
    if (spec.opacity !== undefined) rect.opacity = spec.opacity;
    return rect;
  }

  if (spec.type === 'TEXT') {
    const text = figma.createText();
    text.name = spec.name;
    text.x = spec.x;
    text.y = spec.y;
    text.resize(spec.width, 1); // height auto-grows
    text.textAutoResize = 'HEIGHT';
    text.fontName = { family: 'Inter', style: spec.fontStyle };
    text.fontSize = spec.fontSize;
    text.fills = [{ type: 'SOLID', color: spec.color }];
    text.characters = spec.characters;
    return text;
  }

  return null;
}
