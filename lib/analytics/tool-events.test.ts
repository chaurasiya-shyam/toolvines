/* @vitest-environment jsdom */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { analytics } from './analytics';
import { trackCalculate } from '../analytics';
import { getLocalAnalyticsMetrics, trackDownload, trackError, trackSuccess, trackToolEvent, trackUpload } from './tool-events';

describe('data-minimized tool events', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('never forwards document names, raw errors or unexpected event fields', () => {
    const track = vi.spyOn(analytics, 'track').mockImplementation(() => {});
    localStorage.setItem('tv_analytics_events', JSON.stringify([{ fileName: 'private.pdf' }]));
    trackUpload('pdf-merger', 'private.pdf', 1000);
    trackDownload('pdf-merger', 'private.pdf', 500, 60);
    trackError('pdf-merger', 'private.pdf contents: confidential');
    trackToolEvent('success', { toolId: 'pdf-merger', processingTimeMs: 40, fileName: 'private.pdf', errorMessage: 'confidential' } as Parameters<typeof trackToolEvent>[1]);
    expect(JSON.stringify(track.mock.calls)).not.toMatch(/private\.pdf|confidential|fileName|errorMessage/);
    expect(localStorage.getItem('tv_analytics_events')).toBeNull();
    expect(localStorage.getItem('tv_analytics_events_v2')).not.toMatch(/private\.pdf|confidential/);
    expect(getLocalAnalyticsMetrics().averageProcessingTimeMs).toBe(50);
  });

  it('does not forward calculator inputs through the legacy direct GA path', () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    try {
      trackCalculate('emi-calculator', { income: 150000, name: 'private' });
      expect(gtag).toHaveBeenCalledWith('event', 'calculate_submitted', { tool_id: 'emi-calculator' });
    } finally {
      delete window.gtag;
    }
  });

  it('preserves aggregate success and recommendation signals', () => {
    const track = vi.spyOn(analytics, 'track').mockImplementation(() => {});
    trackSuccess('pdf-merger', 40);
    trackToolEvent('tool_recommendation_clicked', {
      toolId: 'pdf-merger', recommendedToolId: 'pdf-splitter',
      recommendationRank: 2, recommendationSection: 'related-tools',
    });
    expect(track).toHaveBeenLastCalledWith('tool_recommendation_clicked', expect.objectContaining({
      tool_id: 'pdf-merger', recommended_tool_id: 'pdf-splitter', recommendation_rank: 2,
    }));
    expect(getLocalAnalyticsMetrics().conversionSuccessRate).toBe(100);
  });
});
