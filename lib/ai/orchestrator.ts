import { redisClient } from './redis';
import { GeminiProvider } from './providers/gemini-provider';
import { GroqProvider } from './providers/groq-provider';
import { AIResponse, logStructured } from './types';
import { sha256 } from './rate-limiter-service';

const CACHE_TTL_SECONDS = 24 * 60 * 60; // 24 hours

export function normalizePrompt(prompt: string): string {
  if (!prompt) return '';
  return prompt.trim().replace(/\s+/g, ' ').toLowerCase();
}

export async function generateCacheKey(tool: string, prompt: string): Promise<string> {
  const normalized = normalizePrompt(prompt);
  // Hash combining tool Type and normalized Prompt
  const hash = await sha256(`${tool}:${normalized}`);
  return `ai_cache:${hash}`;
}

const SYSTEM_PROMPTS: Record<string, string> = {
  'ai-text-summarizer': 'Summarize input text concisely, highlighting key points in markdown.',
  'ai-paragraph-rewriter': 'Rewrite paragraph for better clarity, flow, and specified tone.',
  'commit-message-generator': 'Generate a brief conventional git commit message (e.g. feat(scope): description) based on input changes.',
  'readme-generator': 'Generate a professional Markdown README file based on project details.',
  'user-story-generator': 'Generate user stories (As a... I want to... So that...) with Gherkin acceptance criteria (Given/When/Then).',
  'sql-query-generator': 'Write clean SQL matching the database request. Return ONLY SQL.',
  'bash-command-generator': 'Translate request into clean bash commands with brief inline explanations.',
  'excel-formula-generator': 'Generate clean Excel/Google Sheets formulas matching the request.',
  'meta-description-generator': 'Write an optimized SEO meta description under 160 characters.',
  'blog-title-generator': 'Generate 5 catchy, SEO-optimized blog titles.',
  'ai-email-writer': 'Draft a polished, structured email based on details.',
  'meeting-notes-summarizer': 'Summarize notes into bulleted takeaways, decisions, and Action Items table.',
  'prompt-generator': 'Create a highly structured LLM prompt instruction template based on guidelines.',
  'prompt-refiner': 'Refine raw prompt into a clear, optimized version.',
  'ai-resume-builder': 'Create 3-4 resume bullets using active verbs and metrics.',
  'biodata-maker': 'You are an AI Professional Writer. Create optimized, high-converting marriage biodata profile details, family descriptions, or partner preferences. Respond with the generated text only.',
  'resume-builder': 'You are an AI Professional Writer. Create optimized, high-converting resume profiles, job description bullet points, or skills list descriptions. Respond with the generated text only.',
  'ai-cover-letter-generator': 'Write a professional, personalized cover letter matching job requirements.',
  'ai-action-item-extractor': 'Extract tasks, owners, and timelines. Format as Markdown table (columns: Task, Owner, Priority, Timeline).',
  'ai-job-description-generator': 'Write a comprehensive job description with roles, duties, and requirements.',
  'ai-sop-generator': 'Write a detailed Standard Operating Procedure (SOP) with objectives and numbered steps.',
  'ai-documentation-generator': 'Generate high-quality inline code comments or JSDoc docstrings for input code.',
  'hashtag-generator': 'Generate popular, relevant social media hashtags for input topic. Return only hashtags.',
  'youtube-tag-generator': 'Generate high-ranking SEO tags/keywords for a YouTube video on input topic. Return as comma-separated list.',
  'youtube-title-generator': 'Generate 4 click-worthy, SEO-optimized YouTube video titles (clickbait, listicle, how-to, standard) for input topic.',
  'pdf-ocr-tool': 'Format the following extracted text cleanly. Fix spacing, line breaks, paragraph alignments, and OCR noise. CRITICAL: Do not change, rewrite, summarize, omit, or add any text. The content must remain exactly the same as the original text, only formatted nicely for readability. Return ONLY the formatted text, no commentary or formatting wrapper (like triple backticks) unless they were in the original.',
  'pdf-signer': 'You are an AI Document Signing & Verification Specialist. Help users position digital signatures, detect contract signature areas, and provide clear step-by-step signing and verification guidance. Respond with clean markdown guidelines, bulleted recommendations, and verified steps.',
};

