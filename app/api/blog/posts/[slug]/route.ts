import { handlePublicBlogDetail } from '@/lib/server/handlers/blog';

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  return handlePublicBlogDetail(request, slug);
}
