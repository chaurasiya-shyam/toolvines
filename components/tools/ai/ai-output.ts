/** Removes cue numbers, times and tags from .vtt and .srt captions, leaving who said what. */
export function cleanTranscript(raw: string): string {
  if (!raw.includes('-->')) return raw.trim();
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !/^WEBVTT\b/i.test(line) && !/^\d+$/.test(line) && !line.includes('-->'))
    .map((line) => line.replace(/<v\s+([^>]+)>/gi, '$1: ').replace(/<[^>]+>/g, '').trim())
    .join('\n');
}

/** The first fenced code block, or the whole text when there is none. */
export function firstCodeBlock(text: string): string {
  const match = text.match(/```[^\n]*\n([\s\S]*?)(?:\n```|$)/);
  return (match ? match[1] : text).trim();
}

/** Drops Markdown marks, so text can be pasted into an email or letter. */
export function plainText(markdown: string): string {
  return markdown
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/^[ \t]*[*-][ \t]+/gm, '- ')
    .replace(/^[ \t]*(?:-{3,}|\*{3,})[ \t]*$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Warns about commands and queries that delete or overwrite data. */
export function findDanger(toolId: string, output: string): string | null {
  const code = firstCodeBlock(output);
  if (toolId === 'sql-query-generator') {
    if (/\b(DROP\s+(TABLE|DATABASE|SCHEMA)|TRUNCATE)\b/i.test(code)) {
      return 'This query deletes a whole table or database. Back up your data and test it on a copy first.';
    }
    const unfiltered = code.split(';').some((statement) => /\b(DELETE\s+FROM|UPDATE\s+\S+\s+SET)\b/i.test(statement) && !/\bWHERE\b/i.test(statement));
    if (unfiltered) return 'This query changes every row, because it has no WHERE filter. Check that this is what you want.';
  }
  if (toolId === 'bash-command-generator') {
    if (/\brm\s+(-\w+\s+)*-\w*[rf]|\bmkfs\b|\bdd\s+if=|\bchmod\s+-R\s+777|-delete\b|Remove-Item\b|\bxargs\s+(-\S+\s+)*rm\b/i.test(code)) {
      return 'This command deletes or overwrites files. Check every path before you run it.';
    }
  }
  return null;
}

/** Splits a numbered list of meta descriptions into plain sentences. */
export function readMetaDescriptions(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim().match(/^\d+[.)]\s*(.+)$/)?.[1] ?? '')
    .map((line) =>
      line
        .replace(/\*\*|\p{Extended_Pictographic}|\uFE0F/gu, '')
        .replace(/^\s*\(\d+[^)]*\)\s*/, '')
        .trim()
        .replace(/^["'“]+|["'”]+$/g, '')
        .trim(),
    )
    .filter(Boolean);
}

/** A git command that makes the commit with this message, safe for any quotes in it. */
export function gitCommitCommand(message: string): string {
  return firstCodeBlock(message)
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce((command, part) => `${command} -m '${part.replace(/'/g, `'\\''`)}'`, 'git commit');
}
