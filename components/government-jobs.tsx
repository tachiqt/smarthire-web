import Link from 'next/link';
import { ArrowRight, Bell, Briefcase, Landmark } from 'lucide-react';

export type GovernmentJob = {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  salary: string;
  posted: string;
  logo?: string;
};

type GovernmentJobsProps = {
  jobs: GovernmentJob[];
};

export function GovernmentJobs({ jobs }: GovernmentJobsProps) {
  const isEmpty = jobs.length === 0;

  return (
    <section className="relative border-y border-border/20 bg-muted/40 py-16 md:py-[7.5rem]">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            'radial-gradient(hsl(var(--primary)) 1px, transparent 1px)',
          backgroundSize: '24px 24px'
        }}
      />
      <div className="relative z-10 mx-auto w-full px-3 sm:px-4 md:px-5 lg:px-6">
        <div className={`text-center ${isEmpty ? 'mb-10' : 'mb-16'}`}>
          <span className="label-caps mb-4 inline-block rounded-full bg-primary/10 px-4 py-1.5 tracking-widest text-primary">
            Public service
          </span>
          <h2 className="font-display mb-6 text-4xl font-extrabold tracking-tight text-foreground">
            City government openings
          </h2>
          <p className="mx-auto max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Serve Sto. Tomas through PESO-listed government roles and stable
            public-sector careers.
          </p>
        </div>

        {isEmpty ? (
          <div className="mx-auto mb-4 max-w-2xl rounded-[1.75rem] border border-border/50 bg-card px-8 py-12 text-center shadow-sm md:px-14 md:py-14">
            <div className="relative mx-auto mb-8 w-fit">
              <div className="absolute inset-0 scale-150 rounded-full bg-primary/10 blur-2xl" />
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-primary/15 to-primary/5 text-primary">
                <Landmark className="h-9 w-9" strokeWidth={1.5} />
              </div>
            </div>

            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-border/50 bg-muted/60 px-3 py-1 text-xs font-semibold text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              0 openings listed
            </p>

            <h3 className="font-display mb-3 text-xl font-bold tracking-tight text-foreground md:text-2xl">
              Check back soon for new plantilla roles
            </h3>
            <p className="mx-auto mb-8 max-w-md text-[15px] leading-relaxed text-muted-foreground">
              PESO posts public-sector openings here as soon as they open. Browse
              private jobs now, or sign up so we can alert you first.
            </p>

            <div className="flex w-full flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <Link
                href="/jobs"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-sm font-bold text-primary-foreground shadow-sm shadow-primary/20 transition-all hover:bg-primary/90 hover:shadow-md">
                <Briefcase className="h-4 w-4" />
                Browse all jobs
                <ArrowRight className="h-4 w-4 opacity-80" />
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-border/60 bg-transparent px-5 py-3.5 text-sm font-semibold text-primary transition-colors hover:border-primary/20 hover:bg-primary/5">
                <Bell className="h-4 w-4" />
                Notify me about openings
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-12 grid grid-cols-1 gap-8 md:grid-cols-2">
              {jobs.slice(0, 4).map(job => (
                <article
                  key={job.id}
                  className="group flex flex-col items-start gap-6 rounded-2xl border border-border/40 bg-card p-8 transition-all duration-300 hover:border-primary/30 hover:shadow-xl sm:flex-row">
                  <div className="rounded-2xl bg-primary/5 p-5 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Landmark className="h-9 w-9" />
                  </div>
                  <div className="w-full flex-1">
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <h3 className="font-display text-xl font-semibold text-foreground transition-colors group-hover:text-primary">
                        {job.title}
                      </h3>
                      <span className="shrink-0 rounded-md border border-primary/20 bg-primary/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                        Government
                      </span>
                    </div>
                    <p className="mb-6 text-muted-foreground">{job.department}</p>
                    <div className="mb-8 flex flex-wrap gap-4 rounded-xl border border-border/20 bg-muted/50 p-3 text-sm text-muted-foreground">
                      <span>{job.location}</span>
                      <span className="hidden h-4 w-px bg-border sm:block" />
                      <span>{job.type}</span>
                      <span className="hidden h-4 w-px bg-border sm:block" />
                      <span>{job.salary}</span>
                    </div>
                    <Link
                      href={`/jobs/${job.id}`}
                      className="inline-flex w-full items-center justify-center rounded-xl border border-primary/10 bg-primary/5 py-3 font-bold text-primary transition-all hover:bg-primary hover:text-primary-foreground">
                      View Details
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            <div className="text-center">
              <Link
                href="/jobs?government=true"
                className="inline-flex items-center gap-2 rounded-xl px-6 py-3 font-bold text-primary transition-all hover:gap-3 hover:bg-primary/5">
                View all government jobs
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
