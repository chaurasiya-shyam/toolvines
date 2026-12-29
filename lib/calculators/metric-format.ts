import { numberLocale } from '@/lib/currency-detection';

export type MetricFormatKind = 'currency' | 'percent' | 'integer' | 'decimal' | 'text';

export interface FormattedMetricRow {
  key: string;
  label: string;
  value: number | string;
  format: MetricFormatKind;
  unit?: string;
  decimals?: number;
  highlight?: 'neutral' | 'positive' | 'warning' | 'danger';
}

export function formatMetricValue(row: FormattedMetricRow, currencySymbol: string): string {
  const { value, format, unit, decimals = 2 } = row;
  if (typeof value === 'string') {
    return unit ? `${value} ${unit}` : value;
  }
  if (!Number.isFinite(value)) {
    return '—';
  }
  const locale = numberLocale(currencySymbol);
  switch (format) {
    case 'currency': {
      const absStr = Math.abs(value).toLocaleString(locale, {
        minimumFractionDigits: Math.abs(value % 1) > 0.001 ? 2 : 0,
        maximumFractionDigits: decimals,
      });
      return `${value < 0 ? '-' : ''}${currencySymbol}${absStr}${unit ? ` ${unit}` : ''}`;
    }
    case 'percent':
      return `${value.toLocaleString(locale, {
        maximumFractionDigits: decimals,
      })}%${unit ? ` ${unit}` : ''}`;
    case 'integer':
      return `${Math.round(value).toLocaleString(locale)}${unit ? ` ${unit}` : ''}`;
    case 'decimal':
      return `${value.toLocaleString(locale, {
        maximumFractionDigits: decimals,
      })}${unit ? ` ${unit}` : ''}`;
    case 'text':
    default:
      return `${String(value)}${unit ? ` ${unit}` : ''}`;
  }
}

export function buildMetricsSummaryText(
  title: string,
  rows: FormattedMetricRow[],
  currencySymbol: string,
): string {
  const lines = rows.map((row) => `- ${row.label}: ${formatMetricValue(row, currencySymbol)}`);
  return `${title}\n${lines.join('\n')}`;
}

export function buildMetricsCsvBlob(rows: FormattedMetricRow[], currencySymbol: string): Blob {
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const csvRows = [
    ['Metric', 'Value', 'Raw Number / Text', 'Unit / Type'].map(escape).join(','),
    ...rows.map((r) =>
      [r.label, formatMetricValue(r, currencySymbol), String(r.value), r.unit || r.format].map(escape).join(','),
    ),
  ];
  return new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8' });
}
