/** A day as YYYY-MM-DD on the visitor's own calendar. toISOString() would give yesterday early in the morning in India. */
export function dayString(date: Date = new Date()): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}
