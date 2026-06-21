import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkAiRateLimit } from '@/lib/ai/rate-limiter-service';
import { aiService } from '@/lib/ai/orchestrator';
import { logStructured } from '@/lib/ai/types';

// Zod Schema to validate incoming POST request body
const requestSchema = z.object({
  tool: z.string().min(1, { message: 'tool parameter is required and cannot be empty' }),
  prompt: z.string().min(1, { message: 'prompt parameter is required and cannot be empty' }),
});

/**
 * Sanitizes input prompts to prevent abuse or anomalies.
 */
function sanitizePrompt(prompt: string): string {
  // Remove null bytes
  let sanitized = prompt.replace(/\0/g, '');
  // Max length check to protect from excessive token consumption
  const MAX_LENGTH = 50000; 
  if (sanitized.length > MAX_LENGTH) {
    sanitized = sanitized.substring(0, MAX_LENGTH);
  }
  return sanitized;
}

export async function POST(request: Request) {
  const requestTime = Date.now();
  let clientIp = '127.0.0.1';

  try {
    // 1. Resolve client IP securely
    const xForwardedFor = request.headers.get('x-forwarded-for');
    if (xForwardedFor) {
      clientIp = xForwardedFor.split(',')[0].trim();
    } else {
      clientIp = request.headers.get('x-real-ip') || '127.0.0.1';
    }

    // 2. Parse and validate JSON request payload
    let body: any;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: 'Invalid JSON request payload.' },
        { status: 400 }
      );
    }

    const validationResult = requestSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Validation failed.', 
          errors: validationResult.error.flatten().fieldErrors 
        },
        { status: 400 }
      );
    }

    const { tool, prompt } = validationResult.data;

    // 3. Enforce Rate Limiting (20 requests per IP per day)
    const rateLimit = await checkAiRateLimit(clientIp);
    if (!rateLimit.allowed) {
      logStructured({
        timestamp: new Date().toISOString(),
        level: 'WARN',
        event: 'rate_limit_exceeded',
        tool,
        ip: clientIp,
      });

      return NextResponse.json(
        {
          success: false,
          message: "You have reached today's free AI usage limit (20 requests). Please try again tomorrow."
        },
        {
          status: 429,
          headers: {
            'Retry-After': Math.ceil((rateLimit.reset - Date.now()) / 1000).toString(),
          }
        }
      );
    }

    // 4. Sanitize the prompt before feeding to the models
    const sanitizedPrompt = sanitizePrompt(prompt);

    // 5. Orchestrate AI execution (Gemini with Groq fallback + Caching)
    const result = await aiService.process(tool, sanitizedPrompt);

    if (!result.success) {
      return NextResponse.json(
        { success: false, message: result.message || 'AI processing failed.' },
        { status: 502 } // Bad Gateway indicating provider failures
      );
    }

    // 6. Return unified response format
    return NextResponse.json({
      success: true,
      provider: result.provider,
      cached: result.cached,
      data: result.data,
    });

  } catch (error: any) {
    const durationMs = Date.now() - requestTime;
    logStructured({
      timestamp: new Date().toISOString(),
      level: 'ERROR',
      event: 'api_route_uncaught_error',
      durationMs,
      error: error?.message || String(error),
      ip: clientIp,
    });

    return NextResponse.json(
      { success: false, message: 'An internal server error occurred while processing your request.' },
      { status: 500 }
    );
  }
}
