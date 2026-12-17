// src/app/empleado/page.tsx
import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { EmpleadoDashboardClient } from '@/components/empleado/EmpleadoDashboardClient';

export default async function EmpleadoPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  const role = session.user.role;

  if (role !== 'EMPLEADO' && role !== 'ADMIN') {
    redirect('/usuario');
  }

  return (
    <EmpleadoDashboardClient
      currentUserId={session.user.id}
      userName={session.user.name ?? session.user.email ?? 'Empleado'}
      userRole={role}
    />
  );
}
