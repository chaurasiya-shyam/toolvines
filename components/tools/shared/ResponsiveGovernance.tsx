'use client';

import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { createPortal } from 'react-dom';

/**
 * Standard container that ensures consistent padding and maximum width constraints across devices.
 */
export function ResponsiveContainer({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`}>
      {children}
    </div>
  );
}

/**
 * A layout grid helper that automatically maps columns dynamically based on breakpoints.
 */
export function ResponsiveGrid({
  children,
  className = '',
  cols = 2,
}: {
  children: ReactNode;
  className?: string;
  cols?: number;
}) {
  const colsClass =
    cols === 2
      ? 'grid-cols-1 lg:grid-cols-2'
      : cols === 3
      ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
      : cols === 4
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-1';

  return (
    <div className={`grid gap-6 ${colsClass} ${className}`}>
      {children}
    </div>
  );
}

/**
 * Renders large tables as scrollable structures on desktop/tablet, and transforms them into compact card components on mobile.
 */
export function ResponsiveTable({
  headers,
  rows,
  className = '',
}: {
  headers: string[];
  rows: ReactNode[][];
  className?: string;
}) {
  return (
    <div className={`w-full overflow-hidden ${className}`}>
      {/* Mobile Card List (visible on screens < 768px) */}
      <div className="block md:hidden space-y-4">
        {rows.map((row, rowIdx) => (
          <div
            key={rowIdx}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
          >
            {headers.map((header, colIdx) => (
              <div key={colIdx} className="flex justify-between items-center text-xs gap-3">
                <span className="font-semibold text-slate-500">{header}</span>
                <span className="text-slate-800 font-medium text-right break-all">
                  {row[colIdx]}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Desktop/Tablet Table View (visible on screens >= 768px) */}
      <div className="hidden md:block tv-scroll-x">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm text-slate-700">
          <thead className="bg-slate-50">
            <tr>
              {headers.map((header, idx) => (
                <th
                  key={idx}
                  className="px-4 py-3 font-semibold text-slate-600 uppercase tracking-wider text-xs"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {rows.map((row, rowIdx) => (
              <tr key={rowIdx} className="hover:bg-slate-50/55 transition-colors">
                {row.map((cell, cellIdx) => (
                  <td key={cellIdx} className="px-4 py-3 text-slate-800 align-middle">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { useFocusTrap } from '@/lib/hooks/useFocusTrap';

/**
 * Standard dialog overlay on desktop/tablet, and transforms into a sliding bottom-sheet on mobile devices.
 */
export function ResponsiveModal({
  isOpen,
  onClose,
  title,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const containerRef = useFocusTrap(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;
    const originalBodyOverflow = document.body.style.overflow;
    const originalHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.overflow = originalHtmlOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-4 backdrop-blur-xs">
      {/* Backdrop overlay trigger */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close dialog modal"
        className="absolute inset-0 bg-transparent cursor-pointer h-full w-full border-none focus-visible:outline-none"
      />

      {/* Sheet panel body container */}
      <div
        ref={containerRef}
        className="relative w-full max-h-[85vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl transition-all sm:max-w-lg overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Drag handle pill for visual bottom-sheet feedback on mobile */}
        <div className="flex justify-center py-2 sm:hidden shrink-0">
          <div className="h-1 w-12 rounded-full bg-slate-300" />
        </div>

        {/* Title Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-4 pb-3 pt-1 sm:py-3.5">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="tv-icon-btn h-8 min-w-8 rounded-lg border-slate-200 hover:bg-slate-100"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal content body container */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">{children}</div>
      </div>
    </div>,
    document.body
  );
}

