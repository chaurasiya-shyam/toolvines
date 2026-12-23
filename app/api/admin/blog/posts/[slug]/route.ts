import { handleAdminBlogDelete, handleAdminBlogGetPost } from '@/lib/server/handlers/blog';

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  return handleAdminBlogGetPost(request, slug);
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  return handleAdminBlogDelete(request, slug);
}
