'use client';

import { useMemo, useState } from 'react';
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
import { ResumeViewer } from '@/components/resume-viewer';
import {
  FileText,
  Printer,
  Sparkles,
  X,
  Loader2
} from 'lucide-react';
import {
  downloadResumeDocx,
  getProjectBullets,
  openPrintWindow
} from '@/lib/resume-ats-export';

export { getProjectBullets };

interface ResumeModalProps {
  isOpen: boolean;
  onClose: () => void;
  resumeData: any;
  metadata?: any;
  onRegenerate?: (industry: string, role: string) => void;
  onOptimizeForJob?: (jobData: any) => void;
  defaultTab?: string;
}

export function ResumeModal({
  isOpen,
  onClose,
  resumeData,
  metadata,
  defaultTab
}: ResumeModalProps) {
  const [exporting, setExporting] = useState(false);

  const score =
    resumeData?.atsOptimization?.atsScore ?? metadata?.atsScore ?? null;

  const sourceLabel = useMemo(() => {
    const src =
      metadata?.sourceType || resumeData?.metadata?.sourceType || '';
    if (src === 'uploaded_resume')
      return 'AI-optimized from your uploaded resume';
    if (src === 'openai_ai') return 'AI-generated ATS resume';
    return 'AI-generated from your documents';
  }, [metadata, resumeData]);

  const scoreTone =
    score == null
      ? 'border-border text-muted-foreground'
      : score >= 80
        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
        : score >= 60
          ? 'border-amber-200 bg-amber-50 text-amber-800'
          : 'border-red-200 bg-red-50 text-red-800';

  const handleExportDocx = async () => {
    if (!resumeData || exporting) return;
    setExporting(true);
    try {
      await downloadResumeDocx(resumeData);
    } catch (err) {
      console.error('Word export failed', err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={open => !open && onClose()}>
      <DialogContent className="z-[80] flex h-[92vh] max-h-[92vh] w-[96vw] max-w-[96vw] flex-col gap-0 overflow-hidden p-0 sm:rounded-xl lg:max-w-[1400px] [&>button]:hidden">
        <div className="relative shrink-0 border-b bg-gradient-to-br from-teal-50/80 via-background to-slate-50 px-5 py-4 md:px-8 md:py-5">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-teal-200/30 blur-3xl" />
          <DialogHeader className="relative space-y-0 text-left">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-700 to-teal-900 text-white shadow-lg shadow-teal-900/20">
                  <FileText className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <DialogTitle className="text-xl font-semibold tracking-tight text-foreground md:text-2xl">
                    ATS-Compliant Resume
                  </DialogTitle>
                  <DialogDescription className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5 text-teal-700" />
                      {sourceLabel}
                    </span>
                    <span className="text-border">·</span>
                    <span>
                      {metadata?.generatedAt
                        ? new Date(metadata.generatedAt).toLocaleDateString(
                            undefined,
                            { dateStyle: 'medium' }
                          )
                        : 'Just now'}
                    </span>
                  </DialogDescription>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {score != null && (
                  <Badge
                    variant="outline"
                    className={`px-3 py-1.5 text-sm font-semibold tabular-nums ${scoreTone}`}>
                    ATS {score}/100
                  </Badge>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1.5 bg-background/80"
                  disabled={!resumeData || exporting}
                  onClick={() => openPrintWindow(resumeData)}
                  title="Print">
                  <Printer className="h-4 w-4" />
                  <span className="hidden sm:inline">Print</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1.5 bg-background/80"
                  disabled={!resumeData || exporting}
                  onClick={handleExportDocx}
                  title="Download Word (.docx)">
                  {exporting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileText className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline">Word</span>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9"
                  onClick={onClose}
                  aria-label="Close">
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
            {score != null && (
              <div className="mt-4 max-w-md">
                <Progress
                  value={Math.min(100, Number(score) || 0)}
                  className="h-1.5"
                />
              </div>
            )}
          </DialogHeader>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50/60">
          {resumeData ? (
            <ResumeViewer
              resumeData={resumeData}
              metadata={metadata}
              onClose={onClose}
              defaultTab={defaultTab}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-10 text-center">
              <FileText className="h-12 w-12 text-muted-foreground/40" />
              <p className="font-medium text-foreground">No resume data</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                Resume data is not available. Reprocess your document from
                Documents to generate an ATS resume.
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
