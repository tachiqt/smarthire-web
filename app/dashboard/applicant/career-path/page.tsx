'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Route,
  TrendingUp,
  Target,
  Award,
  BookOpen,
  Briefcase,
  Users,
  Calendar,
  MapPin,
  DollarSign,
  Star,
  ArrowRight,
  CheckCircle,
  Clock,
  Lightbulb,
  BarChart,
  PieChart,
  Activity,
  Zap,
  GraduationCap,
  Building,
  User,
  Eye,
  Download,
  Share2,
  RefreshCw,
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  AlertCircle,
  Upload,
  FileText,
  PhilippinePeso
} from 'lucide-react';
import Link from 'next/link';
import { authAPI, careerPathAPI, documentAPI } from '@/lib/api-service';
import {
  DashboardShell,
  DashboardPageHeader
} from '@/components/dashboard-shell';
import { getDashboardPath } from '@/lib/auth-routing';
import { useToast } from '@/components/ui/use-toast';
import { Loader2 } from 'lucide-react';
import { toast as sonnerToast } from 'sonner';
import {
  useCareerPaths,
  useRefreshCareerPaths
} from '@/lib/hooks/use-applicant-queries';

const MONGO_ID = /^[a-f\d]{24}$/i;
const isDetailNavigable = (id: string) =>
  MONGO_ID.test(id) &&
  !id.startsWith('generated_') &&
  !id.startsWith('basic_');

interface CareerPath {
  _id: string;
  title: string;
  description: string;
  category: string;
  level: 'Entry' | 'Mid' | 'Senior' | 'Executive';
  estimatedDuration: number; // in months
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Expert';
  prerequisites: string[];
  skills: string[];
  certifications: string[];
  averageSalary: {
    min: number;
    max: number;
    currency: string;
  };
  jobMarketDemand: 'Low' | 'Medium' | 'High' | 'Very High';
  growthPotential: number; // percentage
  relatedJobs: string[];
  milestones: CareerMilestone[];
  userProgress: number; // percentage completed
  isRecommended: boolean;
  matchScore: number;
  // New AI-powered fields
  algorithmicScore?: number;
  aiScore?: number;
  aiInsights?: {
    score: number;
    reasons: string[];
    skillGaps: string[];
    learningRecommendations: string[];
    careerProgression: string[];
    strengths: string[];
    concerns: string[];
    marketInsights: {
      demand: string;
      salaryRange: string;
      growthTrend: string;
      remoteOpportunities: string;
    };
  };
}

interface CareerMilestone {
  _id: string;
  title: string;
  description: string;
  type: 'skill' | 'certification' | 'experience' | 'education';
  priority: 'High' | 'Medium' | 'Low';
  estimatedTime: number; // in weeks
  resources: string[];
  isCompleted: boolean;
  completedAt?: string;
}

interface CareerGoal {
  _id: string;
  title: string;
  description: string;
  targetDate: string;
  status: 'Planning' | 'In Progress' | 'Completed' | 'Paused';
  progress: number;
  milestones: string[];
  createdAt: string;
  updatedAt: string;
}

interface CareerInsight {
  type: 'market_trend' | 'skill_gap' | 'salary_insight' | 'growth_opportunity';
  title: string;
  description: string;
  impact: 'High' | 'Medium' | 'Low';
  actionable: boolean;
  recommendation: string;
}

