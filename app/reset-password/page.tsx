'use client';

import { Suspense } from 'react';
import { ResetPasswordForm } from '@/components/reset-password-form';
import { MainHeader } from '@/components/main-header';
import { ModernFooter } from '@/components/modern-footer';

function ResetPasswordPageContent() {
  return (
    <div className="flex min-h-screen flex-col page-shell">
      <MainHeader />
      <main className="flex flex-1 items-center justify-center">
        <div className="container mx-auto w-full px-4 py-10 sm:py-14">
          <div className="mx-auto w-full max-w-xl md:max-w-2xl">
            <ResetPasswordForm />
          </div>
        </div>
      </main>
      <ModernFooter />
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center page-shell">
          <p className="text-muted-foreground">Loading…</p>
        </div>
      }>
      <ResetPasswordPageContent />
    </Suspense>
  );
}
