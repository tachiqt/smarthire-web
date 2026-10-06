'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Clock,
  Loader2,
  Route,
  Star,
  AlertCircle,
  PhilippinePeso,
  TrendingUp,
  Users,
  Award,
  BookOpen,
  Compass,
  Briefcase,
  Flag,
  GraduationCap,
  MapPin,
  Trophy
} from 'lucide-react';
import { authAPI, careerPathAPI } from '@/lib/api-service';
import { getDashboardPath } from '@/lib/auth-routing';
import { toast } from 'sonner';

const MONGO_ID = /^[a-f\d]{24}$/i;

function formatSalary(salary: any, level?: string) {
  if (!salary) return 'Salary not specified';
  if (salary.min != null || salary.max != null) {
    if (!salary.min && !salary.max) return 'Salary not specified';
    return `₱ ${(salary.min || 0).toLocaleString()} - ${(
      salary.max ||
      salary.min ||
      0
    ).toLocaleString()}`;
  }
  const byLevel: Record<string, number> = {
    Entry: salary.entry,
    Mid: salary.mid,
    Senior: salary.senior,
    Executive: salary.executive
  };
  const center =
    byLevel[level || 'Mid'] || salary.mid || salary.entry || salary.senior;
  if (!center) return 'Salary not specified';
  return `₱ ${Math.round(center * 0.85).toLocaleString()} - ${Math.round(
    center * 1.25
  ).toLocaleString()}`;
}

function typeLabel(type?: string) {
  switch (type) {
    case 'skill':
      return 'Skill';
    case 'certification':
      return 'Certification';
    case 'experience':
      return 'Experience';
    case 'education':
      return 'Education';
    default:
      return 'Step';
  }
}

function phaseForIndex(index: number) {
  if (index <= 1) return { name: 'Phase 1 · Foundation', tone: 'from-sky-500 to-blue-700' };
  if (index <= 3) return { name: 'Phase 2 · Build & prove', tone: 'from-violet-500 to-indigo-700' };
  if (index <= 5) return { name: 'Phase 3 · Credentials', tone: 'from-amber-500 to-orange-600' };
  return { name: 'Phase 4 · Land the role', tone: 'from-emerald-500 to-teal-700' };
}

function splitResources(resources: any[] = []) {
  const actions: string[] = [];
  const links: string[] = [];
  for (const raw of resources) {
    const r = String(raw || '').trim();
    if (!r) continue;
    if (/^action:\s*/i.test(r)) {
      actions.push(r.replace(/^action:\s*/i, ''));
    } else {
      links.push(r);
    }
  }
  return { actions, links };
}

