'use client';

import Link from 'next/link';
import { ArrowRight, Briefcase, Clock, MapPin } from 'lucide-react';
import { jobAPI } from '@/lib/api-service';
import { useEffect, useState } from 'react';
import { CompanyLogo } from '@/components/company-logo';

type FeaturedJob = {
  id: string;
  title: string;
  company: string;
  logo?: string;
  location: string;
  type: string;
  salary: string;
  posted: string;
  urgent?: boolean;
  remote?: boolean;
};

function formatPosted(date?: string) {
  if (!date) return 'Recently';
  const ms = Date.now() - new Date(date).getTime();
  const hours = Math.floor(ms / (1000 * 60 * 60));
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString();
}

export function LandingFeaturedJobs() {
  const [jobs, setJobs] = useState<FeaturedJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await jobAPI.getJobs({
          limit: 6,
          page: 1,
          sort: '-postedDate'
        });
        const list = (res.jobs || res || []).map((job: any) => ({
          id: job._id || job.id,
          title: job.title,
          company: job.companyId?.name || 'Employer',
          logo: job.companyId?.logo || '',
          location: job.location || 'Sto. Tomas, Batangas',
          type: job.employmentType || 'Full-time',
          salary:
            job.salaryMin || job.salaryMax
              ? `₱${[job.salaryMin, job.salaryMax]
                  .filter(Boolean)
                  .map((n: number) =>
                    n >= 1000 ? `${Math.round(n / 1000)}k` : n
                  )
                  .join(' - ')}`
              : 'Salary TBD',
          posted: formatPosted(job.postedDate),
          urgent: !!job.isUrgent,
          remote: !!(job.allowsRemote || job.isRemote)
        }));
        setJobs(list);
      } catch {
        setJobs([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <section className="section-pad">
      <div className="mb-12 flex flex-col justify-between gap-6 md:mb-16 md:flex-row md:items-end">
        <div className="flex-1">
          <div className="mb-6 flex items-center gap-3">
            <span className="label-caps rounded-full bg-primary/10 px-3 py-1.5 text-[10px] text-primary">
              Latest Opportunities
            </span>
            <div className="hidden h-px flex-1 bg-gradient-to-r from-primary/20 to-transparent md:block" />
          </div>
          <h2 className="font-display mb-6 text-4xl font-extrabold tracking-tight text-foreground md:text-5xl">
            Featured Job Openings
          </h2>
          <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Discover the latest job opportunities from public and private
            employers across the City of Sto. Tomas.
          </p>
        </div>
        <Link
          href="/jobs"
          className="group inline-flex items-center gap-2 rounded-xl border border-transparent px-6 py-3 font-bold text-primary transition-all hover:border-primary/10 hover:bg-primary/5">
          View all listings
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-72 animate-pulse rounded-2xl bg-muted/70"
            />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="rounded-2xl border border-border/40 bg-card px-8 py-16 text-center">
          <Briefcase className="mx-auto mb-4 h-10 w-10 text-muted-foreground" />
          <p className="text-muted-foreground">No job openings available yet.</p>
          <Link
            href="/jobs"
            className="mt-4 inline-flex font-bold text-primary hover:underline">
            Browse jobs
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {jobs.map(job => (
            <article
              key={job.id}
              className="group flex h-full flex-col justify-between rounded-2xl border border-border/40 bg-card p-8 shadow-sm transition-all duration-300 hover:border-primary/20 hover:shadow-xl">
              <div>
                <div className="mb-6 flex items-start justify-between">
                  <CompanyLogo
                    logo={job.logo}
                    name={job.company}
                    className="h-14 w-14 rounded-xl bg-primary/5 transition-all group-hover:scale-105 group-hover:bg-primary/10"
                    fallbackIconClassName="text-primary"
                  />
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold ${
                      job.urgent
                        ? 'border-amber-200 bg-amber-50 text-amber-700'
                        : job.remote
                          ? 'border-teal-200 bg-teal-50 text-teal-700'
                          : 'border-blue-200 bg-blue-50 text-blue-700'
                    }`}>
                    {job.urgent ? 'Urgent' : job.remote ? 'Remote' : job.type}
                  </span>
                </div>
                <h3 className="font-display mb-2 text-xl font-semibold text-foreground transition-colors group-hover:text-primary">
                  {job.title}
                </h3>
                <p className="mb-6 text-muted-foreground">{job.company}</p>
                <div className="mb-8 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-border/30 bg-muted/50 px-3 py-1.5 text-sm text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" />
                    {job.location}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-border/30 bg-muted/50 px-3 py-1.5 text-sm text-muted-foreground">
                    {job.salary}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-border/40 pt-6">
                <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  {job.posted}
                </span>
                <Link
                  href={`/jobs/${job.id}`}
                  className="inline-flex items-center gap-1 font-bold text-primary hover:opacity-80">
                  Apply Now
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
