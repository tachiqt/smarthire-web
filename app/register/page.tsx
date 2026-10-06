'use client';

import { Suspense } from 'react';
import { RegisterForm } from '@/components/register-form';
import { MainHeader } from '@/components/main-header';
import { ModernFooter } from '@/components/modern-footer';
import { AuthGate } from '@/components/auth-gate';

function RegisterPageContent() {
  return (
    <AuthGate>
      <RegisterForm />
    </AuthGate>
  );
}

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen flex-col page-shell">
      <MainHeader />
      <main className="flex flex-1 items-center justify-center">
        <div className="container mx-auto w-full px-4 py-10 sm:py-14">
          <div className="mx-auto w-full max-w-xl md:max-w-2xl">
            <Suspense
              fallback={
                <div className="flex min-h-[40vh] items-center justify-center">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                </div>
              }>
              <RegisterPageContent />
            </Suspense>
          </div>
        </div>
      </main>
      <ModernFooter />
    </div>
  );
}
