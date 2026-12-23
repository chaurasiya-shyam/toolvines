import { beforeEach, describe, expect, it } from 'vitest';
import { getBlogPostBySlug, resetBlogStoreForTests } from './store';
import {
  createSubmission,
  getSubmissionForWriter,
  resetBlogSubmissionsForTests,
  reviewSubmission,
  reviseSubmission,
  toWriterView,
  validateSubmission,
} from './submissions';

const body = {
  title: 'How I keep useful notes',
  excerpt: 'A practical way to keep short notes that you can find again later.',
  content: 'Good notes save time because you can find them again. '.repeat(30),
  authorName: 'Test Writer',
  tags: ['#notes', 'writing'],
};
const valid = () => {
  const res = validateSubmission(body);
  if (!res.ok) throw new Error(res.message);
  return res.value;
};

describe('reader articles', () => {
  beforeEach(() => {
    resetBlogStoreForTests();
    resetBlogSubmissionsForTests();
  });

  it('refuses short, link-heavy or unsafe articles', () => {
    expect(validateSubmission({ ...body, content: 'short' }).ok).toBe(false);
    expect(validateSubmission({ ...body, content: body.content + 'https://a.co '.repeat(9) }).ok).toBe(false);
    expect(validateSubmission({ ...body, title: 'Visit https://spam.example now' }).ok).toBe(false);
    expect(validateSubmission({ ...body, coverImageUrl: 'javascript:alert(1)' }).ok).toBe(false);
    expect(valid().tags).toEqual(['notes', 'writing']);
  });

  it('opens only with the private token, which is never returned', async () => {
    const { submission, token } = await createSubmission(valid());
    expect(await getSubmissionForWriter(submission.id, token)).not.toBeNull();
    expect(await getSubmissionForWriter(submission.id, 'wrong')).toBeNull();
    expect(JSON.stringify(toWriterView(submission))).not.toContain('tokenHash');
  });

  it('goes live only after approval, as a guest post', async () => {
    const { submission } = await createSubmission(valid());
    const slug = 'how-i-keep-useful-notes';
    expect(await getBlogPostBySlug(slug)).toBeNull();

    const asked = await reviewSubmission(submission, 'request_changes', 'Add an example.');
    expect(asked.submission.status).toBe('changes_requested');
    const revised = await reviseSubmission(asked.submission, valid());
    expect(revised.status).toBe('pending');

    const { submission: approved, post } = await reviewSubmission(revised, 'publish', '');
    expect(post?.slug).toBe(slug);
    expect((await getBlogPostBySlug(slug))?.guest).toBe(true);
    await expect(reviewSubmission(approved, 'publish', '')).rejects.toThrow(/already approved/);
    await expect(reviseSubmission(approved, valid())).rejects.toThrow(/no longer be edited/);
  });

  it('gives a second article with the same title its own address', async () => {
    const first = await createSubmission(valid());
    const second = await createSubmission(valid());
    const a = await reviewSubmission(first.submission, 'publish', '');
    const b = await reviewSubmission(second.submission, 'draft', '');
    expect(b.post?.slug).toBe(`${a.post?.slug}-${second.submission.id}`);
    expect(await getBlogPostBySlug(b.post!.slug)).toBeNull();
  });
});
