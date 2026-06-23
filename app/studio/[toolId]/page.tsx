import React from 'react';
import StudioEngine from '@/components/studio/StudioEngine';
import { getStudioConfig } from '@/lib/studio/registry';
import { notFound } from 'next/navigation';

interface PageProps {
  params: Promise<{ toolId: string }>;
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
