'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

/** Legacy dashboard job detail URL — redirect to public job page (no dashboard chrome). */
export default function ApplicantDashboardJobDetailRedirect() {
  const { jobId } = useParams();
  const router = useRouter();

  useEffect(() => {
    const id = typeof jobId === 'string' ? jobId : '';
    if (id) {
      router.replace(`/jobs/${id}`);
    } else {
      router.replace('/dashboard/applicant/jobs');
    }
  }, [jobId, router]);

  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  );
}
