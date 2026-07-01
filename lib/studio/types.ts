export type ElementType = 'text' | 'image' | 'shape' | 'svg' | 'emoji';

export interface FormField {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'date' | 'image' | 'checkbox';
  bindKey: string; // E.g. 'personal.name' or 'religious.header'
  options?: string[];
  placeholder?: string;
  defaultValue?: string;
}

export interface FormSection {
  id: string;
  title: string;
  fields: FormField[];
}

export interface ElementStyles {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  opacity?: number;
  fill?: string; // Text color, shape fill, emoji fill, or SVG recolor
  stroke?: string;
  strokeWidth?: number;
  text?: string;
  
  // Text specific
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: string;
  fontStyle?: string;
  lineHeight?: number;
  letterSpacing?: number;
  align?: 'left' | 'center' | 'right' | 'justify';
  textDecoration?: string;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  shadowOpacity?: number;
  isCurved?: boolean;
  curveRadius?: number;
  isVertical?: boolean;
  
  // Image specific
  filters?: string[];
  blurRadius?: number;
  brightness?: number;
  contrast?: number;
  saturation?: number;
  hue?: number;
  grayscale?: boolean;
  invert?: boolean;
  sepia?: boolean;
  flipX?: boolean;
  flipY?: boolean;
  cropX?: number;
  cropY?: number;
  cropWidth?: number;
  cropHeight?: number;
  
  // Shape specific
  shapeType?: 'rect' | 'circle' | 'ellipse' | 'star' | 'polygon' | 'triangle' | 'arrow' | 'line' | 'curve';
  numPoints?: number; // For star or polygon
  innerRadius?: number; // For star
}

export interface CanvasElement {
  id: string;
  type: ElementType;
  name: string;
  locked?: boolean;
  visible?: boolean;
  bindKey?: string; // Binds to form data, e.g. 'personal.name'
  styles: ElementStyles;
  src?: string; // Image src or SVG path string
  text?: string; // Static text or default text
  emoji?: string; // Emoji character
  hideIfEmptyKey?: string;
  isDragged?: boolean;
  baseFontSize?: number;
}

export interface StudioTemplate {
  id: string;
  name: string;
  category: 'Traditional' | 'Modern' | 'Family-Oriented' | 'Mobile Friendly' | 'ATS Friendly' | 'Developer' | 'Business' | 'Creative' | 'Executive';
  width: number;
  height: number;
  elements: CanvasElement[];
  thumbnail?: string;
}

export interface StudioAiConfig {
  promptTemplate: string;
  fieldsToGenerate: { fieldId: string; prompt: string }[];
}

export interface ToolStudioConfig {
  toolId: string;
  formSchema: FormSection[];
  templates: StudioTemplate[];
  aiConfig?: StudioAiConfig;
  defaultData: Record<string, any>;
}
