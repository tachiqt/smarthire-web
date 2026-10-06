import { ForgotPasswordForm } from '@/components/forgot-password-form';
import { MainHeader } from '@/components/main-header';
import { ModernFooter } from '@/components/modern-footer';

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col page-shell">
      <MainHeader />
      <main className="flex flex-1 items-center justify-center">
        <div className="container mx-auto w-full px-4 py-10 sm:py-14">
          <div className="mx-auto w-full max-w-xl md:max-w-2xl">
            <ForgotPasswordForm />
          </div>
        </div>
      </main>
      <ModernFooter />
    </div>
  );
}