export default function CareerPathDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === 'string' ? params.id : '';
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [path, setPath] = useState<any>(null);
  const [isStarted, setIsStarted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await careerPathAPI.getCareerPathById(id);
      const next = data.careerPath || data;
      setPath(next);
      setIsStarted(
        !!next.hasStarted ||
          !!next.isActiveForUser ||
          (next.userProgress ?? 0) > 0
      );
    } catch (err: any) {
      setError(
        err?.response?.data?.message || 'Failed to load career path details'
      );
      setPath(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authAPI.isAuthenticated()) {
      router.push('/login');
      return;
    }

    const user = authAPI.getCurrentUser();
    if (!user || user.role !== 'applicant') {
      toast.error('Access denied');
      router.push(getDashboardPath(user?.role));
      return;
    }

    if (!MONGO_ID.test(id)) {
      setError(
        'This career path is not available yet. Go back and click Start so it can be saved.'
      );
      setLoading(false);
      return;
    }

    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, router]);

  const handleStart = async () => {
    if (!MONGO_ID.test(id)) return;
    try {
      setStarting(true);
      const result = await careerPathAPI.startCareerPath(id, path);
      setIsStarted(true);
      toast.success(
        result?.alreadyStarted
          ? 'You are on the roadmap — follow the highlighted stop.'
          : 'Roadmap started — begin at the first stop.'
      );
      await load();
      setIsStarted(true);
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || 'Failed to start career path'
      );
    } finally {
      setStarting(false);
    }
  };

  const handleCompleteMilestone = async (milestoneId: string) => {
    if (!milestoneId) return;
    try {
      setCompletingId(milestoneId);
      await careerPathAPI.completeMilestone(milestoneId);
      toast.success('Stop completed — continue to the next marker');
      await load();
      setIsStarted(true);
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || 'Failed to complete milestone'
      );
    } finally {
      setCompletingId(null);
    }
  };

  const milestones = path?.milestones || [];
  const nextStep = useMemo(() => {
    if (!path) return null;
    if (path.nextStep) return path.nextStep;
    return (path.milestones || []).find((m: any) => !m.isCompleted) || null;
  }, [path]);

  const progress = path?.userProgress ?? path?.progress ?? 0;
  const started = isStarted || progress > 0 || !!path?.hasStarted;
  const doneCount = milestones.filter((m: any) => m.isCompleted).length;

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !path) {
    return (
      <div className="flex flex-col h-full">
        <header className="bg-white/80 backdrop-blur-xl border-b border-white/50 shadow-lg relative z-10">
          <div className="flex h-20 items-center px-6">
            <Button variant="outline" asChild>
              <Link href="/dashboard/applicant/career-path">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Career Paths
              </Link>
            </Button>
          </div>
        </header>
        <main className="flex-1 p-6">
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
              <AlertCircle className="h-10 w-10 text-muted-foreground" />
              <p className="text-muted-foreground">
                {error || 'Career path not found'}
              </p>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <header className="bg-white/80 backdrop-blur-xl border-b border-white/50 shadow-lg relative z-10">
        <div className="flex h-20 items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Button variant="outline" size="sm" asChild className="shrink-0">
              <Link href="/dashboard/applicant/career-path">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Link>
            </Button>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-[hsl(192_72%_22%)] shadow-lg">
              <Route className="h-6 w-6 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-bold text-gray-900 sm:text-3xl">
                {path.title}
              </h1>
              <p className="truncate text-sm text-gray-600">
                Career roadmap ·{' '}
                {[path.category, path.level].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            {typeof path.matchScore === 'number' && (
              <Badge variant="secondary">{path.matchScore}% Match</Badge>
            )}
            {path.isRecommended && (
              <Badge className="bg-yellow-100 text-yellow-800">
                <Star className="mr-1 h-3 w-3" />
                Recommended
              </Badge>
            )}
            {started && (
              <Badge className="bg-green-100 text-green-800">On the road</Badge>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-auto relative z-10">
        <div className="space-y-8 px-6 py-8">
          {/* Journey summary strip */}
          <div className="overflow-hidden rounded-2xl border border-white/60 bg-gradient-to-r from-primary/10 via-white/80 to-[hsl(192_72%_22%)]/10 shadow-lg">
            <div className="grid gap-4 p-6 lg:grid-cols-[1.4fr_1fr]">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-primary">
                  <Compass className="h-5 w-5" />
                  <span className="text-sm font-semibold uppercase tracking-wide">
                    Your journey
                  </span>
                </div>
                <p className="text-lg font-medium text-gray-900">
                  {path.gettingStarted?.summary ||
                    `Follow this roadmap from start to ${path.title}.`}
                </p>
                <p className="text-sm text-muted-foreground">
                  {path.description}
                </p>
                <div className="space-y-2 max-w-xl">
                  <div className="flex justify-between text-sm">
                    <span>Roadmap progress</span>
                    <span className="font-semibold">
                      {progress}% · {doneCount}/{milestones.length || 0} stops
                    </span>
                  </div>
                  <Progress value={progress} className="h-3" />
                </div>
                {!started ? (
                  <Button onClick={handleStart} disabled={starting} size="lg">
                    {starting ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <MapPin className="mr-2 h-4 w-4" />
                    )}
                    Begin roadmap
                  </Button>
                ) : nextStep ? (
                  <div className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground shadow">
                    <Flag className="h-4 w-4" />
                    Current stop: {nextStep.title?.replace(/^Step \d+ — /, '')}
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2 rounded-full bg-green-600 px-4 py-2 text-sm text-white shadow">
                    <Trophy className="h-4 w-4" />
                    Roadmap complete — you reached the goal
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl border bg-white/70 p-3">
                  <Clock className="mb-1 h-4 w-4 text-primary" />
                  <p className="text-xs text-muted-foreground">Duration</p>
                  <p className="font-semibold">
                    {path.estimatedDuration || 12} months
                  </p>
                </div>
                <div className="rounded-xl border bg-white/70 p-3">
                  <PhilippinePeso className="mb-1 h-4 w-4 text-primary" />
                  <p className="text-xs text-muted-foreground">Salary range</p>
                  <p className="font-semibold leading-snug">
                    {formatSalary(path.averageSalary, path.level)}
                  </p>
                </div>
                <div className="rounded-xl border bg-white/70 p-3">
                  <TrendingUp className="mb-1 h-4 w-4 text-primary" />
                  <p className="text-xs text-muted-foreground">Growth</p>
                  <p className="font-semibold">
                    {path.growthPotential ?? 0}% potential
                  </p>
                </div>
                <div className="rounded-xl border bg-white/70 p-3">
                  <Users className="mb-1 h-4 w-4 text-primary" />
                  <p className="text-xs text-muted-foreground">Demand</p>
                  <p className="font-semibold">
                    {path.jobMarketDemand || 'Medium'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-[280px_1fr]">
            {/* Side checklist */}
            <aside className="space-y-4 xl:sticky xl:top-4 xl:self-start">
              {(path.prerequisites?.length > 0 ||
                path.experiencesNeeded?.length > 0) && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <GraduationCap className="h-4 w-4" />
                      Pack for the trip
                    </CardTitle>
                    <CardDescription>
                      Requirements and experiences along the way
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 text-sm">
                    {path.prerequisites?.length > 0 && (
                      <div>
                        <p className="mb-2 font-medium">Prerequisites</p>
                        <ul className="space-y-2 text-muted-foreground">
                          {path.prerequisites.map((p: string, i: number) => (
                            <li key={i} className="flex gap-2">
                              <CheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary/70" />
                              <span>{p}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {path.experiencesNeeded?.length > 0 && (
                      <div>
                        <p className="mb-2 font-medium">Experience to gain</p>
                        <ul className="space-y-2 text-muted-foreground">
                          {path.experiencesNeeded.map(
                            (e: string, i: number) => (
                              <li key={i} className="flex gap-2">
                                <Briefcase className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary/70" />
                                <span>{e}</span>
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {path.skills?.length > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <BookOpen className="h-4 w-4" />
                      Skills on the route
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-wrap gap-2">
                    {path.skills.map((skill: string, i: number) => (
                      <Badge key={i} variant="outline">
                        {skill}
                      </Badge>
                    ))}
                  </CardContent>
                </Card>
              )}

              {path.certifications?.length > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Award className="h-4 w-4" />
                      Cert stops
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-wrap gap-2">
                    {path.certifications.map((cert: string, i: number) => (
                      <Badge key={i} variant="secondary">
                        {cert}
                      </Badge>
                    ))}
                  </CardContent>
                </Card>
              )}
            </aside>

            {/* Visual roadmap */}
            <Card className="overflow-hidden border-0 bg-transparent shadow-none">
              <CardHeader className="px-0 pt-0">
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Route className="h-5 w-5 text-primary" />
                  Career roadmap
                </CardTitle>
                <CardDescription>
                  A guided path with phases and clear actions for each stop.
                  Your current stop stays highlighted until you complete it.
                </CardDescription>
              </CardHeader>
              <CardContent className="px-0">
                {milestones.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No roadmap stops available yet.
                  </p>
                ) : (
                  <div className="relative rounded-3xl border border-slate-200/80 bg-gradient-to-b from-slate-50 via-white to-slate-50 p-4 shadow-inner sm:p-6">
                    {/* START */}
                    <div className="mb-6 flex items-center gap-4">
                      <div className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-[hsl(192_72%_22%)] text-[11px] font-bold uppercase tracking-wider text-white shadow-xl shadow-primary/30">
                        Start
                      </div>
                      <div className="rounded-2xl border border-primary/15 bg-white/90 px-4 py-3 shadow-sm">
                        <p className="font-semibold text-gray-900">
                          Begin your path
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {started
                            ? 'Follow the glowing marker — finish one stop, then unlock the next.'
                            : 'Press Begin roadmap, then work stop by stop in order.'}
                        </p>
                      </div>
                    </div>

                    <ol className="relative ms-5 space-y-0 border-s-[3px] border-dashed border-primary/30 ps-8 sm:ms-7 sm:ps-10">
                      {milestones.map((m: any, index: number) => {
                        const mid = m._id ? String(m._id) : '';
                        const done = !!m.isCompleted;
                        const isNext =
                          !!nextStep &&
                          ((mid && String(nextStep._id) === mid) ||
                            (!mid && nextStep.title === m.title));
                        const nextIndex = milestones.findIndex(
                          (x: any) => !x.isCompleted
                        );
                        const isLocked =
                          started && !done && !isNext && index > nextIndex;
                        const phase = phaseForIndex(index);
                        const showPhase =
                          index === 0 ||
                          phaseForIndex(index).name !==
                            phaseForIndex(index - 1).name;
                        const { actions, links } = splitResources(
                          m.resources || []
                        );
                        const cleanTitle = (m.title || 'Milestone').replace(
                          /^Step\s*\d+\s*[—\-–:]\s*/i,
                          ''
                        );

                        return (
                          <li
                            key={mid || `${m.title}-${index}`}
                            className="relative">
                            {showPhase && (
                              <div className="mb-4 -ms-2 mt-2 flex items-center gap-3 first:mt-0">
                                <span
                                  className={`rounded-full bg-gradient-to-r ${phase.tone} px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white shadow`}>
                                  {phase.name}
                                </span>
                                <span className="h-px flex-1 bg-gradient-to-r from-slate-300 to-transparent" />
                              </div>
                            )}

                            <div className="relative pb-8">
                              <span
                                className={`absolute -start-[2.85rem] top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-white text-sm font-bold shadow-lg sm:-start-[3.15rem] ${
                                  done
                                    ? 'bg-emerald-500 text-white'
                                    : isNext
                                      ? 'animate-pulse bg-primary text-primary-foreground ring-4 ring-primary/25'
                                      : 'bg-slate-300 text-slate-700'
                                }`}>
                                {done ? (
                                  <CheckCircle className="h-5 w-5" />
                                ) : (
                                  m.stepNumber || index + 1
                                )}
                              </span>

                              {done && index < milestones.length - 1 && (
                                <span className="absolute -start-[1.33rem] top-14 h-[calc(100%-2.5rem)] w-[3px] rounded-full bg-emerald-400 sm:-start-[1.48rem]" />
                              )}

                              <div
                                className={`relative overflow-hidden rounded-2xl border bg-white p-5 shadow-sm transition sm:p-6 ${
                                  isNext
                                    ? 'border-primary/40 shadow-lg shadow-primary/10 ring-2 ring-primary/15'
                                    : done
                                      ? 'border-emerald-200 bg-emerald-50/50'
                                      : 'border-slate-200'
                                } ${isLocked ? 'opacity-60' : ''}`}>
                                {isNext && (
                                  <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-sky-400 to-primary" />
                                )}

                                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                                  <div className="min-w-0 flex-1 space-y-3">
                                    <div className="space-y-2">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <MapPin
                                          className={`h-4 w-4 ${
                                            isNext
                                              ? 'text-primary'
                                              : done
                                                ? 'text-emerald-600'
                                                : 'text-muted-foreground'
                                          }`}
                                        />
                                        <h3 className="text-lg font-semibold tracking-tight text-gray-900">
                                          Stop {m.stepNumber || index + 1}:{' '}
                                          {cleanTitle}
                                        </h3>
                                      </div>
                                      <div className="flex flex-wrap gap-2">
                                        <Badge
                                          variant="outline"
                                          className="text-[10px]">
                                          {typeLabel(m.type)}
                                        </Badge>
                                        {isNext && (
                                          <Badge className="bg-primary text-[10px]">
                                            You are here
                                          </Badge>
                                        )}
                                        {done && (
                                          <Badge className="bg-emerald-100 text-emerald-800 text-[10px]">
                                            Cleared
                                          </Badge>
                                        )}
                                        {m.priority === 'High' && !done && (
                                          <Badge
                                            variant="secondary"
                                            className="text-[10px]">
                                            High priority
                                          </Badge>
                                        )}
                                        {m.estimatedTime != null && (
                                          <Badge
                                            variant="outline"
                                            className="gap-1 text-[10px] font-normal">
                                            <Clock className="h-3 w-3" />
                                            {typeof m.estimatedTime === 'number'
                                              ? `${m.estimatedTime} weeks`
                                              : m.estimatedTime}
                                          </Badge>
                                        )}
                                      </div>
                                    </div>

                                    {m.description && (
                                      <p className="text-sm leading-relaxed text-slate-600">
                                        {m.description}
                                      </p>
                                    )}

                                    {actions.length > 0 && (
                                      <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                          Do these to complete this stop
                                        </p>
                                        <ul className="space-y-2">
                                          {actions.map((a, ai) => (
                                            <li
                                              key={ai}
                                              className="flex items-start gap-2 text-sm text-slate-700">
                                              <span
                                                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                                  done
                                                    ? 'border-emerald-500 bg-emerald-500 text-white'
                                                    : 'border-primary/40 bg-white'
                                                }`}>
                                                {done ? (
                                                  <CheckCircle className="h-3 w-3" />
                                                ) : (
                                                  <span className="h-1.5 w-1.5 rounded-full bg-primary/50" />
                                                )}
                                              </span>
                                              <span>{a}</span>
                                            </li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}

                                    {links.length > 0 && (
                                      <div className="flex flex-wrap gap-2">
                                        {links.map((link, li) => (
                                          <span
                                            key={li}
                                            className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-600">
                                            {link}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>

                                  <div className="shrink-0 lg:pt-1">
                                    {done ? (
                                      <div className="flex h-10 items-center gap-1.5 rounded-full bg-emerald-100 px-3 text-sm font-medium text-emerald-800">
                                        <CheckCircle className="h-4 w-4" />
                                        Cleared
                                      </div>
                                    ) : started &&
                                      mid &&
                                      (isNext || !isLocked) ? (
                                      <Button
                                        size="sm"
                                        className={
                                          isNext
                                            ? 'shadow-md shadow-primary/20'
                                            : ''
                                        }
                                        variant={isNext ? 'default' : 'outline'}
                                        disabled={completingId === mid}
                                        onClick={() =>
                                          handleCompleteMilestone(mid)
                                        }>
                                        {completingId === mid ? (
                                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        ) : (
                                          <ArrowRight className="mr-2 h-4 w-4" />
                                        )}
                                        {isNext
                                          ? 'Complete this stop'
                                          : 'Mark complete'}
                                      </Button>
                                    ) : isLocked ? (
                                      <span className="text-xs text-muted-foreground">
                                        Locked — finish previous stop
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ol>

                    {/* FINISH */}
                    <div className="mt-2 flex items-center gap-4">
                      <div
                        className={`relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-xl ${
                          progress >= 100
                            ? 'bg-emerald-600 ring-4 ring-emerald-200'
                            : 'bg-gradient-to-br from-amber-500 to-orange-600 ring-4 ring-amber-200/60'
                        }`}>
                        <Trophy className="h-6 w-6" />
                      </div>
                      <div className="rounded-2xl border border-amber-200/70 bg-amber-50/70 px-4 py-3">
                        <p className="font-semibold text-gray-900">
                          Finish line: {path.title}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {progress >= 100
                            ? 'You cleared every stop — keep applying and leveling up.'
                            : 'Clear each stop in order to reach this career goal.'}
                        </p>
                        {path.relatedJobs?.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {path.relatedJobs
                              .slice(0, 4)
                              .map((job: string, i: number) => (
                                <Badge key={i} variant="secondary">
                                  {job}
                                </Badge>
                              ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {path.careerProgression?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <TrendingUp className="h-4 w-4" />
                  Beyond this roadmap
                </CardTitle>
                <CardDescription>
                  Typical progression after you reach {path.title}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-0 sm:flex-row sm:items-stretch">
                  {path.careerProgression.map((stage: any, i: number) => (
                    <div
                      key={i}
                      className="relative flex flex-1 flex-col border-s-0 border-t border-dashed border-primary/30 p-4 first:border-t-0 sm:border-s sm:border-t-0 sm:first:border-s-0">
                      <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                        {i + 1}
                      </div>
                      <p className="font-medium">
                        {stage.title || `Stage ${i + 1}`}
                      </p>
                      {stage.description && (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {stage.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <div className="flex flex-wrap gap-3">
            <Button variant="outline" asChild>
              <Link href="/dashboard/applicant/jobs">
                <Briefcase className="mr-2 h-4 w-4" />
                Browse matching jobs
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/dashboard/applicant/success-prediction">
                Check success prediction
              </Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
