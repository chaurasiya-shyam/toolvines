'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * WebMcpProvider — registers ToolVines tools with the browser's WebMCP API
 * (navigator.modelContext.registerTool) so AI agents in Chrome 149+ can
 * discover and invoke them directly.
 *
 * Spec: https://developer.chrome.com/blog/webmcp
 * Testing: enable chrome://flags/#enable-webmcp-testing in Chrome 149+
 */
export function WebMcpProvider() {
  const router = useRouter();

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !(navigator as any).modelContext?.registerTool
    ) {
      return;
    }

    const mc = (navigator as any).modelContext;

    const tools = [
      {
        name: 'searchTools',
        description:
          'Search the ToolVines library for a tool by keyword or category. Returns a list of matching tools and their URLs.',
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'The search keyword, e.g. "compress image" or "pdf splitter".',
            },
          },
          required: ['query'],
        },
        execute: async ({ query }: { query: string }) => {
          router.push(`/tools?query=${encodeURIComponent(query)}`);
          return {
            content: [{ type: 'text', text: `Navigated to ToolVines search results for: "${query}"` }],
          };
        },
      },
      {
        name: 'compressImage',
        description:
          'Navigate to the ToolVines Image Compressor tool. The user can then upload and compress JPG, PNG, or WebP images directly in the browser.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
        execute: async () => {
          router.push('/tools/image-compressor');
          return {
            content: [{ type: 'text', text: 'Navigated to the Image Compressor tool.' }],
          };
        },
      },
      {
        name: 'convertImage',
        description:
          'Navigate to the ToolVines Universal Image Converter. Supports converting between JPG, PNG, WebP, AVIF, GIF, BMP, and TIFF formats.',
        inputSchema: {
          type: 'object',
          properties: {
            from: {
              type: 'string',
              enum: ['jpg', 'png', 'webp', 'avif', 'gif', 'bmp', 'tiff'],
              description: 'Source image format.',
            },
            to: {
              type: 'string',
              enum: ['jpg', 'png', 'webp', 'avif', 'gif', 'bmp', 'tiff'],
              description: 'Target image format.',
            },
          },
        },
        execute: async ({ from, to }: { from?: string; to?: string }) => {
          const params = new URLSearchParams();
          if (from) params.set('from', from);
          if (to) params.set('to', to);
          const url = `/tools/universal-image-converter${params.toString() ? '?' + params.toString() : ''}`;
          router.push(url);
          return {
            content: [{ type: 'text', text: `Navigated to the Image Converter tool${from && to ? ` for ${from} → ${to}` : ''}.` }],
          };
        },
      },
      {
        name: 'compressPdf',
        description:
          'Navigate to the ToolVines PDF Compressor tool. The user can upload a PDF and reduce its file size in the browser without uploading to any server.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
        execute: async () => {
          router.push('/tools/pdf-compressor');
          return {
            content: [{ type: 'text', text: 'Navigated to the PDF Compressor tool.' }],
          };
        },
      },
      {
        name: 'signPdf',
        description:
          'Navigate to the ToolVines PDF Signer tool. The user can upload a PDF and add a visible typed, drawn, or image-based signature mark. This is not a certificate-based digital signature.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
        execute: async () => {
          router.push('/tools/pdf-signer');
          return {
            content: [{ type: 'text', text: 'Navigated to the PDF Signer tool.' }],
          };
        },
      },
      {
        name: 'generateQrCode',
        description:
          'Navigate to the ToolVines QR Code Generator. Supports generating QR codes for URLs, text, email, phone numbers, and Wi-Fi credentials.',
        inputSchema: {
          type: 'object',
          properties: {
            content: {
              type: 'string',
              description: 'The text or URL to encode in the QR code (optional, user can enter in the tool).',
            },
          },
        },
        execute: async ({ content }: { content?: string }) => {
          const url = content
            ? `/tools/qr-code-generator?content=${encodeURIComponent(content)}`
            : '/tools/qr-code-generator';
          router.push(url);
          return {
            content: [{ type: 'text', text: 'Navigated to the QR Code Generator tool.' }],
          };
        },
      },
      {
        name: 'mergePdfs',
        description:
          'Navigate to the ToolVines PDF Merger tool. The user can upload multiple PDF files and combine them into one document.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
        execute: async () => {
          router.push('/tools/pdf-merger');
          return {
            content: [{ type: 'text', text: 'Navigated to the PDF Merger tool.' }],
          };
        },
      },
    ];

    const registrations: (() => void)[] = [];

    for (const tool of tools) {
      try {
        const registration = mc.registerTool(tool);
        if (registration?.unregister) {
          registrations.push(() => registration.unregister());
        }
      } catch (err) {
        // Silently ignore — the API may not be available or the schema may be invalid
        if (process.env.NODE_ENV === 'development') {
          console.warn('[WebMCP] Failed to register tool:', tool.name, err);
        }
      }
    }

    return () => {
      registrations.forEach((cleanup) => cleanup());
    };
  }, [router]);

  // This component renders nothing — it's a side-effect-only provider
  return null;
}
