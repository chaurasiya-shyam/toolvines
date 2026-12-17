'use client';

import React, { Suspense, useState } from 'react';
import type { Tool } from '@/lib/catalog';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';
import { mergeWorkflowConfigs } from '@/lib/workflow-query';
import { ToolInterface } from '@/components/tool-interface';
import { ErrorBoundary } from '@/components/tools/shared/ErrorBoundary';
import { WorkflowQuerySync } from '@/components/tools/shared/WorkflowQuerySync';

interface EmbedToolInteractiveProps {
  tool: Tool;
  initialWorkflowConfig?: ToolAssistantSuggestion | null;
}

export function EmbedToolInteractive({ tool, initialWorkflowConfig }: EmbedToolInteractiveProps) {
  const [urlWorkflowConfig, setUrlWorkflowConfig] = useState<ToolAssistantSuggestion | null>(null);
  const activeWorkflowConfig = mergeWorkflowConfigs(initialWorkflowConfig, urlWorkflowConfig);

  return (
    <>
      <WorkflowQuerySync tool={tool} onUrlConfigChange={setUrlWorkflowConfig} />
      <ErrorBoundary key={tool.id}>
        <Suspense fallback={<div className="min-h-[280px]" />}>
          <ToolInterface tool={tool} workflowConfig={activeWorkflowConfig} />
        </Suspense>
      </ErrorBoundary>
    </>
  );
}
