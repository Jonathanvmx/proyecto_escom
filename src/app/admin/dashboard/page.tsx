// src/app/admin/dashboard/page.tsx
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import AdminDashboardClient from '@/components/admin/AdminDashboardClient';

export default async function AdminDashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  if (session.user.role !== 'ADMIN') {
    redirect('/');
  }

  return (
    <AdminDashboardClient
      currentUserId={session.user.id}
      userName={session.user.name || session.user.email || 'Admin'}
    />
  );
}
