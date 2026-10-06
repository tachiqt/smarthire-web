'use client';

import { MainHeader } from '@/components/main-header';
import { ModernFooter } from '@/components/modern-footer';
import { ModernCompaniesPage } from '@/components/modern-companies-page';
import { RolePublicGuard } from '@/components/role-public-guard';

export default function CompaniesPage() {
  return (
    <RolePublicGuard>
      <div className="flex min-h-screen flex-col page-shell">
        <MainHeader />
        <main className="flex-1">
          <ModernCompaniesPage />
        </main>
        <ModernFooter />
      </div>
    </RolePublicGuard>
  );
}
