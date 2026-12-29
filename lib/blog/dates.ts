/** "2026-08-10" as "August 10, 2026", the same in every time zone. */
export function displayDate(date: string): string {
  const day = new Date(date);
  return Number.isNaN(day.getTime()) ? date : day.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

/** Whether the text changed on a later day than it was published. */
export function wasUpdated(post: { publishedIso: string; updatedAt?: string }): boolean {
  return !!post.updatedAt && post.updatedAt.slice(0, 10) > post.publishedIso.slice(0, 10);
}
