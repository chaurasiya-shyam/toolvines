import { NextResponse } from 'next/server';

/**
 * DEPRECATED: This endpoint is deprecated and no longer used.
 * All AI requests now use the new AI orchestrator at /api/ai/process
 * which supports multiple providers (Gemini, Groq) with automatic fallback and caching.
 * 
 * This route is kept for backwards compatibility but will return an error
 * directing users to the new endpoint.
 */
export async function POST(request: Request) {
  return NextResponse.json(
    { 
      error: 'This endpoint is deprecated. Please use /api/ai/process instead.',
      message: 'AI services have been migrated to a new orchestrator. See docs/AI_SETUP_GUIDE.md for setup instructions.',
      migration: {
        oldEndpoint: '/api/ai',
        newEndpoint: '/api/ai/process',
        requiredEnvVars: ['GEMINI_API_KEY or GROQ_API_KEY', 'UPSTASH_REDIS_REST_URL (optional)', 'UPSTASH_REDIS_REST_TOKEN (optional)']
      }
    },
    { status: 410 } // 410 Gone - indicates the resource is no longer available
  );
}
