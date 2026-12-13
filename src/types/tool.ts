export type CategoryId =
  | 'images'
  | 'pdf'
  | 'data'
  | 'developer'
  | 'text'
  | 'design'
  | 'files'
  | 'utilities'
  | 'business'
  | 'social'
  | 'security'
  | 'media';

export type EngineId =
  | 'image-batch'
  | 'photo-editor'
  | 'image-cutout'
  | 'image-suite'
  | 'image-text-edit'
  | 'pdf-organize'
  | 'pdf-studio'
  | 'json-studio'
  | 'csv-studio'
  | 'data-stats-mock'
  | 'dev-crypto'
  | 'regex-diff'
  | 'dev-net-code'
  | 'text-markdown'
  | 'design-studio'
  | 'files-cad'
  | 'utilities-studio'
  | 'business-social'
  | 'security-media';

export interface CategoryMeta {
  id: CategoryId;
  code: string;
  name: string;
  shortDesc: string;
  accentHex: string;
  subcategories: string[];
}

export interface ToolFaq {
  q: string;
  a: string;
}

export interface ToolDefinition {
  slug: string;
  title: string;
  category: CategoryId;
  subcategory: string;
  description: string;
  engine: EngineId;
  mode: string;
  badge: string;
  keywords: string[];
  accepts?: string[];
  featured?: boolean;
  steps?: string[];
  faqs?: ToolFaq[];
}

export interface HandoffFileRecord {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  detectedKind:
    | 'image'
    | 'pdf'
    | 'csv'
    | 'json'
    | 'yaml'
    | 'zip'
    | 'dxf'
    | 'svg'
    | 'audio'
    | 'video'
    | 'markdown'
    | 'text'
    | 'binary';
  detectedLabel: string;
  createdAt: number;
  buffer: ArrayBuffer;
  textPreview?: string;
}

export type ThemeMode = 'dark' | 'light' | 'system';
export type DensityMode = 'compact' | 'comfortable';

export interface ContactTicket {
  id: string;
  topic: string;
  subject: string;
  email: string;
  message: string;
  createdAt: number;
  status: string;
}
