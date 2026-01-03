export interface XmlAttribute {
  name: string;
  value: string;
}

export interface XmlNode {
  id: string; // Unique ID for React rendering
  tagName: string;
  attributes: XmlAttribute[];
  children: XmlNode[];
  content: string | null; // Text content if any
  depth: number;
  isOpen?: boolean; // For UI state (collapsed/expanded)
  isMatch?: boolean; // For search highlighting
}

export interface AppState {
  fileName: string | null;
  rootNode: XmlNode | null;
  searchQuery: string;
  selectedNodeId: string | null;
  isProcessing: boolean;
  aiResponse: string | null;
}

export enum ViewMode {
  TREE = 'TREE',
  RAW = 'RAW'
}
