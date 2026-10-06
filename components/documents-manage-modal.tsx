'use client';

import { useEffect, useRef, useState } from 'react';
import { documentAPI } from '@/lib/api-service';
import { getDocumentFileUrl } from '@/lib/media-url';
import { ResumeModal } from '@/components/resume-modal';
import { useRefreshRecommendationsAfterDocuments } from '@/lib/hooks/use-applicant-queries';
import { toast } from 'sonner';
import {
  countAllSkills,
  getSkillsSectionTitle,
  normalizeResumeSkills
} from '@/lib/resume-skills';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import {
  AlertCircle,
  Brain,
  CheckCircle,
  Download,
  Eye,
  FileText,
  Info,
  Lightbulb,
  Loader2,
  RefreshCw,
  Shield,
  Sparkles,
  Target,
  Trash2,
  Upload
} from 'lucide-react';

type DocType = 'pds' | 'resume';

interface DocumentsManageModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documents: any[];
  onDocumentsChange: (documents: any[]) => void;
  /** Optional: when resume ATS updates profile from AI */
  onProfileMaybeUpdated?: () => void;
}

function docId(doc: any) {
  return doc?._id || doc?.id;
}

function formatDate(value?: string) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short'
    });
  } catch {
    return '—';
  }
}

function scoreLabel(score: number) {
  if (score >= 80)
    return { text: 'Strong ATS readiness', color: 'text-emerald-700', bar: 'bg-emerald-500' };
  if (score >= 60)
    return { text: 'Good — improve a few areas', color: 'text-amber-700', bar: 'bg-amber-500' };
  return { text: 'Needs work before applying', color: 'text-red-700', bar: 'bg-red-500' };
}

function isAtsIncomplete(saved: any) {
  if (!saved?.resume) return true;
  const score = saved.metadata?.atsScore || saved.resume?.atsOptimization?.atsScore || 0;
  if (score <= 45) return true;
  if (!(saved.resume?.workExperience || []).length) return true;
  if (/AI optimization was unavailable/i.test(saved.resume?.professionalSummary || ''))
    return true;
  return false;
}

