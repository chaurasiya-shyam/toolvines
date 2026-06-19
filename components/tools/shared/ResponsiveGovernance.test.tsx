import { describe, test, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { screen } from '@testing-library/dom';
import { ResponsiveContainer, ResponsiveGrid, ResponsiveTable, ResponsiveModal } from './ResponsiveGovernance';

describe('ResponsiveGovernance Component Suite', () => {
  test('ResponsiveContainer renders children and applies classes', () => {
    render(
      <ResponsiveContainer className="custom-container">
        <div>Content</div>
      </ResponsiveContainer>
    );
    expect(screen.getByText('Content')).toBeDefined();
    const container = screen.getByText('Content').parentElement;
    expect(container?.className).toContain('mx-auto');
    expect(container?.className).toContain('max-w-7xl');
    expect(container?.className).toContain('custom-container');
  });

  test('ResponsiveGrid maps columns classes correctly', () => {
    const { container: container2 } = render(
      <ResponsiveGrid cols={2}>
        <div>Col A</div>
        <div>Col B</div>
      </ResponsiveGrid>
    );
    const grid2 = container2.firstChild as HTMLElement;
    expect(grid2.className).toContain('grid-cols-1');
    expect(grid2.className).toContain('lg:grid-cols-2');

    const { container: container3 } = render(
      <ResponsiveGrid cols={3}>
        <div>Col A</div>
      </ResponsiveGrid>
    );
    const grid3 = container3.firstChild as HTMLElement;
    expect(grid3.className).toContain('md:grid-cols-2');
    expect(grid3.className).toContain('lg:grid-cols-3');
  });

  test('ResponsiveTable renders headers and data cells', () => {
    const headers = ['Name', 'Age'];
    const rows = [
      ['Alice', '30'],
      ['Bob', '25'],
    ];

    render(<ResponsiveTable headers={headers} rows={rows} />);

    // Verify desktop headers exist
    expect(screen.getAllByText('Name')).toBeDefined();
    expect(screen.getAllByText('Age')).toBeDefined();

    // Verify cell contents
    expect(screen.getAllByText('Alice')).toBeDefined();
    expect(screen.getAllByText('Bob')).toBeDefined();
  });

  test('ResponsiveModal renders when isOpen is true', () => {
    const onClose = vi.fn();
    const { container } = render(
      <ResponsiveModal isOpen={true} onClose={onClose} title="Test Modal">
        <div>Modal Body</div>
      </ResponsiveModal>
    );

    expect(screen.getByText('Test Modal')).toBeDefined();
    expect(screen.getByText('Modal Body')).toBeDefined();
  });

  test('ResponsiveModal does not render when isOpen is false', () => {
    const onClose = vi.fn();
    render(
      <ResponsiveModal isOpen={false} onClose={onClose} title="Test Modal">
        <div>Modal Body</div>
      </ResponsiveModal>
    );

    expect(screen.queryByText('Test Modal')).toBeNull();
    expect(screen.queryByText('Modal Body')).toBeNull();
  });
});
