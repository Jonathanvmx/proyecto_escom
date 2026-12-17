// src/app/dashboard/page.tsx
import { auth } from '@/auth';
import { redirect } from 'next/navigation';

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  const role = session.user.role;

  if (role === 'ADMIN') {
    redirect('/admin/dashboard');
  }

  if (role === 'EMPLEADO') {
    redirect('/empleado');
  }

  redirect('/usuario');
}
