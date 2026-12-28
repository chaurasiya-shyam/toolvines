import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ path: '/', scripts: false, reload: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: () => state.path }));
vi.mock('@/lib/optional-script-session', () => ({
  hasOptionalScriptsStarted: () => state.scripts,
  requestCleanDocument: state.reload,
}));
import { SensitiveWorkspaceGate } from './SensitiveWorkspaceGate';

describe('private workspace document isolation', () => {
  beforeEach(() => {
    state.path = '/'; state.scripts = false; state.reload.mockClear();
  });

  it.each(['/tools/pdf-merger', '/hi', '/hi/tools', '/local-work'])(
    'withholds sensitive DOM after public-page script activation: %s',
    (path) => {
      const app = render(<SensitiveWorkspaceGate><p>Public content</p></SensitiveWorkspaceGate>);
      state.scripts = true;
      state.path = path;
      app.rerender(<SensitiveWorkspaceGate><input aria-label="Private file" /></SensitiveWorkspaceGate>);
      expect(screen.queryByRole('textbox', { name: 'Private file' })).toBeNull();
      expect(screen.getByRole('status')).toBeInTheDocument();
      expect(state.reload).toHaveBeenCalled();
    },
  );

  it('renders a direct clean private workspace without initiating a reload', () => {
    state.path = '/local-work';
    render(<SensitiveWorkspaceGate><input aria-label="Private file" /></SensitiveWorkspaceGate>);
    expect(screen.getByRole('textbox', { name: 'Private file' })).toBeInTheDocument();
    expect(state.reload).not.toHaveBeenCalled();
  });
});
