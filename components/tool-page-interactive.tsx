'use client';

import { Suspense, useState, useEffect } from 'react';
import type { Tool, ToolAssistantUiConfig } from '@/lib/catalog';
import { ToolInterface } from '@/components/tool-interface';
import { AIRequirementAssistant } from '@/components/tools/shared/AIRequirementAssistant';
import { PresetBar } from '@/components/tools/shared/PresetBar';
import { WorkflowQuerySync } from '@/components/tools/shared/WorkflowQuerySync';
import type { ToolAssistantSuggestion, ToolPreset, ToolResultSummary } from '@/lib/tool-types';
import { mergeWorkflowConfigs } from '@/lib/workflow-query';
import { useToolAnalytics } from '@/hooks/useToolAnalytics';
import { ToolPresetProvider } from '@/lib/tool-preset';
import { ErrorBoundary } from '@/components/tools/shared/ErrorBoundary';

type ToolPageInteractiveProps = {
  tool: Tool;
  preset?: string;
  initialWorkflowConfig?: ToolAssistantSuggestion | null;
  assistantConfig?: ToolAssistantUiConfig | null;
  toolPresets: ToolPreset[];
};

function handleToolResult(result: ToolResultSummary | null, analytics: ReturnType<typeof useToolAnalytics>) {
  if (!result) {
    return;
  }

  analytics.trackStarted();

  if (result.status === 'error') {
    analytics.trackFailed();
    return;
  }

  analytics.trackCompleted();
}

export function ToolPageInteractive({ tool, preset = '', initialWorkflowConfig, assistantConfig, toolPresets }: ToolPageInteractiveProps) {
  useEffect(() => {
    document.body.setAttribute('data-hydrated', 'true');
  }, []);

  const [workflowConfig, setWorkflowConfig] = useState<ToolAssistantSuggestion | null>(null);
  const [urlWorkflowConfig, setUrlWorkflowConfig] = useState<ToolAssistantSuggestion | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<ToolPreset | null>(null);
  const analytics = useToolAnalytics(tool);

  const activeWorkflowConfig =
    workflowConfig ?? mergeWorkflowConfigs(initialWorkflowConfig, urlWorkflowConfig);
  const allowedResizers = [
    'image-resizer',
    'social-media-resizer',
    'instagram-resizer',
    'facebook-resizer',
    'youtube-resizer',
    'linkedin-resizer',
    'twitter-resizer'
  ];
  const isAllowedResizer = allowedResizers.includes(tool.id);

  const showAssistant = isAllowedResizer && Boolean(assistantConfig);
  const showPresets = isAllowedResizer && toolPresets.length > 0;
  const showSidePanel = showAssistant || showPresets;

  return (
    <div className={`grid min-w-0 gap-5 min-h-[480px] ${showSidePanel ? 'lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.3fr)] lg:items-start' : 'grid-cols-1'}`}>
      <WorkflowQuerySync
        tool={tool}
        onUrlConfigChange={(nextUrlConfig) => {
          setUrlWorkflowConfig(nextUrlConfig);
          setWorkflowConfig(null);
        }}
      />
      <section className="min-w-0" aria-labelledby="tool-workspace-title">
        <h2 id="tool-workspace-title" className="sr-only">{tool.name} workspace</h2>
        <ErrorBoundary key={tool.id}>
          <Suspense fallback={<div className="min-h-[320px] rounded-2xl border border-slate-200/60 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-900/40 animate-pulse" />}>
            <ToolPresetProvider value={preset}>
              <ToolInterface
                tool={tool}
                workflowConfig={activeWorkflowConfig}
                onResultChange={(result) => handleToolResult(result, analytics)}
              />
            </ToolPresetProvider>
          </Suspense>
        </ErrorBoundary>
      </section>

      {showSidePanel ? (
        <aside className="min-w-0 space-y-5 lg:sticky lg:top-24" aria-label="Tool guidance and presets">
          {showAssistant && assistantConfig ? (
            <AIRequirementAssistant
              toolId={tool.id}
              toolFamily={tool.family}
              title={assistantConfig.title}
              badgeText={assistantConfig.badgeText}
              description={assistantConfig.description}
              placeholder={assistantConfig.placeholder}
              hints={assistantConfig.hints}
              ctaLabel={assistantConfig.ctaLabel}
              onApply={(suggestion) => {
                setWorkflowConfig(suggestion);
                setSelectedPreset(null);
                analytics.trackStarted();
              }}
            />
          ) : null}

          {showPresets ? (
            <PresetBar
              presets={toolPresets}
              activePresetId={selectedPreset?.id}
              onSelect={(preset) => {
                setSelectedPreset(preset);
                setWorkflowConfig(preset.suggestion);
                analytics.trackStarted();
              }}
            />
          ) : null}
        </aside>
      ) : null}
    </div>
  );
}
