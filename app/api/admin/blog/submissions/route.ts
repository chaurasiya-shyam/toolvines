import {
  handleAdminSubmissionReview,
  handleAdminSubmissionsList,
} from '@/lib/server/handlers/blog-submissions';

export async function GET(request: Request) {
  return handleAdminSubmissionsList(request);
}

export async function POST(request: Request) {
  return handleAdminSubmissionReview(request);
}