export default function CareerPathPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [user, setUser] = useState<any>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  const [hasRequiredDocuments, setHasRequiredDocuments] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedLevel, setSelectedLevel] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, isFetching, error: queryError } = useCareerPaths(
    { category: selectedCategory, level: selectedLevel },
    !!user
  );
  const refreshCareerPaths = useRefreshCareerPaths();

  const careerPaths = data?.careerPaths || [];
  const userGoals = data?.goals || [];
  const insights = data?.insights || [];
  const loading = isLoading && !data;
  const loadError =
    queryError
      ? (queryError as any)?.response?.data?.message ||
        'Failed to load career paths. Please try again later.'
      : null;

  // Check authentication and documents on component mount
  useEffect(() => {
    const checkAuth = async () => {
      if (!authAPI.isAuthenticated()) {
        router.push('/login');
        return;
      }

      const currentUser = authAPI.getCurrentUser();
      if (currentUser && currentUser.role !== 'applicant') {
        toast({
          title: 'Access Denied',
          description: 'You do not have permission to access this page',
          variant: 'destructive'
        });
        router.push(getDashboardPath('applicant'));
        return;
      }
      setUser(currentUser);

      // Check for uploaded documents
      try {
        const docs = await documentAPI.getMyDocuments();
        setDocuments(docs || []);

        const hasPDS = (docs || []).some((doc: any) => doc.type === 'pds');
        const hasResume = (docs || []).some(
          (doc: any) => doc.type === 'resume'
        );
        const hasRequired = hasPDS || hasResume;

        setHasRequiredDocuments(hasRequired);

        if (!hasRequired) {
          sonnerToast.error(
            'Career path predictions require your PDS or Resume data.',
            {
              action: {
                label: 'Upload Documents',
                onClick: () => router.push('/dashboard/applicant/profile?manageDocs=1')
              },
              duration: 10000
            }
          );
        }
      } catch (error) {
        console.error('Error loading documents:', error);
        setDocuments([]);
        setHasRequiredDocuments(false);
      }
    };

    checkAuth();
  }, [router, toast]);

  // Force-refresh AI career paths (keeps cached data visible until done)
  const loadCareerData = async (forceRefresh = false) => {
    if (!forceRefresh) return;
    setRefreshing(true);
    try {
      const result = await refreshCareerPaths({
        category: selectedCategory,
        level: selectedLevel
      });
      toast({
        title: result?.fromCache
          ? 'Career paths loaded'
          : 'Career paths refreshed',
        description: result?.fromCache
          ? 'Served from cache.'
          : 'Generated fresh recommendations (uses AI quota).'
      });
    } catch (error: any) {
      console.error('Error refreshing career data:', error);
      toast({
        title: 'Unable to refresh career paths',
        description:
          error?.response?.data?.message ||
          'The career path service is unavailable right now.',
        variant: 'destructive'
      });
    } finally {
      setRefreshing(false);
    }
  };

  // Handle starting a career path (persists AI/basic paths on the server)
  const [startingId, setStartingId] = useState<string | null>(null);

  const handleStartCareerPath = async (path: CareerPath) => {
    try {
      setStartingId(path._id);
      const result = await careerPathAPI.startCareerPath(path._id, path);
      const nextId = result?.careerPathId
        ? String(result.careerPathId)
        : null;
      toast({
        title: result?.alreadyStarted
          ? 'Career Path Opened'
          : 'Career Path Started',
        description: result?.alreadyStarted
          ? 'Opening your saved career path…'
          : 'Opening your career path details…',
        variant: 'default'
      });
      if (nextId && MONGO_ID.test(nextId)) {
        // Hard navigate so details always open after Start
        window.location.assign(
          `/dashboard/applicant/career-path/${nextId}`
        );
        return;
      }
      sonnerToast.error('Could not open path details. Please refresh and try again.');
      await loadCareerData(true);
    } catch (error: any) {
      console.error('Error starting career path:', error);
      toast({
        title: 'Error',
        description:
          error?.response?.data?.message || 'Failed to start career path',
        variant: 'destructive'
      });
    } finally {
      setStartingId(null);
    }
  };

  // Handle completing a milestone
  const handleCompleteMilestone = async (milestoneId: string) => {
    try {
      await careerPathAPI.completeMilestone(milestoneId);
      toast({
        title: 'Milestone Completed',
        description: 'Great job! You have completed this milestone.',
        variant: 'default'
      });
      await loadCareerData(true);
    } catch (error) {
      console.error('Error completing milestone:', error);
      toast({
        title: 'Error',
        description: 'Failed to complete milestone',
        variant: 'destructive'
      });
    }
  };

  // Format salary (supports min/max and AI entry/mid/senior shapes)
  const formatSalary = (salary: any, level?: string) => {
    if (!salary) return 'Salary not specified';
    if (salary.min != null || salary.max != null) {
      if (!salary.min && !salary.max) return 'Salary not specified';
      return `₱ ${(salary.min || 0).toLocaleString()} - ${(
        salary.max || salary.min || 0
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
  };

  // Get difficulty color
  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Easy':
        return 'text-green-600 bg-green-100';
      case 'Medium':
        return 'text-blue-600 bg-blue-100';
      case 'Hard':
        return 'text-orange-600 bg-orange-100';
      case 'Expert':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  // Get demand color
  const getDemandColor = (demand: string) => {
    switch (demand) {
      case 'Low':
        return 'text-red-600 bg-red-100';
      case 'Medium':
        return 'text-yellow-600 bg-yellow-100';
      case 'High':
        return 'text-blue-600 bg-blue-100';
      case 'Very High':
        return 'text-green-600 bg-green-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  // Get insight type icon
  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'market_trend':
        return <TrendingUp className="h-5 w-5" />;
      case 'skill_gap':
        return <Target className="h-5 w-5" />;
      case 'salary_insight':
        return <PhilippinePeso className="h-5 w-5" />;
      case 'growth_opportunity':
        return <Zap className="h-5 w-5" />;
      default:
        return <Lightbulb className="h-5 w-5" />;
    }
  };

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              Loading your career path insights…
            </p>
          </div>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <DashboardPageHeader
        title="Career Path"
        description="Discover and plan your professional journey."
      />

      {!hasRequiredDocuments && (
        <div className="dashboard-surface border-orange-200/80 bg-orange-50/50 p-5">
          <div className="mb-2 flex items-center gap-2 text-orange-900">
            <AlertCircle className="h-5 w-5" />
            <h2 className="font-semibold">Documents required</h2>
          </div>
          <p className="mb-4 text-sm leading-relaxed text-orange-900/90">
            Upload a <strong>PDS</strong> or <strong>Resume/CV</strong> so we
            can analyze your skills and recommend career paths.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" asChild>
              <Link href="/dashboard/applicant/profile?manageDocs=1">
                <Upload className="mr-2 h-4 w-4" />
                Upload documents
              </Link>
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link href="/dashboard/applicant/pds-template">
                <FileText className="mr-2 h-4 w-4" />
                Get PDS template
              </Link>
            </Button>
          </div>
        </div>
      )}

      <div className="dashboard-surface space-y-3 p-4 md:p-5">
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            Filter career paths
          </h2>
          <p className="text-sm text-muted-foreground">
            Narrow by category and experience level.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Select
            value={selectedCategory}
            onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-[200px] bg-background">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="Information Technology">IT</SelectItem>
              <SelectItem value="Data Science">Data Science</SelectItem>
              <SelectItem value="Marketing">Marketing</SelectItem>
              <SelectItem value="Finance">Finance</SelectItem>
              <SelectItem value="Healthcare">Healthcare</SelectItem>
            </SelectContent>
          </Select>

          <Select value={selectedLevel} onValueChange={setSelectedLevel}>
            <SelectTrigger className="w-[150px] bg-background">
              <SelectValue placeholder="Level" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Levels</SelectItem>
              <SelectItem value="Entry">Entry</SelectItem>
              <SelectItem value="Mid">Mid</SelectItem>
              <SelectItem value="Senior">Senior</SelectItem>
              <SelectItem value="Executive">Executive</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {loadError ? (
        <div className="dashboard-surface flex flex-col items-center px-6 py-12 text-center">
          <AlertCircle className="mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">{loadError}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => loadCareerData(false)}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Try again
          </Button>
        </div>
      ) : careerPaths.length === 0 ? (
        <div className="dashboard-surface flex flex-col items-center px-6 py-12 text-center">
          <Route className="mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="font-medium text-foreground">No career paths found</p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Upload your PDS or resume for personalized recommendations.
          </p>
          <Button asChild size="sm" className="mt-4">
            <Link href="/dashboard/applicant/profile?manageDocs=1">
              Upload documents
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {careerPaths.map(path => (
            <article
              key={path._id}
              className="dashboard-surface flex flex-col p-4 md:p-5">
              <div className="mb-3 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-display text-base font-semibold tracking-tight text-foreground">
                    {path.title}
                  </h3>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {path.category} · {path.level} Level
                  </p>
                </div>
                {path.isRecommended ? (
                  <Badge className="shrink-0 text-xs bg-amber-50 text-amber-800 border-amber-200">
                    <Star className="mr-1 h-3 w-3" />
                    Recommended
                  </Badge>
                ) : null}
              </div>

              <p className="mb-3 line-clamp-2 text-sm text-muted-foreground">
                {path.description}
              </p>

              <div className="mb-3 flex flex-wrap items-center gap-1.5">
                <Badge
                  className={`text-xs font-semibold ${
                    path.matchScore >= 80
                      ? 'text-green-600 bg-green-100'
                      : path.matchScore >= 60
                        ? 'text-blue-600 bg-blue-100'
                        : path.matchScore >= 40
                          ? 'text-yellow-600 bg-yellow-100'
                          : 'text-red-600 bg-red-100'
                  }`}>
                  {path.matchScore}% Match
                </Badge>
                {path.aiScore ? (
                  <Badge
                    variant="outline"
                    className="text-xs bg-secondary text-primary border-border">
                    <Zap className="mr-1 h-3 w-3" />
                    AI: {path.aiScore}%
                  </Badge>
                ) : null}
                <Badge
                  className={`text-xs ${getDifficultyColor(path.difficulty)}`}>
                  {path.difficulty}
                </Badge>
              </div>

              {path.aiInsights?.reasons?.length ? (
                <ul className="mb-3 space-y-1">
                  {path.aiInsights.reasons.slice(0, 2).map((reason, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-1.5 text-sm text-muted-foreground">
                      <CheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              ) : null}

              <div className="mb-3 grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  {path.estimatedDuration || 12} months
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <TrendingUp className="h-3.5 w-3.5" />
                  {path.growthPotential}% growth
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <PhilippinePeso className="h-3.5 w-3.5" />
                  {formatSalary(path.averageSalary, path.level)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  {path.jobMarketDemand} demand
                </span>
              </div>

              {path.skills?.length ? (
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {path.skills.slice(0, 3).map((skill, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {skill}
                    </Badge>
                  ))}
                  {path.skills.length > 3 ? (
                    <Badge variant="secondary" className="text-xs">
                      +{path.skills.length - 3} more
                    </Badge>
                  ) : null}
                </div>
              ) : null}

              {path.userProgress > 0 ? (
                <div className="mb-3 space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Your progress</span>
                    <span className="font-medium text-foreground">
                      {path.userProgress}%
                    </span>
                  </div>
                  <Progress value={path.userProgress} className="h-2" />
                </div>
              ) : null}

              <div className="mt-auto flex flex-wrap gap-2 border-t border-border/60 pt-3">
                {isDetailNavigable(path._id) ? (
                  <Button variant="outline" size="sm" className="h-9" asChild>
                    <Link
                      href={`/dashboard/applicant/career-path/${path._id}`}>
                      <Eye className="mr-1.5 h-3.5 w-3.5" />
                      View details
                    </Link>
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9"
                    disabled={startingId === path._id}
                    onClick={() => handleStartCareerPath(path)}>
                    {startingId === path._id ? (
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Eye className="mr-1.5 h-3.5 w-3.5" />
                    )}
                    Open details
                  </Button>
                )}
                <Button
                  size="sm"
                  className="h-9"
                  disabled={startingId === path._id}
                  onClick={() => handleStartCareerPath(path)}>
                  {startingId === path._id ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ArrowRight className="mr-1.5 h-3.5 w-3.5" />
                  )}
                  {path.userProgress > 0 ? 'Continue' : 'Start'}
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
