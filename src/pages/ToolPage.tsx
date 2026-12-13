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
      <div className="terminal-panel rounded-lg p-8 text-center font-mono space-y-3">
        <div className="text-lg text-[var(--accent-amber)]">404 // TOOL_NOT_FOUND</div>
        <p className="text-xs text-[var(--text-secondary)]">
          No workbench registered at <code>/tools/{slug}</code>.
        </p>
        <Link to="/tools" className="terminal-btn-primary inline-block px-4 py-2 rounded text-xs">
          BROWSE_ALL_TOOLS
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
