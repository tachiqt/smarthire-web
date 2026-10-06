'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Building2, Camera, Globe, Loader2, Mail, MapPin, Phone, Save } from 'lucide-react';
import { authAPI, companyAPI } from '@/lib/api-service';
import { getDashboardPath } from '@/lib/auth-routing';
import { getUploadUrl } from '@/lib/media-url';
import {
  IMAGE_FILE_ACCEPT,
  isAllowedImageFile,
  imageFileTypeError
} from '@/lib/image-upload';
import {
  DashboardShell,
  DashboardPageHeader
} from '@/components/dashboard-shell';
import { toast } from 'sonner';
import { Separator } from '@/components/ui/separator';

interface CompanyForm {
  name: string;
  description: string;
  industry: string;
  website: string;
  contactEmail: string;
  contactPhone: string;
  logo: string;
  street: string;
  city: string;
  province: string;
  zipCode: string;
}

const emptyForm: CompanyForm = {
  name: '',
  description: '',
  industry: '',
  website: '',
  contactEmail: '',
  contactPhone: '',
  logo: '',
  street: '',
  city: '',
  province: '',
  zipCode: ''
};

export default function EmployerCompanyPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [form, setForm] = useState<CompanyForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!authAPI.isAuthenticated()) {
      router.push('/login');
      return;
    }
    const user = authAPI.getCurrentUser();
    if (!user || user.role !== 'employer') {
      toast.error('Access denied');
      router.push(getDashboardPath(user?.role));
      return;
    }

    const load = async () => {
      try {
        setLoading(true);
        setNotFound(false);
        const company = await companyAPI.getMyCompany();
        setCompanyId(company._id);
        setForm({
          name: company.name || '',
          description: company.description || '',
          industry: company.industry || '',
          website: company.website || '',
          contactEmail: company.contactEmail || '',
          contactPhone: company.contactPhone || '',
          logo: company.logo || '',
          street: company.address?.street || '',
          city: company.address?.city || '',
          province: company.address?.province || '',
          zipCode: company.address?.zipCode || ''
        });
      } catch (err: any) {
        if (err?.response?.status === 404) {
          setNotFound(true);
        } else {
          toast.error(
            err?.response?.data?.message || 'Failed to load company profile'
          );
        }
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [router]);

  const updateField = (key: keyof CompanyForm, value: string) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const handleLogoClick = () => {
    if (uploadingLogo) return;
    fileInputRef.current?.click();
  };

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !companyId) return;

    if (!isAllowedImageFile(file)) {
      toast.error(imageFileTypeError());
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Logo must be 5MB or smaller');
      return;
    }

    try {
      setUploadingLogo(true);
      const updated = await companyAPI.uploadLogo(companyId, file);
      const nextLogo = updated?.logo || '';
      setForm(prev => ({ ...prev, logo: nextLogo }));
      toast.success('Company logo updated');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to upload logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async () => {
    if (!companyId) return;
    try {
      setSaving(true);
      await companyAPI.updateCompany(companyId, {
        name: form.name,
        description: form.description,
        industry: form.industry,
        website: form.website,
        contactEmail: form.contactEmail,
        contactPhone: form.contactPhone,
        address: {
          street: form.street,
          city: form.city,
          province: form.province,
          zipCode: form.zipCode
        }
      });
      toast.success('Company profile updated');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update company');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardShell>
    );
  }

  if (notFound) {
    return (
      <DashboardShell>
        <Card>
          <CardHeader>
            <CardTitle>No company linked</CardTitle>
            <CardDescription>
              Your employer account is not linked to a company yet. Contact an
              administrator to assign one.
            </CardDescription>
          </CardHeader>
        </Card>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <DashboardPageHeader
        title="Company profile"
        description="Update how your company appears to applicants on job listings and applications"
      />

      <div className="dashboard-surface overflow-hidden rounded-2xl border border-border/60">
        <div className="border-b bg-gradient-to-r from-primary/10 via-background to-sky-50/40 px-5 py-6 md:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={handleLogoClick}
              disabled={uploadingLogo}
              className="group relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border-2 border-background bg-background shadow-md ring-1 ring-border/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-70"
              aria-label="Change company logo">
              {form.logo ? (
                <img
                  src={getUploadUrl(form.logo)}
                  alt={form.name || 'Company logo'}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-muted text-muted-foreground">
                  <Building2 className="h-11 w-11" />
                </div>
              )}
              <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/50 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                {uploadingLogo ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <>
                    <Camera className="h-5 w-5" />
                    Change logo
                  </>
                )}
              </span>
            </button>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Public company profile
              </p>
              <h2 className="truncate text-2xl font-bold text-foreground">
                {form.name || 'Your company name'}
              </h2>
              <p className="max-w-2xl text-sm text-muted-foreground">
                {form.description ||
                  'Add a short description so applicants understand your organization.'}
              </p>
              <p className="pt-1 text-xs text-muted-foreground">
                JPEG, PNG, or GIF · max 5MB
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept={IMAGE_FILE_ACCEPT}
              className="hidden"
              onChange={handleLogoChange}
            />
          </div>
        </div>

        <div className="space-y-8 p-5 md:p-8">
          <section className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Company information
              </h3>
              <p className="text-sm text-muted-foreground">
                Name and overview shown on your job posts
              </p>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Company name</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={e => updateField('name', e.target.value)}
                  className="bg-background"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  rows={4}
                  value={form.description}
                  onChange={e => updateField('description', e.target.value)}
                  className="resize-y bg-background"
                  placeholder="Briefly describe your company, culture, and what you do..."
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="industry">Industry</Label>
                  <Input
                    id="industry"
                    value={form.industry}
                    onChange={e => updateField('industry', e.target.value)}
                    className="bg-background"
                    placeholder="e.g. Information Technology"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="website" className="flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                    Website
                  </Label>
                  <Input
                    id="website"
                    value={form.website}
                    onChange={e => updateField('website', e.target.value)}
                    placeholder="https://yourcompany.com"
                    className="bg-background"
                  />
                </div>
              </div>
            </div>
          </section>

          <Separator />

          <section className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Contact details
              </h3>
              <p className="text-sm text-muted-foreground">
                How applicants and admins can reach your team
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="contactEmail" className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                  Contact email
                </Label>
                <Input
                  id="contactEmail"
                  type="email"
                  value={form.contactEmail}
                  onChange={e => updateField('contactEmail', e.target.value)}
                  className="bg-background"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactPhone" className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                  Contact phone
                </Label>
                <Input
                  id="contactPhone"
                  value={form.contactPhone}
                  onChange={e => updateField('contactPhone', e.target.value)}
                  className="bg-background"
                />
              </div>
            </div>
          </section>

          <Separator />

          <section className="space-y-4">
            <div>
              <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                <MapPin className="h-4 w-4 text-primary" />
                Business address
              </h3>
              <p className="text-sm text-muted-foreground">
                Optional location shown on listings
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="street">Street</Label>
                <Input
                  id="street"
                  value={form.street}
                  onChange={e => updateField('street', e.target.value)}
                  className="bg-background"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  value={form.city}
                  onChange={e => updateField('city', e.target.value)}
                  className="bg-background"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="province">Province</Label>
                <Input
                  id="province"
                  value={form.province}
                  onChange={e => updateField('province', e.target.value)}
                  className="bg-background"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="zipCode">ZIP code</Label>
                <Input
                  id="zipCode"
                  value={form.zipCode}
                  onChange={e => updateField('zipCode', e.target.value)}
                  className="bg-background"
                />
              </div>
            </div>
          </section>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t bg-muted/30 px-5 py-4 sm:flex-row sm:items-center sm:justify-end md:px-8">
          <Button
            onClick={handleSave}
            disabled={saving || uploadingLogo}
            className="min-w-[160px] bg-gradient-to-r from-primary to-[hsl(192_72%_22%)] hover:from-primary/90 hover:to-primary">
            {saving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Save changes
          </Button>
        </div>
      </div>
    </DashboardShell>
  );
}
