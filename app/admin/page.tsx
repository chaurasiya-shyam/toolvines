import type { Metadata } from 'next';
import { AdminAnalyticsDashboard } from '@/components/admin/AdminAnalyticsDashboard';

export const metadata: Metadata = {
  title: 'Owner Analytics & Moderation',
  description: 'Private analytics, traffic sources, tool ratings, and moderation dashboard for ToolVines.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPage() {
  return <AdminAnalyticsDashboard />;
}
