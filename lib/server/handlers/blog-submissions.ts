import { resolveClientIp, validateAiRequestOrigin } from '@/lib/ai/http-security';
import { sha256 } from '@/lib/ai/rate-limiter-service';
import {
  createSubmission,
  getSubmission,
  getSubmissionForWriter,
  listSubmissions,
  reviewSubmission,
  reviseSubmission,
  toWriterView,
  validateSubmission,
  type ReviewAction,
} from '@/lib/blog/submissions';
import { isAdminAuthenticated } from '@/lib/server/handlers/admin';
import { pingIndexNowForBlog } from '@/lib/server/handlers/blog';
import { incrRateLimit } from '@/lib/server/handlers/engagement';
import { publishOpsAlert } from '@/lib/server/handlers/webhooks';

const MAX_BODY_CHARS = 200_000;
const DAILY_LIMIT = 3;
const REVIEW_ACTIONS: ReviewAction[] = ['publish', 'draft', 'request_changes', 'reject'];

const reply = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const refuse = (status: number, message: string) => reply(status, { ok: false, message });

async function readBody(request: Request): Promise<Record<string, unknown> | Response> {
  const origin = validateAiRequestOrigin(request);
  if (!origin.ok) return refuse(origin.status, origin.message);
  const raw = await request.text();
  if (raw.length > MAX_BODY_CHARS) return refuse(413, 'This article is too large.');
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
  } catch {
    // Handled below
  }
  return refuse(400, 'Malformed JSON payload.');
}

async function overLimit(request: Request, name: string, max: number): Promise<boolean> {
  const ip = await sha256(resolveClientIp(request));
  const day = new Date().toISOString().slice(0, 10);
  return (await incrRateLimit(`blog:${name}:${ip}:${day}`, 86_400)) > max;
}

const errorMessage = (err: unknown) => (err instanceof Error ? err.message : 'Something went wrong. Please try again.');

/** Creates a submission, or updates it when the writer's private `id` and `token` are included. */
export async function handleBlogSubmit(request: Request): Promise<Response> {
  const body = await readBody(request);
  if (body instanceof Response) return body;

  // Hidden field that people never see; form-filling bots complete it.
  if (typeof body.website === 'string' && body.website.trim()) return refuse(400, 'Could not accept this article.');

  const checked = validateSubmission(body);
  if (!checked.ok) return refuse(400, checked.message);
  if (body.acceptTerms !== true) return refuse(400, 'Please confirm that this is your own original work.');

  try {
    if (body.id !== undefined) {
      if (await overLimit(request, 'revise', 30)) return refuse(429, 'Too many changes today. Please try again tomorrow.');
      const found = await getSubmissionForWriter(Number(body.id), String(body.token ?? ''));
      if (!found) return refuse(404, 'This private link is not valid.');
      return reply(200, { ok: true, submission: toWriterView(await reviseSubmission(found, checked.value)) });
    }

    if (await overLimit(request, 'submit', DAILY_LIMIT)) {
      return refuse(429, `You can send up to ${DAILY_LIMIT} articles a day. Please try again tomorrow.`);
    }
    const { submission, token } = await createSubmission(checked.value);
    if (!process.env.VITEST) {
      await publishOpsAlert(
        'New blog article to review',
        `"${submission.title}" by ${submission.authorName} is waiting for review at https://toolvines.com/admin`,
      );
    }
    return reply(201, { ok: true, submission: toWriterView(submission), token });
  } catch (err) {
    return refuse(400, errorMessage(err));
  }
}

/** The token travels in the request body so it never appears in server logs. */
export async function handleBlogSubmissionStatus(request: Request): Promise<Response> {
  const body = await readBody(request);
  if (body instanceof Response) return body;
  if (await overLimit(request, 'status', 200)) return refuse(429, 'Too many requests. Please try again tomorrow.');
  const found = await getSubmissionForWriter(Number(body.id), String(body.token ?? ''));
  return found
    ? reply(200, { ok: true, submission: toWriterView(found) })
    : refuse(404, 'This private link is not valid.');
}

export async function handleAdminSubmissionsList(request: Request): Promise<Response> {
  if (!isAdminAuthenticated(request)) return refuse(401, 'Admin authentication required.');
  return reply(200, { ok: true, submissions: (await listSubmissions()).map(toWriterView) });
}

export async function handleAdminSubmissionReview(request: Request): Promise<Response> {
  if (!isAdminAuthenticated(request)) return refuse(401, 'Admin authentication required.');
  const body = await readBody(request);
  if (body instanceof Response) return body;

  const action = body.action as ReviewAction;
  if (!REVIEW_ACTIONS.includes(action)) return refuse(400, 'Unknown review action.');
  const item = await getSubmission(Number(body.id));
  if (!item) return refuse(404, 'Submission not found.');

  try {
    const { submission, post } = await reviewSubmission(item, action, typeof body.note === 'string' ? body.note : '');
    if (post?.status === 'published' && !process.env.VITEST) void pingIndexNowForBlog(post.slug);
    return reply(200, { ok: true, submission: toWriterView(submission), slug: post?.slug });
  } catch (err) {
    return refuse(400, errorMessage(err));
  }
}
