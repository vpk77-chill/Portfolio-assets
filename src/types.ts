// Shared types between ui.ts and code.ts

export interface RGB {
  r: number; // 0–1
  g: number;
  b: number;
}

export interface RectangleSpec {
  type: 'RECTANGLE';
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fill: RGB;
  cornerRadius?: number;
  opacity?: number;
}

export interface TextSpec {
  type: 'TEXT';
  name: string;
  x: number;
  y: number;
  width: number;
  characters: string;
  fontSize: number;
  fontStyle: 'Regular' | 'Medium' | 'SemiBold' | 'Bold';
  color: RGB;
}

export type NodeSpec = RectangleSpec | TextSpec;

export interface DesignSpec {
  frame: {
    name: string;
    width: number;
    height: number;
    backgroundColor: RGB;
    children: NodeSpec[];
  };
}

// Messages from UI → plugin code
export type UiToPluginMessage =
  | { type: 'render-design'; spec: DesignSpec }
  | { type: 'cancel' };

// Messages from plugin code → UI
export type PluginToUiMessage =
  | { type: 'render-complete'; frameName: string }
  | { type: 'render-error'; message: string };
