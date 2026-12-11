import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/store/auth';
import { AuthShell } from '@/components/auth/AuthShell';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Giriş Yap' };

export default async function LoginPage(props: { searchParams: Promise<{ next?: string; reason?: string }> }) {
  const searchParams = await props.searchParams;
  const next = searchParams.next && searchParams.next.startsWith('/') ? searchParams.next : '/account';
  if (await currentUser()) redirect(next);
  return (
    <AuthShell
      title="Giriş Yap"
      subtitle={searchParams.reason === 'favorite' ? 'Favorilerinize ürün eklemek için giriş yapın.' : 'Ardisa hesabınızla giriş yapın.'}
    >
      <LoginForm next={next} />
    </AuthShell>
  );
}
