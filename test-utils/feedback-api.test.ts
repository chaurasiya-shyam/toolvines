import { describe, test, expect, vi, afterEach } from 'vitest';
import { POST } from '@/app/api/feedback/route';
import * as dynamoStore from '@/lib/ai/dynamodb-store';

describe('Feedback API Handler validations', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.DYNAMODB_AI_TABLE;
    delete process.env.OPS_ALERTS_SNS_TOPIC_ARN;
  });
  test('returns 400 Bad Request on malformed JSON payload', async () => {
    const request = new Request('http://localhost/api/feedback', {
      method: 'POST',
      body: 'invalid-json-string-content',
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.success).toBe(false);
    expect(data.error).toBe('Malformed JSON payload.');
  });

  test('returns 400 Bad Request when feedback type is missing or invalid', async () => {
    const request = new Request('http://localhost/api/feedback', {
      method: 'POST',
      body: JSON.stringify({ type: 'spam-type', message: 'Valid message body content' }),
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.success).toBe(false);
    expect(data.error).toContain('Invalid feedback type');
  });

  test('returns 400 Bad Request when message is empty or whitespace-only', async () => {
    const request = new Request('http://localhost/api/feedback', {
      method: 'POST',
      body: JSON.stringify({ type: 'issue', message: '   ' }),
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.success).toBe(false);
    expect(data.error).toBe('Feedback message is required.');
  });

  test('returns 400 Bad Request when message exceeds length limits', async () => {
    const hugeMessage = 'a'.repeat(2001);
    const request = new Request('http://localhost/api/feedback', {
      method: 'POST',
      body: JSON.stringify({ type: 'issue', message: hugeMessage }),
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.success).toBe(false);
    expect(data.error).toContain('maximum limit of 2000 characters');
  });

  test('returns 400 Bad Request when email format is invalid', async () => {
    const request = new Request('http://localhost/api/feedback', {
      method: 'POST',
      body: JSON.stringify({ type: 'feature', message: 'Implement dark mode toggle', email: 'not-an-email' }),
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.success).toBe(false);
    expect(data.error).toBe('Invalid email address format.');
  });

  test('returns 200 OK with success warning when webhook URL is missing in the environment', async () => {
    // Save original env
    const originalWebhook = process.env.FEEDBACK_WEBHOOK_URL;
    delete process.env.FEEDBACK_WEBHOOK_URL;

    try {
      const request = new Request('http://localhost/api/feedback', {
        method: 'POST',
        body: JSON.stringify({ type: 'issue', message: 'A bug occurred', email: 'user@example.com' }),
      });
      const response = await POST(request);
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.warning).toContain('is not configured');
    } finally {
      // Restore original env
      process.env.FEEDBACK_WEBHOOK_URL = originalWebhook;
    }
  });

  test('persists feedback in DynamoDB cleanly even when FEEDBACK_WEBHOOK_URL is omitted', async () => {
    delete process.env.FEEDBACK_WEBHOOK_URL;
    process.env.DYNAMODB_AI_TABLE = 'tv-ai-state-test';
    const getSpy = vi.spyOn(dynamoStore, 'dynamoGetCache').mockResolvedValueOnce(null);
    const setSpy = vi.spyOn(dynamoStore, 'dynamoSetCache').mockResolvedValue(true);

    try {
      const request = new Request('http://localhost/api/feedback', {
        method: 'POST',
        body: JSON.stringify({
          type: 'feature',
          message: 'Add dark chart theme option',
          toolId: 'sip-calculator',
        }),
      });
      const response = await POST(request);
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.persisted).toBe(true);
      expect(data.feedbackId).toMatch(/^fb_/);
      expect(data.warning).toBeUndefined();
      expect(getSpy).toHaveBeenCalledWith('feedback:recent_index');
      expect(setSpy).toHaveBeenCalledWith(
        expect.stringMatching(/^feedback:fb_/),
        expect.stringContaining('Add dark chart theme option'),
        expect.any(Number),
      );
      expect(setSpy).toHaveBeenCalledWith(
        'feedback:recent_index',
        expect.stringContaining('Add dark chart theme option'),
        expect.any(Number),
      );
    } finally {
      getSpy.mockRestore();
      setSpy.mockRestore();
    }
  });
});
