import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Design Studio',
  description: 'Create marriage biodatas, professional resumes, and design documents online.',
  alternates: {
    canonical: '/studio',
  },
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
