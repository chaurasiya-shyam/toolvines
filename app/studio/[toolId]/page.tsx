import React from 'react';
import type { Metadata } from 'next';
import StudioEngine from '@/components/studio/StudioEngine';
import { getStudioConfig } from '@/lib/studio/registry';
import { notFound } from 'next/navigation';
import { getToolById, categories } from '@/lib/catalog';
import { getSubdomainUrl } from '@/lib/seo/metadata';

interface PageProps {
  params: Promise<{ toolId: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { toolId } = await params;
  const config = getStudioConfig(toolId);
  if (!config) {
    return {
      title: 'Studio Workspace Not Found',
      robots: { index: false, follow: false },
      alternates: { canonical: null },
    };
  }

  const tool = getToolById(config.toolId);
  const toolName = tool?.name ?? toolId;
  
  // Dynamically resolve category subdomain (fallback to 'design')
  const category = categories.find((c) => c.id === tool?.categoryId);
  const subdomain = category?.subdomain ?? 'design';
  const canonical = `${getSubdomainUrl(subdomain)}/${toolId}`;

  return {
    title: `${toolName} | Design Studio`,
    description: `Create and edit ${toolName} documents online.`,
    alternates: {
      canonical,
    },
  };
}

export default async function StudioWorkspacePage({ params }: PageProps) {
  const { toolId } = await params;
  
  // Verify configuration matches
  const config = getStudioConfig(toolId);
  if (!config) {
    notFound();
  }

  return (
    <div className="w-full h-screen overflow-hidden">
      <StudioEngine toolId={toolId} />
    </div>
  );
}

// Generate static params for Next.js static builds
export async function generateStaticParams() {
  return [
    { toolId: 'biodata-maker' },
    { toolId: 'resume-builder' }
  ];
}
