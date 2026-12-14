import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ToolWorkbenchShell } from '../components/layout/ToolWorkbenchShell';
import { useApp } from '../context/AppContext';
import { TOOL_BY_SLUG } from '../data/catalog';
import { ToolRouter } from '../tools/ToolRouter';

export function ToolPage() {
  const { slug } = useParams<{ slug: string }>();
  const { recordToolUse } = useApp();
  const tool = slug ? TOOL_BY_SLUG[slug] : undefined;

  useEffect(() => {
    if (tool) {
      recordToolUse(tool.slug);
      document.title = `${tool.title} — anything2anything`;
    }
  }, [tool, recordToolUse]);

  if (!tool) {
    return (
      <div className="terminal-panel rounded-xl p-8 text-center space-y-3">
        <div className="text-lg font-semibold text-[var(--text-primary)]">Tool not found</div>
        <p className="text-sm text-[var(--text-secondary)]">
          There is no tool at <code className="font-mono text-xs">/tools/{slug}</code>.
        </p>
        <Link to="/tools" className="terminal-btn-primary inline-block px-4 py-2 rounded-lg text-xs">
          Browse all tools
        </Link>
      </div>
    );
  }

  return (
    <ToolWorkbenchShell tool={tool}>
      <ToolRouter tool={tool} />
    </ToolWorkbenchShell>
  );
}
