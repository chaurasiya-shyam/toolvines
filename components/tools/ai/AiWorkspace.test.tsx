import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import AiWorkspace from '@/components/tools/ai/AiWorkspace';
import { AI_TOOLS } from '@/components/tools/ai/ai-tools';
import { getToolById } from '@/lib/catalog/helpers';
import { defineToolTests } from '@/test-utils/tool-test-factory';

const sse = (events: [string, unknown][]) =>
  new Response(events.map(([name, data]) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`).join(''), {
    headers: { 'content-type': 'text/event-stream' },
  });

const show = (toolId: string) => render(<AiWorkspace tool={getToolById(toolId)!} />);
let streams: Response[];
let sent: Record<string, unknown>[];

// The standard tests only draw the page, so the credit count never arrives.
beforeEach(() => void vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {}))));
afterEach(() => vi.unstubAllGlobals());

function useFakeServer() {
  streams = [];
  sent = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (url === '/api/ai/status') return Response.json({ quota: { remaining: 18, limit: 20 } });
    sent.push(JSON.parse(String(init?.body)));
    return streams.shift()!;
  }));
}

for (const toolId of Object.keys(AI_TOOLS)) defineToolTests({ Component: AiWorkspace, toolId });

describe('AI workspace', () => {
  beforeEach(useFakeServer);

  test.each(Object.keys(AI_TOOLS))('%s labels every field and fills in its example', (toolId) => {
    const { container } = show(toolId);
    for (const field of AI_TOOLS[toolId].fields) expect(screen.getByLabelText(new RegExp(`^${field.label.replace(/[?]/g, '\\?')}`))).toBeTruthy();
    fireEvent.click(screen.getByText('Try an example'));
    expect(container.querySelector('textarea')?.value).not.toBe('');
  });

  test('asks for missing text and sends nothing', () => {
    show('ai-text-summarizer');
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
    expect(screen.getByRole('alert').textContent).toContain('Text to summarize');
    expect(sent).toEqual([]);
  });

  test('shows the answer, then keeps both versions after a change', async () => {
    streams = [
      sse([['delta', { text: 'First ' }], ['done', { text: 'First answer', quotaRemaining: 17, quotaLimit: 20 }]]),
      sse([['done', { text: 'Shorter answer', quotaRemaining: 16, quotaLimit: 20 }]]),
    ];
    show('ai-text-summarizer');
    fireEvent.click(screen.getByText('Try an example'));
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
    await screen.findByText('First answer');
    expect(screen.getByText(/17 of 20 free credits/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Make it shorter' }));
    await screen.findByText('Shorter answer');
    expect(sent[1].messages).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: 'Earlier version' }));
    expect(screen.getByText('First answer')).toBeTruthy();
  });

  test('does not overwrite response credits with a delayed initial status', async () => {
    let finishStatus!: (response: Response) => void;
    const status = new Promise<Response>((resolve) => { finishStatus = resolve; });
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url === '/api/ai/status') return status;
      return sse([['done', { text: 'Latest answer', quotaRemaining: 17, quotaLimit: 20 }]]);
    }));
    show('ai-text-summarizer');
    fireEvent.click(screen.getByText('Try an example'));
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
    await screen.findByText('Latest answer');
    expect(await screen.findByText(/17 of 20 free credits/)).toBeTruthy();
    await act(async () => {
      finishStatus(Response.json({ quota: { remaining: 18, limit: 20 } }));
      await status;
    });
    expect(screen.getByText(/17 of 20 free credits/)).toBeTruthy();
    expect(screen.queryByText(/18 of 20 free credits/)).toBeNull();
  });

  test('shows the real reason when the AI fails, and can try again', async () => {
    streams = [Response.json({ message: 'You have used your 20 free AI credits for today.' }, { status: 429 }), sse([['done', { text: 'It works' }]])];
    show('sql-query-generator');
    fireEvent.click(screen.getByText('Try an example'));
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('20 free AI credits'));
    expect(screen.queryByRole('button', { name: /Copy/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await screen.findByText('It works');
  });
});
