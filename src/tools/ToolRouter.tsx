import { lazy, Suspense } from 'react';
import type { ToolDefinition } from '../types/tool';

const ImageBatchEngine = lazy(() =>
  import('./engines/ImageBatchEngine').then((m) => ({ default: m.ImageBatchEngine }))
);
const PhotoEditorEngine = lazy(() =>
  import('./engines/PhotoEditorEngine').then((m) => ({ default: m.PhotoEditorEngine }))
);
const ImageCutoutEngine = lazy(() =>
  import('./engines/ImageCutoutEngine').then((m) => ({ default: m.ImageCutoutEngine }))
);
const ImageSuiteEngine = lazy(() =>
  import('./engines/ImageSuiteEngine').then((m) => ({ default: m.ImageSuiteEngine }))
);
const ImageTextEditEngine = lazy(() =>
  import('./engines/ImageTextEditEngine').then((m) => ({ default: m.ImageTextEditEngine }))
);
const PdfMergeOrganizeEngine = lazy(() =>
  import('./engines/PdfMergeOrganizeEngine').then((m) => ({ default: m.PdfMergeOrganizeEngine }))
);
const PdfStudioEngine = lazy(() =>
  import('./engines/PdfStudioEngine').then((m) => ({ default: m.PdfStudioEngine }))
);
const JsonStudioEngine = lazy(() =>
  import('./engines/JsonStudioEngine').then((m) => ({ default: m.JsonStudioEngine }))
);
const CsvStudioEngine = lazy(() =>
  import('./engines/CsvStudioEngine').then((m) => ({ default: m.CsvStudioEngine }))
);
const DataStatsMockEngine = lazy(() =>
  import('./engines/DataStatsMockEngine').then((m) => ({ default: m.DataStatsMockEngine }))
);
const DeveloperCryptoEngine = lazy(() =>
  import('./engines/DeveloperCryptoEngine').then((m) => ({ default: m.DeveloperCryptoEngine }))
);
const RegexDiffEngine = lazy(() =>
  import('./engines/RegexDiffEngine').then((m) => ({ default: m.RegexDiffEngine }))
);
const DevNetCodeEngine = lazy(() =>
  import('./engines/DevNetCodeEngine').then((m) => ({ default: m.DevNetCodeEngine }))
);
const TextMarkdownEngine = lazy(() =>
  import('./engines/TextMarkdownEngine').then((m) => ({ default: m.TextMarkdownEngine }))
);
const DesignStudioEngine = lazy(() =>
  import('./engines/DesignStudioEngine').then((m) => ({ default: m.DesignStudioEngine }))
);
const FilesCadEngine = lazy(() =>
  import('./engines/FilesCadEngine').then((m) => ({ default: m.FilesCadEngine }))
);
const UtilitiesStudioEngine = lazy(() =>
  import('./engines/UtilitiesStudioEngine').then((m) => ({ default: m.UtilitiesStudioEngine }))
);
const BusinessSocialEngine = lazy(() =>
  import('./engines/BusinessSocialEngine').then((m) => ({ default: m.BusinessSocialEngine }))
);
const SecurityMediaEngine = lazy(() =>
  import('./engines/SecurityMediaEngine').then((m) => ({ default: m.SecurityMediaEngine }))
);

function renderEngine(tool: ToolDefinition) {
  switch (tool.engine) {
    case 'image-batch':
      return <ImageBatchEngine key={tool.slug} mode={tool.mode} />;
    case 'photo-editor':
      return <PhotoEditorEngine key={tool.slug} mode={tool.mode} />;
    case 'image-cutout':
      return <ImageCutoutEngine key={tool.slug} mode={tool.mode} />;
    case 'image-suite':
      return <ImageSuiteEngine key={tool.slug} mode={tool.mode} />;
    case 'image-text-edit':
      return <ImageTextEditEngine key={tool.slug} />;
    case 'pdf-organize':
      return <PdfMergeOrganizeEngine key={tool.slug} mode={tool.mode} />;
    case 'pdf-studio':
      return <PdfStudioEngine key={tool.slug} mode={tool.mode} />;
    case 'json-studio':
      return <JsonStudioEngine key={tool.slug} mode={tool.mode} />;
    case 'csv-studio':
      return <CsvStudioEngine key={tool.slug} mode={tool.mode} />;
    case 'data-stats-mock':
      return <DataStatsMockEngine key={tool.slug} mode={tool.mode} />;
    case 'dev-crypto':
      return <DeveloperCryptoEngine key={tool.slug} mode={tool.mode} />;
    case 'regex-diff':
      return <RegexDiffEngine key={tool.slug} mode={tool.mode} />;
    case 'dev-net-code':
      return <DevNetCodeEngine key={tool.slug} mode={tool.mode} />;
    case 'text-markdown':
      return <TextMarkdownEngine key={tool.slug} mode={tool.mode} />;
    case 'design-studio':
      return <DesignStudioEngine key={tool.slug} mode={tool.mode} />;
    case 'files-cad':
      return <FilesCadEngine key={tool.slug} mode={tool.mode} />;
    case 'utilities-studio':
      return <UtilitiesStudioEngine key={tool.slug} mode={tool.mode} />;
    case 'business-social':
      return <BusinessSocialEngine key={tool.slug} mode={tool.mode} />;
    case 'security-media':
      return <SecurityMediaEngine key={tool.slug} mode={tool.mode} />;
  }
}

export function ToolRouter({ tool }: { tool: ToolDefinition }) {
  return (
    <Suspense
      fallback={
        <div className="terminal-panel rounded-lg p-8 text-center font-mono text-xs text-[var(--accent-emerald)]">
          INITIALIZING_ENGINE: {tool.engine.toUpperCase()}...
        </div>
      }
    >
      {renderEngine(tool)}
    </Suspense>
  );
}
