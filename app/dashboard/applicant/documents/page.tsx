'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';

/** Documents moved to Profile — keep route for old bookmarks/links. */
export default function DocumentsRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/dashboard/applicant/profile?manageDocs=1');
  }, [router]);

    return (
    <div className="flex h-screen flex-col items-center justify-center gap-3 page-shell">
      <RefreshCw className="h-8 w-8 animate-spin text-primary" />
      <p className="text-sm text-muted-foreground">
        Opening documents on your profile…
      </p>
    </div>
  );
}