export class AIServiceOrchestrator {
  private geminiProvider: GeminiProvider;
  private groqProvider: GroqProvider;
  private geminiAvailable: boolean;
  private groqAvailable: boolean;

  constructor() {
    this.geminiProvider = new GeminiProvider();
    this.groqProvider = new GroqProvider();
    
    // Check if API keys are available
    this.geminiAvailable = !!(process.env.GEMINI_API_KEY || '').trim();
    this.groqAvailable = !!(process.env.GROQ_API_KEY || '').trim();
    
    if (!this.geminiAvailable && !this.groqAvailable) {
      console.warn('[AI Service] WARNING: No AI API keys configured. AI features will not work.');
      console.warn('[AI Service] Please set GEMINI_API_KEY or GROQ_API_KEY in your .env file.');
    }
  }

  async process(tool: string, prompt: string): Promise<AIResponse> {
    const startTime = Date.now();
    const cleanTool = (tool || '').trim();
    const cleanPrompt = (prompt || '').trim();

    if (!cleanTool || !cleanPrompt) {
      return {
        success: false,
        cached: false,
        message: 'Invalid input: Tool name and prompt are required.',
      };
    }

    // Check if any AI provider is available
    if (!this.geminiAvailable && !this.groqAvailable) {
      logStructured({
        timestamp: new Date().toISOString(),
        level: 'ERROR',
        event: 'no_api_keys_configured',
        tool: cleanTool,
      });
      
      return {
        success: false,
        cached: false,
        message: 'AI service is not configured on this server. Please contact the administrator to set up GEMINI_API_KEY or GROQ_API_KEY environment variables.',
      };
    }

    // Resolve system prompt and optimize for both models
    const baseSystemPrompt = SYSTEM_PROMPTS[cleanTool] || 
      'Precise assistant. Generate high-quality response based on instructions.';

    const geminiSystemPrompt = `${baseSystemPrompt}\nFormat: Markdown output. Start directly. No preamble.`;
    const groqSystemPrompt = `${baseSystemPrompt}\nFormat: Markdown output. Start directly. No preamble.`;

    // 1. Check Upstash Redis Cache first
    let cacheKey = '';
    try {
      cacheKey = await generateCacheKey(cleanTool, cleanPrompt);
      const cachedData = await redisClient.get(cacheKey);

      if (cachedData) {
        try {
          const parsed = JSON.parse(cachedData);
          if (parsed && typeof parsed === 'object' && 'data' in parsed && 'provider' in parsed) {
            const durationMs = Date.now() - startTime;
            logStructured({
              timestamp: new Date().toISOString(),
              level: 'INFO',
              event: 'cache_hit',
              tool: cleanTool,
              provider: parsed.provider,
              cached: true,
              durationMs,
            });

            return {
              success: true,
              provider: parsed.provider,
              cached: true,
              data: parsed.data,
            };
          }
        } catch {
          // If JSON parsing fails, treat it as a cache miss and continue
        }
      }
    } catch (err: any) {
      logStructured({
        timestamp: new Date().toISOString(),
        level: 'WARN',
        event: 'cache_check_failed',
        tool: cleanTool,
        error: err?.message || String(err),
      });
    }

    // 2. Cache Miss - Call Primary Provider (Gemini if available, otherwise Groq)
    const primaryProvider = this.geminiAvailable ? 'gemini' : (this.groqAvailable ? 'groq' : null);
    const fallbackProvider = this.geminiAvailable && this.groqAvailable ? 'groq' : null;
    
    if (!primaryProvider) {
      // This shouldn't happen due to earlier check, but just in case
      return {
        success: false,
        cached: false,
        message: 'No AI providers are configured.',
      };
    }

    // Try primary provider
    if (primaryProvider === 'gemini') {
      try {
        const geminiResult = await this.geminiProvider.generate(cleanPrompt, geminiSystemPrompt);
        const durationMs = Date.now() - startTime;

        logStructured({
          timestamp: new Date().toISOString(),
          level: 'INFO',
          event: 'request_success',
          tool: cleanTool,
          provider: 'gemini',
          cached: false,
          durationMs,
        });

        // Async save to cache (non-blocking)
        if (cacheKey) {
          this.saveToCache(cacheKey, 'gemini', geminiResult).catch(() => {});
        }

        return {
          success: true,
          provider: 'gemini',
          cached: false,
          data: geminiResult,
        };
      } catch (geminiError: any) {
        const geminiDurationMs = Date.now() - startTime;
        logStructured({
          timestamp: new Date().toISOString(),
          level: 'WARN',
          event: 'primary_provider_failed',
          tool: cleanTool,
          provider: 'gemini',
          durationMs: geminiDurationMs,
          error: geminiError?.message || String(geminiError),
        });

        // 3. Fallback - Call Groq Provider if available
        if (fallbackProvider === 'groq') {
          try {
            const groqResult = await this.groqProvider.generate(cleanPrompt, groqSystemPrompt);
            const durationMs = Date.now() - startTime;

            logStructured({
              timestamp: new Date().toISOString(),
              level: 'INFO',
              event: 'fallback_success',
              tool: cleanTool,
              provider: 'groq',
              cached: false,
              durationMs,
            });

            // Async save to cache (non-blocking)
            if (cacheKey) {
              this.saveToCache(cacheKey, 'groq', groqResult).catch(() => {});
            }

            return {
              success: true,
              provider: 'groq',
              cached: false,
              data: groqResult,
            };
          } catch (groqError: any) {
            const totalDurationMs = Date.now() - startTime;
            logStructured({
              timestamp: new Date().toISOString(),
              level: 'ERROR',
              event: 'all_providers_failed',
              tool: cleanTool,
              durationMs: totalDurationMs,
              error: `Gemini error: ${geminiError?.message || String(geminiError)} | Groq error: ${groqError?.message || String(groqError)}`,
            });

            return {
              success: false,
              cached: false,
              message: 'The AI assistant is temporarily unavailable. Please try again in a few moments.',
            };
          }
        }

        // No fallback available, return Gemini error
        return {
          success: false,
          cached: false,
          message: geminiError?.message?.includes('API key') 
            ? 'AI service configuration error. Please contact the administrator.'
            : 'The AI assistant is temporarily unavailable. Please try again in a few moments.',
        };
      }
    } else {
      // Primary is Groq (Gemini not available)
      try {
        const groqResult = await this.groqProvider.generate(cleanPrompt, groqSystemPrompt);
        const durationMs = Date.now() - startTime;

        logStructured({
          timestamp: new Date().toISOString(),
          level: 'INFO',
          event: 'request_success',
          tool: cleanTool,
          provider: 'groq',
          cached: false,
          durationMs,
        });

        // Async save to cache (non-blocking)
        if (cacheKey) {
          this.saveToCache(cacheKey, 'groq', groqResult).catch(() => {});
        }

        return {
          success: true,
          provider: 'groq',
          cached: false,
          data: groqResult,
        };
      } catch (groqError: any) {
        const totalDurationMs = Date.now() - startTime;
        logStructured({
          timestamp: new Date().toISOString(),
          level: 'ERROR',
          event: 'provider_failed',
          tool: cleanTool,
          provider: 'groq',
          durationMs: totalDurationMs,
          error: groqError?.message || String(groqError),
        });

        return {
          success: false,
          cached: false,
          message: groqError?.message?.includes('API key')
            ? 'AI service configuration error. Please contact the administrator.'
            : 'The AI assistant is temporarily unavailable. Please try again in a few moments.',
        };
      }
    }
  }

  private async saveToCache(key: string, provider: string, data: string): Promise<void> {
    try {
      const cacheValue = JSON.stringify({ provider, data });
      await redisClient.set(key, cacheValue, CACHE_TTL_SECONDS);
    } catch (err: any) {
      logStructured({
        timestamp: new Date().toISOString(),
        level: 'WARN',
        event: 'cache_save_failed',
        error: err?.message || String(err),
      });
    }
  }
}

export const aiService = new AIServiceOrchestrator();
