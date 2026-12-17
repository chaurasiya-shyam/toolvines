'use client';

import { Suspense, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import type { Tool } from '@/lib/catalog';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';
import { getWorkflowConfigFromSearchString } from '@/lib/workflow-query';

interface WorkflowQuerySyncProps {
  tool: Tool;
  onUrlConfigChange: (config: ToolAssistantSuggestion | null) => void;
}

function WorkflowQuerySyncInner({ tool, onUrlConfigChange }: WorkflowQuerySyncProps) {
  const searchParams = useSearchParams();
  const searchKey = searchParams?.toString() ?? '';
  const lastAppliedRef = useRef<{ toolId: string; searchKey: string }>({
    toolId: tool.id,
    searchKey: '',
  });

  useEffect(() => {
    if (
      lastAppliedRef.current.toolId === tool.id &&
      lastAppliedRef.current.searchKey === searchKey
    ) {
      return;
    }

    lastAppliedRef.current = { toolId: tool.id, searchKey };
    onUrlConfigChange(getWorkflowConfigFromSearchString(tool, searchKey));
  }, [tool, searchKey, onUrlConfigChange]);

  return null;
}

export function WorkflowQuerySync(props: WorkflowQuerySyncProps) {
  return (
    <Suspense fallback={null}>
      <WorkflowQuerySyncInner {...props} />
    </Suspense>
  );
}
