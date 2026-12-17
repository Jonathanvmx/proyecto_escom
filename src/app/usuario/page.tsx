// src/app/usuario/page.tsx
import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { UsuarioDashboardClient } from '@/components/usuario/UsuarioDashboardClient';

export default async function UsuarioPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  return (
    <UsuarioDashboardClient
      userName={session.user.name ?? session.user.email ?? 'Usuario'}
    />
  );
}
