'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Search,
  MapPin,
  Building,
  Clock,
  Bookmark,
  BookmarkCheck,
  Filter,
  X,
  Loader2,
  Star,
  TrendingUp,
  Eye,
  Calendar,
  DollarSign,
  Briefcase,
  Users,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  ExternalLink,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  Globe,
  Mail,
  Phone,
  Heart,
  Share2,
  Award,
  PhilippinePeso
} from 'lucide-react';
import { getUploadUrl } from '@/lib/media-url';
import {
  jobAPI,
  categoryAPI,
  authAPI,
  applicationAPI,
  documentAPI
} from '@/lib/api-service';
// import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
// import { useInView } from 'react-intersection-observer';
import { toast } from 'sonner';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  PaginationControls,
  PAGE_SIZE
} from '@/components/pagination-controls';

interface Job {
  _id: string;
  title: string;
  companyId?: {
    _id: string;
    name: string;
    logo?: string;
    isGovernment?: boolean;
  };
  location: string;
  employmentType: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  salaryPeriod?: string;
  description: string;
  postedDate: string;
  allowsRemote?: boolean;
  isFeatured?: boolean;
  isUrgent?: boolean;
  categoryId?: {
    _id: string;
    name: string;
  };
  experienceLevel?: string;
  skills?: string[];
  requirements?: string;
  eligibility?: string[];
  applicationCount?: number;
  status: string;
  matchScore?: number;
  algorithmicScore?: number;
  aiScore?: number;
  matchReasons?: string[];
  aiInsights?: any;
}

interface FilterState {
  search: string;
  category: string[]; // category ObjectIds — matches job.categoryId
  salaryRange: [number, number];
  experienceLevel: string[]; // schema enums from job posting form
  datePosted: string;
  employmentType: string[];
  location: string;
  allowsRemote: boolean | null;
  sort: string;
}

const EXPERIENCE_LEVELS = [
  { label: 'Entry Level', value: 'Entry Level' },
  { label: 'Junior', value: 'Junior' },
  { label: 'Mid-Level', value: 'Mid-Level' },
  { label: 'Senior', value: 'Senior' },
  { label: 'Expert', value: 'Expert' }
] as const;

const EMPLOYMENT_TYPES = [
  'Full-time',
  'Part-time',
  'Contract',
  'Temporary',
  'Internship'
] as const;

const DEFAULT_FILTERS: FilterState = {
  search: '',
  category: [],
  salaryRange: [0, 200000],
  experienceLevel: [],
  datePosted: 'any',
  employmentType: [],
  location: '',
  allowsRemote: null,
  sort: '-postedDate'
};

const SALARY_MAX = 200000;

