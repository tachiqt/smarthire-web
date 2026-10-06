import { JobPostingForm } from '@/components/job-posting-form';
import {
  DashboardShell,
  DashboardPageHeader
} from '@/components/dashboard-shell';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function CreateJobPage() {
  return (
    <DashboardShell>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/admin/jobs">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <DashboardPageHeader
          title="Create Job"
          description="Add a new job posting to the system"
        />
      </div>
      <div className="dashboard-surface p-4 md:p-5">
        <JobPostingForm />
      </div>
    </DashboardShell>
  );
}
