# AI Services Setup Guide

## Overview

ToolVines uses AI services to power various tools like text summarizers, rewriters, code generators, and more. The application supports multiple AI providers with automatic fallback.

## Supported AI Providers

1. **Google Gemini** (Primary) - Free tier: 15 requests/minute
2. **Groq** (Fallback) - Free tier: 30 requests/minute

## Setup Instructions

### Step 1: Get API Keys

#### Option A: Google Gemini (Recommended)
1. Visit [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Click "Get API Key" or "Create API Key"
3. Copy the generated API key (starts with `AIza...`)

#### Option B: Groq (Alternative/Fallback)
1. Visit [Groq Console](https://console.groq.com/keys)
2. Sign up for a free account
3. Navigate to API Keys section
4. Click "Create API Key"
5. Copy the generated API key (starts with `gsk_...`)

### Step 2: Configure Environment Variables

1. Create a `.env.local` file in the project root (if it doesn't exist)
2. Add your API key(s):

```bash
# Primary AI Provider (Gemini)
GEMINI_API_KEY=your_gemini_api_key_here

# Fallback AI Provider (Groq) - Optional but recommended
GROQ_API_KEY=your_groq_api_key_here
```

**Note**: You need at least ONE of these API keys for AI features to work. Having both provides automatic fallback if one fails.

### Step 3: Setup Redis Cache (Optional but Recommended)

AI responses are cached in Redis to:
- Reduce API costs
- Improve response times
- Handle rate limiting better

1. Create a free [Upstash Redis](https://console.upstash.com/) account
2. Create a new Redis database
3. Copy the REST URL and Token
4. Add to `.env.local`:

```bash
UPSTASH_REDIS_REST_URL=https://your-redis-url.upstash.io
UPSTASH_REDIS_REST_TOKEN=your_redis_token_here
```

### Step 4: Restart Development Server

```bash
npm run dev
```

## Testing AI Features

Visit any AI-powered tool to test:
- `/tools/ai-text-summarizer`
- `/tools/ai-paragraph-rewriter`
- `/tools/commit-message-generator`
- `/tools/blog-title-generator`

## Troubleshooting

### Error: "AI service is not configured"
- **Cause**: No API keys are set in environment variables
- **Fix**: Add `GEMINI_API_KEY` or `GROQ_API_KEY` to `.env.local`

### Error: "API key is not configured"
- **Cause**: Empty or invalid API key
- **Fix**: Verify your API key is correct and has no extra spaces

### Error: "Rate limit exceeded"
- **Cause**: Too many requests in a short time
- **Fix**: 
  - Wait a few minutes and try again
  - Set up Redis caching to reduce API calls
  - Get API keys from both providers for better limits

### AI responses are slow
- **Fix**: 
  - Set up Redis caching (see Step 3)
  - Use Groq as primary (faster but less capable)
  - Check your internet connection

## Rate Limits

### Free Tier Limits
- **Gemini**: 15 requests/minute, 1,500 requests/day
- **Groq**: 30 requests/minute, 14,400 requests/day
- **ToolVines Rate Limit**: 20 AI requests per IP per day (server-side)

### Upgrading
For production use with higher traffic:
1. Upgrade to paid Gemini API plan
2. Or use Groq (higher free limits)
3. Implement user authentication with per-user limits

## Architecture

```
Client Request
    ↓
/api/ai/process
    ↓
Check Redis Cache → Cache Hit? → Return cached response
    ↓ (Cache Miss)
Try Gemini API
    ↓ (Success)
Cache response → Return to client
    ↓ (Failure)
Try Groq API (Fallback)
    ↓ (Success)
Cache response → Return to client
    ↓ (Failure)
Return error message
```

## Security Notes

- API keys are stored server-side only
- Never expose API keys in client-side code
- Rate limiting protects against abuse
- All requests are logged for monitoring
- User prompts are anonymized in logs

## Support

For issues or questions:
- Check the console for detailed error logs
- Verify API keys are valid
- Contact: support@toolvines.com
