import JSZip from 'jszip';

// Minimal 1x1 transparent PNG buffer for file upload mocks
export const MOCK_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d4948445200000001000000010804000000b51c0c020000000b4944415478da6364600000000600023081d02f0000000049454e44ae426082',
  'hex'
);

/**
 * Creates a minimal valid PDF document with a specific page count.
 */
export function createMockPdf(pageCount = 1, textContent = 'Sample Text'): Buffer {
  let pdf = `%PDF-1.4\n`;
  pdf += `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`;

  let kids = '';
  let pageObjs = '';
  for (let i = 0; i < pageCount; i++) {
    const pageId = 3 + i * 2;
    const contentId = pageId + 1;
    kids += `${pageId} 0 R `;
    pageObjs += `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${contentId} 0 R >>\nendobj\n`;
    
    // Add text contents to the stream so it is searchable
    const stream = `BT /F1 12 Tf 50 700 Td (${textContent} Page ${i + 1}) Tj ET`;
    pageObjs += `${contentId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`;
  }

  pdf += `2 0 obj\n<< /Type /Pages /Kids [ ${kids} ] /Count ${pageCount} >>\nendobj\n`;
  pdf += pageObjs;
  pdf += `xref\n0 ${3 + pageCount * 2}\n0000000000 65535 f \n`;
  pdf += `trailer\n<< /Size ${3 + pageCount * 2} /Root 1 0 R /Info 99 0 R >>\n`;
  pdf += `99 0 obj\n<< /Title (Test Document) /Creator (ToolVines E2E Mock) /Producer (ToolVines) >>\nendobj\n`;
  pdf += `startxref\n10\n%%EOF`;
  return Buffer.from(pdf, 'binary');
}

/**
 * Parses a downloaded PDF buffer to count structural Page instances.
 */
export function getPdfPageCount(buffer: Buffer): number {
  const content = buffer.toString('binary');
  const pageRegex = /\/Type\s*\/Page\b/g;
  const matches = content.match(pageRegex);
  return matches ? matches.length : 0;
}

/**
 * Extracts raw textual strings contained inside text-stream Tj declarations.
 */
export function extractPdfText(buffer: Buffer): string[] {
  const content = buffer.toString('utf-8');
  const matches = content.match(/\(([^)]+)\)\s*Tj/gi);
  if (!matches) return [];
  return matches.map((m) => {
    const start = m.indexOf('(') + 1;
    const end = m.lastIndexOf(')');
    return m.slice(start, end);
  });
}

/**
 * Parses common document metadata parameters inside a PDF buffer.
 */
export function getPdfMetadata(buffer: Buffer): Record<string, string> {
  const content = buffer.toString('binary');
  const metadata: Record<string, string> = {};
  const fields = ['Title', 'Author', 'Subject', 'Keywords', 'Creator', 'Producer'];
  fields.forEach((field) => {
    const regex = new RegExp(`\\/${field}\\s*\\(([^)]+)\\)`, 'i');
    const match = content.match(regex);
    if (match && match[1]) {
      metadata[field] = match[1];
    }
  });
  return metadata;
}

/**
 * Unzips a downloaded file buffer and extracts its contents in memory.
 */
export async function unzipBuffer(buffer: Buffer): Promise<Record<string, { size: number; content: string }>> {
  const zip = await JSZip.loadAsync(buffer);
  const files: Record<string, { size: number; content: string }> = {};
  for (const [name, file] of Object.entries(zip.files)) {
    if (!file.dir) {
      const content = await file.async('string');
      files[name] = {
        size: (file as any)._data.uncompressedSize,
        content,
      };
    }
  }
  return files;
}
