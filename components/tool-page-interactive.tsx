'use client';

import { useState, useEffect } from 'react';
import type { Tool, ToolAssistantUiConfig } from '@/lib/catalog';
import { ToolInterface } from '@/components/tool-interface';
import { AIRequirementAssistant } from '@/components/tools/shared/AIRequirementAssistant';
import { PresetBar } from '@/components/tools/shared/PresetBar';
import type { ToolAssistantSuggestion, ToolPreset, ToolResultSummary } from '@/lib/tool-types';
import { useToolAnalytics } from '@/hooks/useToolAnalytics';
import { ErrorBoundary } from '@/components/tools/shared/ErrorBoundary';

type ToolPageInteractiveProps = {
  tool: Tool;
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

export function ToolPageInteractive({ tool, initialWorkflowConfig, assistantConfig, toolPresets }: ToolPageInteractiveProps) {
  useEffect(() => {
    document.body.setAttribute('data-hydrated', 'true');
  }, []);

  const [workflowConfig, setWorkflowConfig] = useState<ToolAssistantSuggestion | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<ToolPreset | null>(null);
  const analytics = useToolAnalytics(tool);

  const activeWorkflowConfig = workflowConfig ?? initialWorkflowConfig ?? null;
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
    <div className={`mt-8 grid min-w-0 gap-5 min-h-[480px] ${showSidePanel ? 'lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.3fr)] lg:items-start' : 'grid-cols-1'}`}>
      <section className="min-w-0">
        <ErrorBoundary key={tool.id}>
          <ToolInterface
            tool={tool}
            workflowConfig={activeWorkflowConfig}
            onResultChange={(result) => handleToolResult(result, analytics)}
          />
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
