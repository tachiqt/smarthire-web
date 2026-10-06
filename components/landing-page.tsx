'use client';

import { useEffect, useState } from 'react';
import { MainHeader } from '@/components/main-header';
import { HeroSection } from '@/components/hero-section';
import { GovernmentJobs, GovernmentJob } from '@/components/government-jobs';
import { CtaSection } from '@/components/cta-section';
import { ModernFooter } from '@/components/modern-footer';
import { LandingFeaturedJobs } from '@/components/landing-featured-jobs';
import { LandingBannerCarousel } from '@/components/landing-banner-carousel';
import { jobAPI } from '@/lib/api-service';
import { RolePublicGuard } from '@/components/role-public-guard';

export function LandingPage() {
  const [governmentJobs, setGovernmentJobs] = useState<GovernmentJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const res = await jobAPI.getGovernmentJobs();
        const rawJobs = Array.isArray(res) ? res : res.jobs || [];
        setGovernmentJobs(
          rawJobs.map((job: any) => {
            const salaryMin = job.salaryMin;
            const salaryMax = job.salaryMax;
            const salary =
              salaryMin || salaryMax
                ? `${job.salaryCurrency || 'PHP'} ${[salaryMin, salaryMax]
                    .filter(Boolean)
                    .join(' – ')}`
                : 'Salary not specified';

            return {
              id: job._id || job.id,
              title: job.title,
              department: job.companyId?.name || 'Government',
              location: job.location || 'Sto. Tomas',
              type: job.employmentType || 'Full-time',
              salary,
              posted: job.postedDate
                ? new Date(job.postedDate).toLocaleDateString()
                : 'Recently',
              logo: job.companyId?.logo
            };
          })
        );
      } catch (error) {
        console.error('Error loading government jobs:', error);
        setGovernmentJobs([]);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  return (
    <RolePublicGuard>
      {loading ? (
        <div className="flex min-h-screen items-center justify-center page-shell text-muted-foreground">
          Loading SmartHire Hub…
        </div>
      ) : (
        <div className="flex min-h-screen flex-col page-shell">
          <MainHeader />
          <main className="flex-1">
            <HeroSection categories={[]} />
            <LandingFeaturedJobs />
            <LandingBannerCarousel />
            <GovernmentJobs jobs={governmentJobs} />
            <CtaSection />
          </main>
          <ModernFooter />
        </div>
      )}
    </RolePublicGuard>
  );
}