export function ModernJobsPage({
  variant = 'public',
  basePath = '/jobs'
}: {
  variant?: 'public' | 'dashboard';
  basePath?: string;
} = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isDashboard = variant === 'dashboard';
  // Apply form stays on public /jobs/:id/apply (RolePublicGuard skips that path).
  const applyBasePath = '/jobs';
  const [jobs, setJobs] = useState<Job[]>([]);
  const [filteredJobs, setFilteredJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageLoading, setPageLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalJobs, setTotalJobs] = useState(0);
  const [categories, setCategories] = useState<any[]>([]);
  const [savedJobs, setSavedJobs] = useState<string[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<Job[]>([]);
  const [recommendedJobs, setRecommendedJobs] = useState<Job[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [showJobDetails, setShowJobDetails] = useState(false);
  const [similarJobs, setSimilarJobs] = useState<Job[]>([]);
  const [loadingSimilar, setLoadingSimilar] = useState(false);
  const [userApplications, setUserApplications] = useState<Set<string>>(
    new Set()
  );
  const [userDocuments, setUserDocuments] = useState<any[]>([]);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [debouncedSalary, setDebouncedSalary] = useState<[number, number]>([
    0, SALARY_MAX
  ]);

  const initialLoadDone = useRef(false);

  const isJobRemote = (job: Job) => !!job.allowsRemote;

  const buildJobQuery = useCallback(
    (pageNum: number) => {
      const companyId = searchParams.get('company');
      const governmentOnly = searchParams.get('government') === 'true';
      const params: Record<string, string | number> = {
        limit: PAGE_SIZE,
        page: pageNum,
        sort: filters.sort || '-postedDate'
      };

      if (companyId) params.companyId = companyId;
      if (governmentOnly) params.government = 'true';
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (filters.category[0]) params.category = filters.category[0];
      if (filters.employmentType.length)
        params.type = filters.employmentType.join(',');
      if (filters.experienceLevel.length)
        params.experienceLevel = filters.experienceLevel.join(',');
      if (filters.location.trim()) params.location = filters.location.trim();
      if (filters.allowsRemote !== null)
        params.allowsRemote = String(filters.allowsRemote);
      if (debouncedSalary[0] > 0) params.salaryMin = debouncedSalary[0];
      if (debouncedSalary[1] < SALARY_MAX) params.salaryMax = debouncedSalary[1];
      if (filters.datePosted && filters.datePosted !== 'any')
        params.postedWithin = filters.datePosted;

      return params;
    },
    [searchParams, filters, debouncedSearch, debouncedSalary]
  );

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(filters.search), 350);
    return () => clearTimeout(t);
  }, [filters.search]);

  // Debounce salary slider
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSalary(filters.salaryRange), 300);
    return () => clearTimeout(t);
  }, [filters.salaryRange]);

  // Load categories + auth extras once; fetch jobs whenever filters change
  useEffect(() => {
    const loadShell = async () => {
      try {
        const categoriesRes = await categoryAPI.getCategories();
        setCategories(
          Array.isArray(categoriesRes)
            ? categoriesRes
            : categoriesRes?.categories || categoriesRes?.data || []
        );

        const saved = JSON.parse(localStorage.getItem('savedJobs') || '[]');
        setSavedJobs(saved);
        const viewed = JSON.parse(
          localStorage.getItem('recentlyViewedJobs') || '[]'
        );
        setRecentlyViewed(viewed.slice(0, 5));

        if (authAPI.isAuthenticated()) {
          const user = authAPI.getCurrentUser();
          const [docsResult, applicationsResult, recommendationsResult] =
            await Promise.allSettled([
              documentAPI.getMyDocuments(),
              user?.id
                ? applicationAPI.getMyApplications()
                : Promise.resolve(null),
              jobAPI.getJobRecommendations({ limit: 3 })
            ]);

          if (docsResult.status === 'fulfilled') {
            setUserDocuments(docsResult.value || []);
          }
          if (
            applicationsResult.status === 'fulfilled' &&
            applicationsResult.value
          ) {
            const appliedJobIds = new Set<string>(
              applicationsResult.value.applications?.map(
                (app: any) => app.jobId._id
              ) || []
            );
            setUserApplications(appliedJobIds);
          }
          if (recommendationsResult.status === 'fulfilled') {
            const recommendations =
              recommendationsResult.value.recommendations ||
              recommendationsResult.value;
            setRecommendedJobs(
              Array.isArray(recommendations)
                ? recommendations.slice(0, 3)
                : []
            );
          }
        }
      } catch (error) {
        console.error('Error loading jobs shell:', error);
      }
    };

    loadShell();
  }, []);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        setLoading(true);
        const params = buildJobQuery(1);
        const jobsRes = await jobAPI.getJobs(params);
        const jobsData = jobsRes.jobs || jobsRes;
        setJobs(jobsData);
        setFilteredJobs(jobsData);
        setPage(1);
        setTotalJobs(jobsRes.total ?? jobsData.length);
        setTotalPages(
          Math.max(
            1,
            Number(jobsRes.totalPages) ||
              Math.ceil((jobsRes.total ?? jobsData.length) / PAGE_SIZE) ||
              1
          )
        );

        if (!initialLoadDone.current) {
          initialLoadDone.current = true;
          const companyId = searchParams.get('company');
          const governmentOnly = searchParams.get('government') === 'true';
          if (companyId) {
            const companyName =
              jobsData.length > 0
                ? jobsData[0].companyId?.name
                : 'this company';
            toast.success(`Showing jobs from ${companyName}`);
          } else if (governmentOnly) {
            toast.success('Showing government jobs');
          }
        }

        if (
          !authAPI.isAuthenticated() &&
          recommendedJobs.length === 0 &&
          jobsData.length > 0
        ) {
          setRecommendedJobs(jobsData.slice(0, 3));
        }
      } catch (error) {
        console.error('Error loading jobs:', error);
        toast.error('Failed to load jobs');
      } finally {
        setLoading(false);
      }
    };

    fetchJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildJobQuery, searchParams]);

  const goToPage = async (nextPage: number) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return;

    try {
      setPageLoading(true);
      const jobsRes = await jobAPI.getJobs(buildJobQuery(nextPage));
      const jobsData = jobsRes.jobs || jobsRes;
      setJobs(jobsData);
      setFilteredJobs(jobsData);
      setPage(nextPage);
      setTotalJobs(jobsRes.total ?? jobsData.length);
      setTotalPages(
        Math.max(
          1,
          Number(jobsRes.totalPages) ||
            Math.ceil((jobsRes.total ?? jobsData.length) / PAGE_SIZE) ||
            1
        )
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      console.error('Error loading jobs page:', error);
      toast.error('Failed to load jobs');
    } finally {
      setPageLoading(false);
    }
  };

  const handleSaveJob = (jobId: string) => {
    const newSavedJobs = savedJobs.includes(jobId)
      ? savedJobs.filter(id => id !== jobId)
      : [...savedJobs, jobId];

    setSavedJobs(newSavedJobs);
    localStorage.setItem('savedJobs', JSON.stringify(newSavedJobs));

    toast.success(
      savedJobs.includes(jobId)
        ? 'Job removed from saved'
        : 'Job saved successfully'
    );
  };

  const handleViewJob = (job: Job) => {
    const viewed = JSON.parse(
      localStorage.getItem('recentlyViewedJobs') || '[]'
    );
    const updated = [
      job,
      ...viewed.filter((j: Job) => j._id !== job._id)
    ].slice(0, 10);
    setRecentlyViewed(updated.slice(0, 5));
    localStorage.setItem('recentlyViewedJobs', JSON.stringify(updated));
  };

  const handleJobClick = async (job: Job) => {
    handleViewJob(job);

    if (isDashboard) {
      router.push(`/jobs/${job._id}`);
      return;
    }

    setSelectedJob(job);
    setShowJobDetails(true);

    // Load similar jobs
    setLoadingSimilar(true);
    try {
      const similarRes = await jobAPI.getJobs({
        limit: 6,
        ...(job.categoryId?._id && { category: job.categoryId._id }),
        search: job.title.split(' ')[0]
      });
      const similar = similarRes.jobs || similarRes;
      setSimilarJobs(similar.filter((j: Job) => j._id !== job._id).slice(0, 5));
    } catch (error) {
      console.error('Error loading similar jobs:', error);
      setSimilarJobs([]);
    } finally {
      setLoadingSimilar(false);
    }
  };

  const closeJobDetails = () => {
    setShowJobDetails(false);
    setSelectedJob(null);
    setSimilarJobs([]);
  };

  const handleApplyNow = async (job: Job) => {
    // Check if already applied
    if (userApplications.has(job._id)) {
      toast.error('You have already applied for this position');
      return;
    }

    // Check if user is authenticated
    if (!authAPI.isAuthenticated()) {
      toast.error('Please login to apply for this job');
      router.push(
        `/login?redirect=${encodeURIComponent(`${applyBasePath}/${job._id}/apply`)}`
      );
      return;
    }

    // Check if required documents are uploaded
    const isGovernmentJob =
      job.companyId?.isGovernment ||
      job.categoryId?.name?.toLowerCase().includes('government') ||
      false;
    const hasPDS = userDocuments.some(
      doc => doc.type === 'pds'
    );
    const hasResume = userDocuments.some(
      doc => doc.type === 'resume' || doc.type === 'cv'
    );

    if (isGovernmentJob && !hasPDS) {
      toast.error(
        'Government jobs require a PDS (Personal Data Sheet). Please upload your PDS first.',
        {
          action: {
            label: 'Upload PDS',
            onClick: () => router.push('/dashboard/applicant/profile?manageDocs=1')
          },
          duration: 6000
        }
      );
      return;
    }

    if (!isGovernmentJob && !hasResume) {
      toast.error(
        'This job requires a Resume/CV. Please upload your resume first.',
        {
          action: {
            label: 'Upload Resume',
            onClick: () => router.push('/dashboard/applicant/profile?manageDocs=1')
          },
          duration: 6000
        }
      );
      return;
    }

    // All checks passed, proceed to application
    closeJobDetails();
    router.push(`${applyBasePath}/${job._id}/apply`);
  };

  const isJobApplied = (jobId: string) => {
    return userApplications.has(jobId);
  };

  const clearFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setDebouncedSearch('');
    setDebouncedSalary([0, SALARY_MAX]);
  };

  const activeFilterCount = [
    filters.category.length > 0,
    filters.experienceLevel.length > 0,
    filters.employmentType.length > 0,
    filters.allowsRemote !== null,
    filters.datePosted !== 'any',
    filters.location.trim().length > 0,
    debouncedSalary[0] > 0 || debouncedSalary[1] < SALARY_MAX,
    debouncedSearch.trim().length > 0
  ].filter(Boolean).length;

  const formatSalary = (job: Job) => {
    const min = job.salaryMin;
    const max = job.salaryMax;
    if (!min && !max) return 'Salary not specified';
    if (min && max)
      return `₱${min.toLocaleString()} - ₱${max.toLocaleString()}`;
    if (min) return `₱${min.toLocaleString()}+`;
    if (max) return `Up to ₱${max.toLocaleString()}`;
    return 'Salary not specified';
  };

  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor(
      (now.getTime() - date.getTime()) / (1000 * 60 * 60)
    );

    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    const diffInWeeks = Math.floor(diffInDays / 7);
    return `${diffInWeeks}w ago`;
  };

  const isGovernmentJob = (job: Job) =>
    job.companyId?.isGovernment ||
    job.categoryId?.name?.toLowerCase().includes('government') ||
    false;

  return (
    <div
      className={
        isDashboard
          ? 'bg-transparent'
          : 'min-h-[70vh] bg-gradient-to-b from-slate-50 via-background to-background'
      }>
      <div
        className={
          isDashboard
            ? 'w-full'
            : 'w-full px-3 py-6 sm:px-4 md:px-5 md:py-8 lg:px-6'
        }>
        {/* Hero search */}
        <div className={isDashboard ? 'mb-6' : 'mb-8 md:mb-10'}>
          {!isDashboard && (
            <>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-primary">
                Sto. Tomas PESO
              </p>
              <h1 className="font-display mb-2 text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">
                Find Your Dream Job
              </h1>
              <p className="mb-6 max-w-2xl text-base text-muted-foreground md:text-lg">
                Discover opportunities from local employers and government
                offices across Sto. Tomas and beyond.
              </p>
            </>
          )}

          <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm md:p-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Job title, keyword, or company..."
                  value={filters.search}
                  onChange={e =>
                    setFilters(prev => ({ ...prev, search: e.target.value }))
                  }
                  className="h-12 rounded-xl border-border/50 bg-muted/40 pl-10 text-base"
                />
              </div>
              <div className="relative md:w-56">
                <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Location"
                  value={filters.location}
                  onChange={e =>
                    setFilters(prev => ({ ...prev, location: e.target.value }))
                  }
                  className="h-12 rounded-xl border-border/50 bg-muted/40 pl-10"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                className="h-12 gap-2 rounded-xl lg:hidden"
                onClick={() => setShowFilters(v => !v)}>
                <Filter className="h-4 w-4" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                    {activeFilterCount}
                  </span>
                )}
              </Button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">
                  Job Category
                </Label>
                <Select
                  value={filters.category[0] || 'all'}
                  onValueChange={value =>
                    setFilters(prev => ({
                      ...prev,
                      category: value === 'all' ? [] : [value]
                    }))
                  }>
                  <SelectTrigger className="h-11 rounded-xl border-border/50 bg-muted/40">
                    <SelectValue placeholder="All categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All categories</SelectItem>
                    {categories.map(category => (
                      <SelectItem key={category._id} value={category._id}>
                        {category.name}
                        {typeof category.count === 'number'
                          ? ` (${category.count})`
                          : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">
                  Salary Range: ₱{filters.salaryRange[0].toLocaleString()} – ₱
                  {filters.salaryRange[1].toLocaleString()}
                  {filters.salaryRange[1] >= SALARY_MAX ? '+' : ''}
                </Label>
                <Slider
                  value={filters.salaryRange}
                  onValueChange={value =>
                    setFilters(prev => ({
                      ...prev,
                      salaryRange: value as [number, number]
                    }))
                  }
                  max={SALARY_MAX}
                  min={0}
                  step={5000}
                  className="w-full pt-3"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-8 lg:flex-row">
          {/* Filters */}
          <aside
            className={`${
              showFilters ? 'block' : 'hidden'
            } lg:block lg:w-72 xl:w-80 lg:sticky lg:top-20 lg:self-start`}>
            <div className="space-y-6 rounded-2xl border border-border/60 bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-foreground">
                  Filters
                </h3>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-xs font-semibold text-primary hover:underline">
                    Clear all
                  </button>
                )}
              </div>

              <div className="space-y-3">
                <Label className="text-sm font-semibold text-foreground">
                  Experience Level
                </Label>
                <div className="space-y-2.5">
                  {EXPERIENCE_LEVELS.map(({ label, value }) => (
                    <div key={value} className="flex items-center space-x-2.5">
                      <Checkbox
                        id={`exp-${value}`}
                        checked={filters.experienceLevel.includes(value)}
                        onCheckedChange={checked => {
                          if (checked) {
                            setFilters(prev => ({
                              ...prev,
                              experienceLevel: [...prev.experienceLevel, value]
                            }));
                          } else {
                            setFilters(prev => ({
                              ...prev,
                              experienceLevel: prev.experienceLevel.filter(
                                l => l !== value
                              )
                            }));
                          }
                        }}
                      />
                      <Label
                        htmlFor={`exp-${value}`}
                        className="cursor-pointer text-sm font-normal text-muted-foreground">
                        {label}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <hr className="border-border/70" />

              <div className="space-y-3">
                <Label className="text-sm font-semibold text-foreground">
                  Date Posted
                </Label>
                <RadioGroup
                  value={filters.datePosted || 'any'}
                  onValueChange={value =>
                    setFilters(prev => ({
                      ...prev,
                      datePosted: value
                    }))
                  }
                  className="space-y-2.5">
                  {[
                    { label: 'Any time', value: 'any' },
                    { label: 'Today', value: 'today' },
                    { label: 'This week', value: 'week' },
                    { label: 'This month', value: 'month' }
                  ].map(option => (
                    <div
                      key={option.value}
                      className="flex items-center space-x-2.5">
                      <RadioGroupItem
                        value={option.value}
                        id={`date-${option.value}`}
                      />
                      <Label
                        htmlFor={`date-${option.value}`}
                        className="cursor-pointer text-sm font-normal text-muted-foreground">
                        {option.label}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>

              <hr className="border-border/70" />

              <div className="space-y-3">
                <Label className="text-sm font-semibold text-foreground">
                  Employment Type
                </Label>
                <div className="space-y-2.5">
                  {EMPLOYMENT_TYPES.map(type => (
                    <div key={type} className="flex items-center space-x-2.5">
                      <Checkbox
                        id={`type-${type}`}
                        checked={filters.employmentType.includes(type)}
                        onCheckedChange={checked => {
                          if (checked) {
                            setFilters(prev => ({
                              ...prev,
                              employmentType: [...prev.employmentType, type]
                            }));
                          } else {
                            setFilters(prev => ({
                              ...prev,
                              employmentType: prev.employmentType.filter(
                                t => t !== type
                              )
                            }));
                          }
                        }}
                      />
                      <Label
                        htmlFor={`type-${type}`}
                        className="cursor-pointer text-sm font-normal text-muted-foreground">
                        {type}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <hr className="border-border/70" />

              <div className="space-y-3">
                <Label className="text-sm font-semibold text-foreground">
                  Remote Work
                </Label>
                <RadioGroup
                  value={
                    filters.allowsRemote === null
                      ? 'any'
                      : String(filters.allowsRemote)
                  }
                  onValueChange={value =>
                    setFilters(prev => ({
                      ...prev,
                      allowsRemote:
                        value === 'any' ? null : value === 'true'
                    }))
                  }
                  className="space-y-2.5">
                  {[
                    { label: 'Any', value: 'any' },
                    { label: 'Remote only', value: 'true' },
                    { label: 'On-site only', value: 'false' }
                  ].map(option => (
                    <div
                      key={option.value}
                      className="flex items-center space-x-2.5">
                      <RadioGroupItem
                        value={option.value}
                        id={`remote-${option.value}`}
                      />
                      <Label
                        htmlFor={`remote-${option.value}`}
                        className="cursor-pointer text-sm font-normal text-muted-foreground">
                        {option.label}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            </div>
          </aside>

          {/* Results */}
          <div className="min-w-0 flex-1">
            {recommendedJobs.length > 0 && (
              <div className="mb-8">
                <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-foreground">
                  <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                  Recommended for You
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {recommendedJobs.map(job => (
                    <button
                      key={job._id}
                      type="button"
                      onClick={() => handleJobClick(job)}
                      className="group flex items-center gap-3 rounded-xl border border-border/60 bg-card p-4 text-left shadow-sm transition hover:border-primary/40 hover:shadow-md">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                        {job.companyId?.logo ? (
                          <img
                            src={getUploadUrl(job.companyId.logo)}
                            alt={job.companyId.name}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <Building className="h-5 w-5 text-muted-foreground" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                          {job.title}
                        </h4>
                        <p className="truncate text-xs text-muted-foreground">
                          {job.companyId?.name}
                        </p>
                      </div>
                      {typeof job.matchScore === 'number' && (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-900 text-teal-200">
                          <span className="text-[10px] font-bold">
                            {Math.round(job.matchScore)}%
                          </span>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-foreground">
                  {searchParams.get('company') ? 'Company Jobs' : 'All Jobs'}
                  <span className="ml-2 text-base font-semibold text-muted-foreground">
                    ({totalJobs.toLocaleString()})
                  </span>
                </h2>
                {searchParams.get('company') && jobs.length > 0 && (
                  <p className="text-sm text-primary">
                    Showing jobs from {jobs[0].companyId?.name}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Select
                  value={filters.sort}
                  onValueChange={value =>
                    setFilters(prev => ({ ...prev, sort: value }))
                  }>
                  <SelectTrigger className="h-9 w-[200px] rounded-lg border-border/50 bg-card text-sm">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="-postedDate">Newest first</SelectItem>
                    <SelectItem value="postedDate">Oldest first</SelectItem>
                    <SelectItem value="-salaryMax">
                      Salary (high to low)
                    </SelectItem>
                    <SelectItem value="salaryMin">
                      Salary (low to high)
                    </SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-lg"
                  onClick={() => {
                    setLoading(true);
                    jobAPI
                      .getJobs(buildJobQuery(page))
                      .then(jobsRes => {
                        const jobsData = jobsRes.jobs || jobsRes;
                        setJobs(jobsData);
                        setFilteredJobs(jobsData);
                        setTotalJobs(jobsRes.total ?? jobsData.length);
                        setTotalPages(
                          Math.max(
                            1,
                            Number(jobsRes.totalPages) ||
                              Math.ceil(
                                (jobsRes.total ?? jobsData.length) / PAGE_SIZE
                              ) ||
                              1
                          )
                        );
                      })
                      .catch(() => toast.error('Failed to refresh jobs'))
                      .finally(() => setLoading(false));
                  }}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-44 animate-pulse rounded-2xl bg-muted/70"
                  />
                ))}
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card py-16 text-center">
                <Briefcase className="mb-4 h-12 w-12 text-muted-foreground/40" />
                <h3 className="mb-2 text-lg font-semibold text-foreground">
                  No jobs found
                </h3>
                <p className="mb-4 max-w-sm text-sm text-muted-foreground">
                  Try adjusting your filters or search terms. New postings appear
                  here as employers publish them.
                </p>
                <Button onClick={clearFilters} variant="outline" size="sm">
                  Clear Filters
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <AnimatePresence>
                  {filteredJobs.map((job, index) => (
                    <motion.article
                      key={job._id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.2) }}
                      className={`group overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm transition hover:border-primary/30 hover:shadow-md ${
                        job.isFeatured ? 'border-l-4 border-l-primary' : ''
                      }`}>
                      <div className="p-5 md:p-6">
                        <div className="flex items-start gap-4">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/50 bg-muted">
                            {job.companyId?.logo ? (
                              <img
                                src={getUploadUrl(job.companyId.logo)}
                                alt={job.companyId.name}
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <Building className="h-6 w-6 text-muted-foreground" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <h3 className="font-display text-base font-bold text-foreground transition-colors group-hover:text-primary md:text-lg">
                                  {job.title}
                                </h3>
                                <p className="text-sm text-muted-foreground">
                                  {job.companyId?.name}
                                  {job.experienceLevel
                                    ? ` · ${job.experienceLevel}`
                                    : ''}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {isJobApplied(job._id) && (
                                  <Badge className="bg-secondary text-secondary-foreground text-[10px] uppercase tracking-wide">
                                    Applied
                                  </Badge>
                                )}
                                {isGovernmentJob(job) && (
                                  <Badge className="bg-teal-900 text-teal-100 text-[10px] uppercase tracking-wide">
                                    Government
                                  </Badge>
                                )}
                                {job.isUrgent && (
                                  <Badge
                                    variant="destructive"
                                    className="text-[10px] uppercase tracking-wide">
                                    Urgent
                                  </Badge>
                                )}
                                {job.isFeatured && (
                                  <Badge className="bg-primary text-primary-foreground text-[10px] uppercase tracking-wide">
                                    Featured
                                  </Badge>
                                )}
                                {isJobRemote(job) && (
                                  <Badge
                                    variant="outline"
                                    className="text-[10px] uppercase tracking-wide">
                                    Remote
                                  </Badge>
                                )}
                              </div>
                            </div>

                            <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5" />
                                {job.location}
                              </span>
                              <span className="flex items-center gap-1">
                                <Briefcase className="h-3.5 w-3.5" />
                                {job.employmentType}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5" />
                                {getTimeAgo(job.postedDate)}
                              </span>
                              <span className="flex items-center gap-1 font-semibold text-primary">
                                <PhilippinePeso className="h-3.5 w-3.5" />
                                {formatSalary(job)}
                              </span>
                            </div>

                            <p className="mb-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                              {job.description}
                            </p>

                            {(job.skills?.length || job.categoryId?.name) && (
                              <div className="flex flex-wrap gap-1.5">
                                {job.categoryId?.name && (
                                  <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                                    {job.categoryId.name}
                                  </span>
                                )}
                                {job.skills?.slice(0, 4).map((skill, idx) => (
                                  <span
                                    key={idx}
                                    className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                                    {skill}
                                  </span>
                                ))}
                                {(job.skills?.length || 0) > 4 && (
                                  <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                                    +{(job.skills?.length || 0) - 4}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end border-t border-border/50 px-5 py-3 md:px-6">
                        <Button
                          size="sm"
                          variant={
                            isJobApplied(job._id) ? 'outline' : 'default'
                          }
                          className="rounded-lg px-5"
                          onClick={() => handleJobClick(job)}>
                          {isJobApplied(job._id)
                            ? 'View Application'
                            : 'View Details'}
                        </Button>
                      </div>
                    </motion.article>
                  ))}
                </AnimatePresence>

                <PaginationControls
                  page={page}
                  totalPages={totalPages}
                  onPageChange={goToPage}
                  loading={pageLoading}
                  className="mt-6"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Job Details Modal */}
      <AnimatePresence>
        {showJobDetails && selectedJob && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
            onClick={closeJobDetails}>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.2 }}
              onClick={e => e.stopPropagation()}
              className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-border/60 bg-card shadow-2xl sm:rounded-2xl">
              {/* Compact header */}
              <div className="shrink-0 border-b border-border/60 px-5 pb-5 pt-5 sm:px-7">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-muted">
                      {selectedJob.companyId?.logo ? (
                        <img
                          src={getUploadUrl(selectedJob.companyId.logo)}
                          alt={selectedJob.companyId.name}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <Building className="h-6 w-6 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <h1 className="font-display text-xl font-bold leading-snug tracking-tight text-foreground sm:text-2xl">
                        {selectedJob.title}
                      </h1>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {selectedJob.companyId?.name}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={closeJobDetails}
                    className="h-9 w-9 shrink-0 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
                    <X className="h-5 w-5" />
                  </Button>
                </div>

                {/* Key facts — balanced chips, no loud banner */}
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary">
                    <PhilippinePeso className="h-3.5 w-3.5" />
                    {formatSalary(selectedJob)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" />
                    {selectedJob.location}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm text-muted-foreground">
                    <Briefcase className="h-3.5 w-3.5" />
                    {selectedJob.employmentType}
                  </span>
                  {selectedJob.experienceLevel && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm text-muted-foreground">
                      <Users className="h-3.5 w-3.5" />
                      {selectedJob.experienceLevel}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    {getTimeAgo(selectedJob.postedDate)}
                  </span>
                  {selectedJob.allowsRemote && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm text-muted-foreground">
                      <Globe className="h-3.5 w-3.5" />
                      Remote
                    </span>
                  )}
                  {isGovernmentJob(selectedJob) && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-900/10 px-3 py-1.5 text-sm font-medium text-teal-800">
                      Government
                    </span>
                  )}
                  {typeof selectedJob.matchScore === 'number' && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-sm font-medium text-amber-800">
                      {Math.round(selectedJob.matchScore)}% match
                    </span>
                  )}
                  {isJobApplied(selectedJob._id) && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-700">
                      Applied
                    </span>
                  )}
                </div>
              </div>

              {/* Scrollable body */}
              <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">
                <div className="space-y-8">
                  <section>
                    <h2 className="mb-2.5 font-display text-sm font-bold uppercase tracking-[0.08em] text-muted-foreground">
                      Job Description
                    </h2>
                    <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-foreground/85">
                      {selectedJob.description}
                    </p>
                  </section>

                  {selectedJob.requirements && (
                    <section>
                      <h2 className="mb-2.5 font-display text-sm font-bold uppercase tracking-[0.08em] text-muted-foreground">
                        Requirements
                      </h2>
                      <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-foreground/85">
                        {selectedJob.requirements}
                      </p>
                    </section>
                  )}

                  {selectedJob.skills && selectedJob.skills.length > 0 && (
                    <section>
                      <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-[0.08em] text-muted-foreground">
                        Skills
                      </h2>
                      <div className="flex flex-wrap gap-2">
                        {selectedJob.skills.map((skill, idx) => (
                          <span
                            key={idx}
                            className="rounded-full bg-muted px-3 py-1.5 text-sm text-foreground/80">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </section>
                  )}

                  {isGovernmentJob(selectedJob) && (
                      <section className="rounded-xl border border-border/60 bg-muted/40 p-4">
                        <div className="mb-2 flex items-center gap-2">
                          <Award className="h-4 w-4 text-primary" />
                          <h2 className="font-display text-sm font-bold text-foreground">
                            Civil Service Eligibility
                          </h2>
                        </div>
                        {selectedJob.eligibility &&
                        selectedJob.eligibility.length > 0 ? (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {selectedJob.eligibility.map((item, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 text-sm text-foreground/80 ring-1 ring-border/60">
                                <CheckCircle className="h-3 w-3 text-primary" />
                                {item}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm leading-relaxed text-muted-foreground">
                            Government roles may require valid Civil Service
                            eligibility. Requirements are verified during
                            application.
                          </p>
                        )}
                      </section>
                    )}

                  {selectedJob.companyId?._id && (
                    <section className="flex flex-col gap-3 rounded-xl border border-border/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <h2 className="font-display text-sm font-bold text-foreground">
                          {selectedJob.companyId.name}
                        </h2>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          View more openings from this employer
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="shrink-0 rounded-lg"
                        onClick={() => {
                          closeJobDetails();
                          router.push(
                            `${basePath}?company=${selectedJob.companyId!._id}`
                          );
                        }}>
                        <ExternalLink className="mr-2 h-3.5 w-3.5" />
                        View company jobs
                      </Button>
                    </section>
                  )}

                  {(loadingSimilar || similarJobs.length > 0) && (
                    <section>
                      <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-[0.08em] text-muted-foreground">
                        Similar Jobs
                      </h2>
                      {loadingSimilar ? (
                        <div className="flex items-center justify-center py-6">
                          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                        </div>
                      ) : (
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {similarJobs.map(job => (
                            <button
                              key={job._id}
                              type="button"
                              className="flex items-start gap-3 rounded-xl border border-border/50 bg-background p-3 text-left transition hover:border-primary/30 hover:bg-muted/40"
                              onClick={() => {
                                setSelectedJob(job);
                                handleViewJob(job);
                              }}>
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                                {job.companyId?.logo ? (
                                  <img
                                    src={getUploadUrl(job.companyId.logo)}
                                    alt={job.companyId.name}
                                    className="h-full w-full object-contain"
                                  />
                                ) : (
                                  <Building className="h-4 w-4 text-muted-foreground" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-foreground">
                                  {job.title}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                  {job.companyId?.name}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </section>
                  )}
                </div>
              </div>

              {/* Footer CTA */}
              <div className="shrink-0 border-t border-border/60 bg-card px-5 py-4 sm:px-7">
                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-center text-sm text-muted-foreground sm:text-left">
                    {selectedJob.categoryId?.name
                      ? selectedJob.categoryId.name
                      : 'Open position'}
                    {selectedJob.isUrgent ? ' · Urgent hire' : ''}
                  </p>
                  <Button
                    size="lg"
                    onClick={() => handleApplyNow(selectedJob)}
                    disabled={isJobApplied(selectedJob._id)}
                    className="h-11 w-full rounded-xl px-8 sm:w-auto">
                    {isJobApplied(selectedJob._id) ? (
                      <>
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Already Applied
                      </>
                    ) : (
                      'Apply Now'
                    )}
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