export function DocumentsManageModal({
  open,
  onOpenChange,
  documents,
  onDocumentsChange,
  onProfileMaybeUpdated
}: DocumentsManageModalProps) {
  const refreshRecommendations = useRefreshRecommendationsAfterDocuments();
  const pdsInputRef = useRef<HTMLInputElement>(null);
  const resumeInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState('upload');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({
    active: false,
    label: '',
    percent: 0
  });
  const [draggingType, setDraggingType] = useState<DocType | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    document: any | null;
  }>({ open: false, document: null });

  const [atsLoading, setAtsLoading] = useState(false);
  const [atsBusyLabel, setAtsBusyLabel] = useState('');
  const [atsPreview, setAtsPreview] = useState<{
    resume: any;
    metadata: any;
    sourceDocId: string;
    sourceLabel: string;
  } | null>(null);
  const [resumeModal, setResumeModal] = useState<{
    open: boolean;
    data: any | null;
    metadata: any | null;
    defaultTab?: string;
  }>({ open: false, data: null, metadata: null, defaultTab: 'preview' });

  const pdsDoc = documents.find(d => d.type === 'pds');
  const resumeDoc = documents.find(d => d.type === 'resume');
  const primaryAtsDoc = resumeDoc || pdsDoc;

  const refreshDocuments = async () => {
    const next = await documentAPI.getMyDocuments();
    onDocumentsChange(next || []);
  };

  const wait = (ms: number) =>
    new Promise<void>(resolve => {
      setTimeout(resolve, ms);
    });

  const fetchSavedResumeWithRetry = async (
    id: string,
    onProgress?: (label: string) => void
  ) => {
    const maxAttempts = 40;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const saved = await documentAPI.getSavedResume(id);
      if (saved?.processing) {
        onProgress?.(
          `AI is parsing your resume… (${Math.min(attempt + 1, maxAttempts)}/${maxAttempts})`
        );
        await wait(3000);
        continue;
      }
      if (saved?.resume) return saved;
      onProgress?.('Waiting for ATS analysis…');
      await wait(3000);
    }
    throw new Error(
      'AI parsing is taking longer than expected. Try “Refresh ATS” in a minute.'
    );
  };

  const loadAtsPreview = async (opts?: { forceReprocess?: boolean }) => {
    const target = resumeDoc || pdsDoc;
    if (!target) {
      setAtsPreview(null);
      return;
    }
    const id = docId(target);
    const sourceLabel = resumeDoc ? 'Resume / CV' : 'Personal Data Sheet (PDS)';

    setAtsLoading(true);
    setAtsBusyLabel(
      opts?.forceReprocess
        ? 'Rebuilding ATS resume with AI…'
        : 'Loading ATS analysis…'
    );
    try {
      let saved: any = null;
      if (opts?.forceReprocess && resumeDoc) {
        setAtsBusyLabel('Rebuilding ATS resume with AI…');
        const rebuilt = await documentAPI.reprocessResume(id);
        saved = { resume: rebuilt.resume, metadata: rebuilt.metadata };
        if (rebuilt.profileUpdated) {
          toast.success('Profile updated from AI resume parse.');
          onProfileMaybeUpdated?.();
        }
      } else if (!opts?.forceReprocess) {
        try {
          saved = await fetchSavedResumeWithRetry(id, label =>
            setAtsBusyLabel(label)
          );
        } catch {
          saved = null;
        }
      }

      const needsBuild =
        opts?.forceReprocess && !resumeDoc
          ? true
          : isAtsIncomplete(saved) || !saved?.resume;

      if (needsBuild && !saved?.resume) {
        setAtsBusyLabel(
          resumeDoc
            ? 'Parsing resume and optimizing for ATS…'
            : 'Generating ATS resume from your PDS…'
        );
        if (resumeDoc) {
          const rebuilt = await documentAPI.reprocessResume(id);
          saved = { resume: rebuilt.resume, metadata: rebuilt.metadata };
          if (rebuilt.profileUpdated) {
            toast.success('Profile updated from AI resume parse.');
            onProfileMaybeUpdated?.();
          }
        } else {
          const generated = await documentAPI.generateResume(
            id,
            'General',
            'Professional'
          );
          saved = {
            resume: generated.resume || generated.atsResumeData,
            metadata: generated.metadata
          };
        }
      }

      if (!saved?.resume) {
        throw new Error('No ATS resume data returned');
      }

      setAtsPreview({
        resume: saved.resume,
        metadata: saved.metadata || {},
        sourceDocId: id,
        sourceLabel
      });
    } catch (err: any) {
      console.error('ATS preview failed:', err);
      setAtsPreview(null);
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          'Could not load ATS analysis. Upload a text-based PDF and try again.'
      );
    } finally {
      setAtsLoading(false);
      setAtsBusyLabel('');
    }
  };

  useEffect(() => {
    if (!open) return;
    if (activeTab === 'ats' && (resumeDoc || pdsDoc) && !atsPreview && !atsLoading) {
      loadAtsPreview();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeTab, resumeDoc?._id, resumeDoc?.id, pdsDoc?._id, pdsDoc?.id]);

  useEffect(() => {
    if (!open) {
      setAtsPreview(null);
      setActiveTab('upload');
    }
  }, [open]);

  const handleFileUpload = async (file: File, type: DocType) => {
    if (!file) return;

    setUploading(true);
    setUploadProgress({
      active: true,
      label: 'Uploading file…',
      percent: 5
    });

    try {
      const uploaded = await documentAPI.uploadDocument(file, type, percent => {
        setUploadProgress({
          active: true,
          label:
            percent >= 100 ? 'Parsing document with AI…' : 'Uploading file…',
          percent:
            percent >= 100
              ? 85
              : Math.min(75, Math.max(10, Math.round(percent * 0.75)))
        });
      });

      setUploadProgress({
        active: true,
        label: 'Saving extracted data…',
        percent: 95
      });

      if (type === 'resume' && uploaded?.aiProcessingFailed) {
        toast.error(
          uploaded.aiProcessingError ||
            'Resume saved, but AI processing failed. Try uploading again.',
          { duration: 8000 }
        );
        await refreshDocuments();
      } else {
        onProfileMaybeUpdated?.();

        let successMessage =
          type === 'resume' && uploaded?.aiProcessingPending
            ? 'Resume uploaded — AI is analyzing it (about 1–2 minutes).'
            : type === 'resume' && uploaded?.profileUpdated
              ? 'Resume uploaded — profile updated from AI.'
              : `${type === 'pds' ? 'PDS' : 'Resume'} uploaded successfully!`;

        await refreshDocuments();
        setAtsPreview(null);
        if (type === 'resume' || type === 'pds') {
          setActiveTab('ats');
        }

        const aiOk =
          type === 'resume'
            ? !uploaded?.aiProcessingFailed
            : true;
        if (
          (type === 'resume' || type === 'pds') &&
          aiOk &&
          !uploaded?.aiProcessingPending
        ) {
          try {
            await refreshRecommendations();
            successMessage += ' Job recommendations updated.';
          } catch {
            successMessage +=
              ' Open Recommendations and tap Refresh if matches do not appear yet.';
          }
        } else if (uploaded?.aiProcessingPending) {
          successMessage +=
            ' Open the ATS tab to watch progress, then refresh recommendations.';
        }

        toast.success(successMessage);
      }
    } catch (error: any) {
      const timedOut =
        error?.code === 'ECONNABORTED' ||
        /timeout/i.test(String(error?.message || ''));
      if (timedOut && type === 'resume') {
        await refreshDocuments();
        toast.message(
          'Upload may have succeeded — AI is still parsing. Check the ATS tab in a moment.',
          { duration: 8000 }
        );
      } else {
        toast.error(
          error?.response?.data?.message ||
            `Failed to upload ${type === 'pds' ? 'PDS' : 'Resume'}`
        );
      }
    } finally {
      setUploading(false);
      setUploadProgress({ active: false, label: '', percent: 0 });
    }
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>, type: DocType) => {
    e.preventDefault();
    setDraggingType(null);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (type === 'pds' && file.type !== 'application/pdf') {
      toast.error('PDS must be a PDF file');
      return;
    }
    handleFileUpload(file, type);
  };

  const onFileInputChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: DocType
  ) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file, type);
    e.target.value = '';
  };

  const handleDelete = async () => {
    if (!deleteDialog.document) return;
    try {
      await documentAPI.deleteDocument(docId(deleteDialog.document));
      toast.success('Document deleted successfully');
      await refreshDocuments();
      setAtsPreview(null);
    } catch {
      toast.error('Failed to remove document');
    } finally {
      setDeleteDialog({ open: false, document: null });
    }
  };

  const openFullAtsViewer = (tab: string = 'preview') => {
    if (!atsPreview?.resume) {
      toast.info('Load ATS analysis first');
      return;
    }
    setResumeModal({
      open: true,
      data: atsPreview.resume,
      metadata: atsPreview.metadata,
      defaultTab: tab
    });
  };

  const handleRegenerate = async (industry: string, role: string) => {
    if (!atsPreview?.sourceDocId) return;
    try {
      const result = await documentAPI.generateResume(
        atsPreview.sourceDocId,
        industry,
        role
      );
      const resume = result.resume || result.atsResumeData;
      const metadata = result.metadata;
      setAtsPreview(prev =>
        prev
          ? { ...prev, resume, metadata }
          : null
      );
      setResumeModal({ open: true, data: resume, metadata });
      toast.success('ATS resume regenerated');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to regenerate resume');
    }
  };

  const atsOpt = atsPreview?.resume?.atsOptimization || {};
  const atsScore =
    Number(atsOpt.atsScore ?? atsPreview?.metadata?.atsScore ?? 0) || 0;
  const scoreMeta = scoreLabel(atsScore);
  const keywords: string[] = Array.isArray(atsOpt.industryKeywords)
    ? atsOpt.industryKeywords.filter(Boolean)
    : [];
  const densityRaw = atsOpt.keywordDensity;
  const densityLabel =
    typeof densityRaw === 'string'
      ? densityRaw
      : keywords.length > 8
        ? 'Strong'
        : keywords.length > 3
          ? 'Moderate'
          : 'Low';
  const suggestions: string[] = Array.isArray(atsOpt.suggestions)
    ? atsOpt.suggestions.filter(Boolean)
    : [];
  const resume = atsPreview?.resume;
  const computedTips: { title: string; detail: string; priority: string }[] = [];
  if (resume) {
    if (!(resume.workExperience || []).some((w: any) => (w.achievements || []).length)) {
      computedTips.push({
        priority: 'high',
        title: 'Add measurable achievements',
        detail:
          'Each role should include 3–6 bullets with action + metric (%, time saved, users impacted). ATS parsers index these phrases heavily.'
      });
    }
    if ((resume.professionalSummary || '').length < 80) {
      computedTips.push({
        priority: 'high',
        title: 'Expand professional summary',
        detail:
          'Aim for 3–5 sentences covering target title, core stack, and one concrete outcome so keyword coverage rises.'
      });
    }
    if (keywords.length < 5) {
      computedTips.push({
        priority: 'medium',
        title: 'Increase industry keyword coverage',
        detail:
          'Mirror terms from job posts you want (frameworks, cloud services, methodologies) — exact matches improve ranking.'
      });
    }
    if (!(resume.certifications || []).length) {
      computedTips.push({
        priority: 'low',
        title: 'Include certifications if available',
        detail:
          'Cloud, security, or vendor certs are high-signal keywords and easy for ATS to extract.'
      });
    }
    if (atsScore > 0 && atsScore < 80) {
      computedTips.push({
        priority: 'medium',
        title: 'Push toward 80+ before applying',
        detail:
          'Edit your source PDF, re-upload, then Reprocess so this score recalculates from the updated document.'
      });
    }
  }
  const allTips = [
    ...suggestions.map(s => ({
      priority: 'high',
      title: 'AI recommendation',
      detail: s
    })),
    ...computedTips
  ];
  const sectionStats = resume
    ? (() => {
        const normalized = normalizeResumeSkills(resume) || resume;
        const skillsLabel = getSkillsSectionTitle(normalized);
        return [
        {
          label: 'Work experience',
          count: (resume.workExperience || []).length,
          detail: 'roles with achievements employers & ATS can scan'
        },
        {
          label: 'Education',
          count: (resume.education || []).length,
          detail: 'degrees / schools listed clearly'
        },
        {
          label: 'Core competencies',
          count: (resume.coreCompetencies || []).length,
          detail: 'high-signal skill phrases'
        },
        {
          label: skillsLabel,
          count: countAllSkills(normalized),
          detail: 'profession-relevant skills grouped by category'
        },
        {
          label: 'Certifications',
          count: (resume.certifications || []).length,
          detail: 'credentials with issuer / date when available'
        },
        {
          label: 'Projects',
          count: (resume.projects || []).length,
          detail: 'portfolio proof points'
        }
      ];
      })()
    : [];

  const UploadZone = ({
    type,
    title,
    badge,
    description,
    tips,
    accept,
    inputRef,
    existing
  }: {
    type: DocType;
    title: string;
    badge: string;
    description: string;
    tips: string[];
    accept: string;
    inputRef: React.RefObject<HTMLInputElement | null>;
    existing: any;
  }) => (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-b from-background to-muted/40 shadow-sm">
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border/60 bg-muted/20 px-4 py-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-foreground">{title}</p>
            <Badge variant="secondary" className="text-[10px] font-medium">
              {badge}
            </Badge>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
        {existing ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
            <CheckCircle className="h-3 w-3" />
            Uploaded
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
            <AlertCircle className="h-3 w-3" />
            Required
          </span>
        )}
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
        {existing && (
          <div className="flex shrink-0 items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-emerald-950">
                {existing.title || existing.name || title}
              </p>
              <p className="text-[11px] text-emerald-800/80">
                Uploaded {formatDate(existing.createdAt || existing.uploadedAt)}
              </p>
            </div>
            <div className="flex shrink-0 gap-1">
              <Button size="sm" variant="ghost" asChild title="Download">
                <a
                  href={getDocumentFileUrl(docId(existing))}
                  target="_blank"
                  rel="noopener noreferrer">
                  <Download className="h-4 w-4" />
                </a>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-red-500 hover:text-red-700"
                title="Delete"
                onClick={() =>
                  setDeleteDialog({ open: true, document: existing })
                }>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        <ul className="shrink-0 space-y-1 pl-0.5">
          {tips.map(tip => (
            <li
              key={tip}
              className="flex gap-2 text-[11px] leading-snug text-muted-foreground">
              <Info className="mt-0.5 h-3 w-3 shrink-0 text-primary/70" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>

        <div
          className={`flex min-h-[220px] flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-all ${
            draggingType === type
              ? 'border-primary bg-primary/5 scale-[1.01]'
              : 'border-border/80 bg-background/80 hover:border-primary/50 hover:bg-primary/[0.02]'
          } ${uploading ? 'pointer-events-none opacity-60' : ''}`}
          onDrop={e => onDrop(e, type)}
          onDragOver={e => {
            e.preventDefault();
            setDraggingType(type);
          }}
          onDragLeave={e => {
            e.preventDefault();
            setDraggingType(null);
          }}
          onClick={() => !uploading && inputRef.current?.click()}>
          {uploading && draggingType === type ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">
                {uploadProgress.label || 'Uploading…'}
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                <Upload className="h-6 w-6 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground md:text-base">
                Drag & drop, or{' '}
                <span className="font-semibold text-primary underline underline-offset-2">
                  browse
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                {type === 'pds' ? 'PDF only · max recommended 10MB' : 'PDF, DOC, or DOCX'}
              </p>
            </div>
          )}
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            className="hidden"
            onChange={e => onFileInputChange(e, type)}
          />
        </div>
      </div>
    </div>
  );

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex h-[92vh] max-h-[92vh] w-[96vw] max-w-[96vw] flex-col gap-0 overflow-hidden p-0 sm:rounded-xl lg:max-w-[1400px]">
          <div className="relative overflow-hidden border-b bg-gradient-to-br from-primary/10 via-background to-teal-50/40 px-6 py-5 md:px-8">
            <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-primary/10 blur-2xl" />
            <DialogHeader className="relative max-w-3xl space-y-1.5 text-left">
              <DialogTitle className="flex items-center gap-2.5 text-xl md:text-2xl">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md md:h-10 md:w-10">
                  <FileText className="h-5 w-5" />
                </span>
                Documents & ATS
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed md:text-base">
                Upload your PDS and Resume, then review how Applicant Tracking
                Systems (ATS) will read and score your credentials — keywords,
                sections, and concrete fixes.
              </DialogDescription>
            </DialogHeader>
          </div>

          {uploadProgress.active && (
            <div className="space-y-2 border-b bg-muted/30 px-6 py-3 md:px-8">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {uploadProgress.label}
                </span>
                <span>{uploadProgress.percent}%</span>
              </div>
              <Progress value={uploadProgress.percent} className="h-1.5" />
            </div>
          )}

          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="flex min-h-0 flex-1 flex-col">
            <div className="border-b px-6 pt-3 md:px-8">
              <TabsList className="grid w-full max-w-md grid-cols-2">
                <TabsTrigger value="upload" className="gap-1.5">
                  <Upload className="h-3.5 w-3.5" />
                  Upload
                </TabsTrigger>
                <TabsTrigger value="ats" className="gap-1.5">
                  <Brain className="h-3.5 w-3.5" />
                  ATS Analysis
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-6 py-5 md:px-8 md:py-6">
              <TabsContent
                value="upload"
                className="mt-0 flex min-h-0 flex-1 flex-col gap-5 data-[state=inactive]:hidden">
                <div className="shrink-0 rounded-xl border border-primary/15 bg-primary/[0.04] p-4 text-sm leading-relaxed text-muted-foreground">
                  <p className="mb-1 font-medium text-foreground">
                    Why both documents?
                  </p>
                  Government roles typically require a CSC Personal Data Sheet
                  (PDS). Private employers scan a Resume/CV with ATS software.
                  Upload both so you can apply to either track without switching
                  pages.
                </div>

                <div className="grid min-h-0 flex-1 gap-5 lg:grid-cols-2">
                <UploadZone
                  type="pds"
                  title="Personal Data Sheet (PDS)"
                  badge="Government"
                  description="Official CSC Form 212 used for government and many public-sector applications."
                  tips={[
                    'Use a filled PDF (CS Form 212). Scanned images may parse poorly.',
                    'We can generate an ATS-friendly resume from your PDS data.',
                    'Keep personal info consistent with your profile.'
                  ]}
                  accept="application/pdf"
                  inputRef={pdsInputRef}
                  existing={pdsDoc}
                />
                <UploadZone
                  type="resume"
                  title="Resume / CV"
                  badge="Private sector"
                  description="Your professional CV — preferred by private employers and used for AI profile fill + ATS scoring."
                  tips={[
                    'Prefer a text-based PDF (not a photo of a paper resume).',
                    'AI extracts experience, education, skills, and certifications.',
                    'Higher ATS scores come from clear section headings and keywords.'
                  ]}
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  inputRef={resumeInputRef}
                  existing={resumeDoc}
                />
                </div>
              </TabsContent>

              <TabsContent
                value="ats"
                className="mt-0 min-h-0 flex-1 overflow-y-auto data-[state=inactive]:hidden">
                {!primaryAtsDoc ? (
                  <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed py-12 text-center">
                    <Shield className="h-10 w-10 text-muted-foreground/50" />
                    <div>
                      <p className="font-medium text-foreground">
                        No document to analyze yet
                      </p>
                      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                        Upload a Resume or PDS on the Upload tab, then return
                        here for a detailed ATS score, keyword coverage, and
                        improvement tips.
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setActiveTab('upload')}>
                      Go to Upload
                    </Button>
                  </div>
                ) : atsLoading ? (
                  <div className="flex flex-col items-center gap-3 py-14">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-sm font-medium text-foreground">
                      {atsBusyLabel || 'Analyzing…'}
                    </p>
                    <p className="max-w-xs text-center text-xs text-muted-foreground">
                      We parse your document, structure it for ATS readers, and
                      score completeness + keyword clarity.
                    </p>
                  </div>
                ) : !atsPreview ? (
                  <div className="flex flex-col items-center gap-3 rounded-2xl border py-10 text-center">
                    <Target className="h-9 w-9 text-primary/60" />
                    <p className="text-sm text-muted-foreground">
                      Ready to build your ATS view from{' '}
                      <span className="font-medium text-foreground">
                        {resumeDoc ? 'your Resume' : 'your PDS'}
                      </span>
                      .
                    </p>
                    <Button onClick={() => loadAtsPreview()} className="gap-2">
                      <Sparkles className="h-4 w-4" />
                      Run ATS analysis
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Score hero */}
                    <div className="rounded-2xl border bg-gradient-to-br from-background via-background to-primary/[0.06] p-5 shadow-sm">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            ATS compatibility score
                          </p>
                          <div className="mt-1 flex items-baseline gap-2">
                            <span className="text-4xl font-bold tabular-nums text-foreground">
                              {atsScore}
                            </span>
                            <span className="text-sm text-muted-foreground">
                              / 100
                            </span>
                          </div>
                          <p className={`mt-1 text-sm font-medium ${scoreMeta.color}`}>
                            {scoreMeta.text}
                          </p>
                          <p className="mt-2 max-w-md text-xs leading-relaxed text-muted-foreground">
                            Applicant Tracking Systems parse resumes into
                            structured fields (contact, jobs, education, skills)
                            before a recruiter sees them. This score reflects
                            how complete and keyword-clear your structured data
                            is — not a hiring decision.
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <Badge variant="outline" className="text-[11px]">
                            Source: {atsPreview.sourceLabel}
                          </Badge>
                          {atsPreview.metadata?.generatedAt && (
                            <span className="text-[11px] text-muted-foreground">
                              Analyzed{' '}
                              {formatDate(atsPreview.metadata.generatedAt)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="mt-4">
                        <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className={`h-full rounded-full transition-all ${scoreMeta.bar}`}
                            style={{ width: `${Math.min(100, atsScore)}%` }}
                          />
                        </div>
                        <div className="mt-1.5 flex justify-between text-[10px] text-muted-foreground">
                          <span>0 · Hard to parse</span>
                          <span>60 · Acceptable</span>
                          <span>80+ · Strong</span>
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          className="gap-1.5"
                          onClick={() => openFullAtsViewer('preview')}>
                          <Eye className="h-3.5 w-3.5" />
                          View full ATS resume
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1.5"
                          disabled={atsLoading}
                          onClick={() => loadAtsPreview({ forceReprocess: true })}>
                          <RefreshCw className="h-3.5 w-3.5" />
                          Reprocess with AI
                        </Button>
                      </div>
                    </div>

                    {/* What is ATS */}
                    <div className="rounded-xl border border-border/80 bg-muted/20 p-4">
                      <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                        <Info className="h-4 w-4 text-primary" />
                        How ATS evaluation works here
                      </div>
                      <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-muted-foreground">
                        <li>
                          Your file is parsed into structured sections (summary,
                          experience, education, skills).
                        </li>
                        <li>
                          We rewrite ambiguous phrasing into clear,
                          machine-readable headings and bullet achievements.
                        </li>
                        <li>
                          Keyword density and completeness produce the score
                          below — tips list what to add next.
                        </li>
                      </ol>
                    </div>

                    {/* Keyword density + meta */}
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="rounded-xl border bg-background p-3">
                        <p className="text-[11px] font-medium uppercase text-muted-foreground">
                          Keyword density
                        </p>
                        <p className="mt-1 text-sm font-semibold text-foreground">
                          {densityLabel}
                        </p>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          Balance of role-relevant terms vs fluff
                        </p>
                      </div>
                      <div className="rounded-xl border bg-background p-3">
                        <p className="text-[11px] font-medium uppercase text-muted-foreground">
                          Keywords found
                        </p>
                        <p className="mt-1 text-sm font-semibold text-foreground">
                          {keywords.length ||
                            atsPreview.metadata?.keywordCount ||
                            0}
                        </p>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          Industry / role phrases detected
                        </p>
                      </div>
                      <div className="rounded-xl border bg-background p-3">
                        <p className="text-[11px] font-medium uppercase text-muted-foreground">
                          Optimization
                        </p>
                        <p className="mt-1 text-sm font-semibold text-foreground">
                          {atsPreview.metadata?.optimizationLevel ||
                            resume?.metadata?.optimizationLevel ||
                            (atsPreview.metadata?.atsOptimized
                              ? 'ATS-ready'
                              : 'Standard')}
                        </p>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {atsPreview.metadata?.sourceType === 'uploaded_resume' ||
                          resume?.metadata?.sourceType === 'uploaded_resume'
                            ? 'From uploaded resume'
                            : 'From PDS / AI generation'}
                        </p>
                      </div>
                    </div>

                    {/* Section completeness */}
                    <div>
                      <p className="mb-2 text-sm font-semibold text-foreground">
                        Parsed section completeness
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {sectionStats.map(s => (
                          <div
                            key={s.label}
                            className="flex items-start gap-3 rounded-xl border bg-background px-3 py-2.5">
                            <div
                              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                                s.count > 0
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}>
                              {s.count}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-foreground">
                                {s.label}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {s.detail}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Keywords */}
                    <div>
                      <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
                        <Target className="h-4 w-4 text-primary" />
                        Industry & role keywords
                      </p>
                      {keywords.length ? (
                        <div className="flex flex-wrap gap-1.5">
                          {keywords.map(k => (
                            <Badge
                              key={k}
                              variant="secondary"
                              className="font-normal">
                              {k}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <p className="rounded-lg border border-dashed px-3 py-4 text-xs text-muted-foreground">
                          No industry keywords were extracted yet. Add role
                          titles, tools, and domain terms to your resume, then
                          reprocess.
                        </p>
                      )}
                    </div>

                    {/* Suggestions */}
                    <div>
                      <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
                        <Lightbulb className="h-4 w-4 text-amber-500" />
                        Improvement suggestions
                      </p>
                      {allTips.length ? (
                        <ul className="space-y-2">
                          {allTips.map((tip, i) => (
                            <li
                              key={i}
                              className={`rounded-xl border px-3 py-2.5 text-xs leading-relaxed ${
                                tip.priority === 'high'
                                  ? 'border-red-200/70 bg-red-50/60 text-red-950'
                                  : tip.priority === 'medium'
                                    ? 'border-amber-200/70 bg-amber-50/60 text-amber-950'
                                    : 'border-slate-200 bg-slate-50 text-slate-800'
                              }`}>
                              <p className="font-semibold">
                                {i + 1}. {tip.title}
                              </p>
                              <p className="mt-0.5 opacity-90">{tip.detail}</p>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="rounded-lg border bg-emerald-50/50 px-3 py-3 text-xs text-emerald-900">
                          No critical suggestions right now. Keep bullets
                          achievement-focused (metric + action) and refresh your
                          document when you change roles.
                        </p>
                      )}
                    </div>

                    {/* Summary snippet */}
                    {resume?.professionalSummary && (
                      <div className="rounded-xl border bg-background p-4">
                        <p className="mb-1.5 text-sm font-semibold">
                          ATS professional summary
                        </p>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {resume.professionalSummary}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </TabsContent>
            </div>
          </Tabs>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deleteDialog.open}
        onOpenChange={openState =>
          setDeleteDialog(prev => ({ ...prev, open: openState }))
        }>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete document?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove{' '}
              {deleteDialog.document?.title ||
                deleteDialog.document?.name ||
                'this document'}
              . You can upload a new one anytime. Related ATS data for that file
              may no longer be available.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ResumeModal
        isOpen={resumeModal.open}
        onClose={() =>
          setResumeModal({
            open: false,
            data: null,
            metadata: null,
            defaultTab: 'preview'
          })
        }
        resumeData={resumeModal.data}
        metadata={resumeModal.metadata}
        defaultTab={resumeModal.defaultTab}
      />
    </>
  );
}
