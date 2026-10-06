'use client';

import { useState } from 'react';
import { useForm, Controller, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { TabsContent } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Eye,
  ImageIcon,
  Loader2,
  RefreshCw,
  Upload,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import {
  IMAGE_FILE_ACCEPT,
  isAllowedImageFile,
  imageFileTypeError
} from '@/lib/image-upload';
import { bannerAPI } from '@/lib/api/bannerAPI';
import {
  bannerFormSchemaRH,
  type BannerFormDataRH
} from '@/lib/validations/bannerValidation';
import { useBannerAdmin } from './banner-admin-provider';
import type { Banner } from './types';
import { getUploadUrl } from '@/lib/media-url';
import { cn } from '@/lib/utils';

function FormSection({
  title,
  description,
  children
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {description ? (
          <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export default function BannerCreateTab() {
  const {
    banners,
    setBanners,
    setActiveTab,
    setPreviewBannerData,
    setShowPreviewModal
  } = useBannerAdmin();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm<BannerFormDataRH>({
    resolver: zodResolver(bannerFormSchemaRH),
    defaultValues: {
      title: '',
      description: '',
      imageUrl: '',
      linkUrl: '',
      position: 'top',
      priority: 1,
      targetAudience: 'all',
      category: '',
      tags: [],
      startDate: '',
      endDate: '',
      startDateTime: '',
      endDateTime: '',
      timezone: 'UTC',
      recurring: false,
      recurringPattern: 'none',
      status: 'active'
    }
  });

  const watchedValues = useWatch({ control });

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!isAllowedImageFile(file)) {
      toast.error(imageFileTypeError());
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB.');
      return;
    }
    setImageFile(file);
    setUploadingImage(true);
    try {
      const response = await bannerAPI.uploadBannerImage(file);
      setValue('imageUrl', response.data.imageUrl);
      toast.success('Image uploaded successfully');
    } catch (error) {
      console.error('Error uploading image:', error);
      toast.error(
        error?.response?.data?.message ||
          error?.response?.data?.error ||
          'Failed to upload image'
      );
      setImageFile(null);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleFileDrop = (file: File) => {
    const fakeEvent = {
      target: { files: [file] }
    } as React.ChangeEvent<HTMLInputElement>;
    handleImageUpload(fakeEvent);
  };

  const clearImage = () => {
    setImageFile(null);
    setValue('imageUrl', '');
  };

  const createBanner = async (data: BannerFormDataRH) => {
    try {
      const response = await bannerAPI.createBanner({
        title: data.title,
        description: data.description,
        imageUrl: data.imageUrl,
        linkUrl: data.linkUrl || undefined,
        position: data.position,
        priority: data.priority,
        targetAudience: data.targetAudience,
        category: data.category || undefined,
        tags: data.tags.length > 0 ? data.tags : undefined,
        startDate: data.startDate || undefined,
        endDate: data.endDate || undefined,
        startDateTime: data.startDateTime || undefined,
        endDateTime: data.endDateTime || undefined,
        timezone: data.timezone,
        recurring: data.recurring,
        recurringPattern: data.recurringPattern,
        status: 'active'
      });
      setBanners((prev: Banner[]) => [response.data, ...prev]);
      reset();
      setImageFile(null);
      setActiveTab('manage');
      toast.success('Banner created successfully');
    } catch (error) {
      console.error('Error creating banner:', error);
      toast.error('Failed to create banner');
    }
  };

  const previewBanner = () => {
    setPreviewBannerData({
      _id: 'preview',
      title: watchedValues.title || '',
      description: watchedValues.description || '',
      imageUrl: watchedValues.imageUrl || '/api/placeholder/800/200',
      linkUrl: watchedValues.linkUrl || '',
      position: watchedValues.position || 'top',
      priority: watchedValues.priority ?? 1,
      targetAudience: watchedValues.targetAudience || 'all',
      category: watchedValues.category || '',
      tags: watchedValues.tags || [],
      status: 'active',
      clicks: 0,
      impressions: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    setShowPreviewModal(true);
  };

  const usedPriorities = banners.map(banner => banner.priority);
  const previewUrl = watchedValues.imageUrl
    ? getUploadUrl(watchedValues.imageUrl)
    : null;

  return (
    <TabsContent value="create" className="mt-0 outline-none">
      <form
        onSubmit={handleSubmit(createBanner)}
        className="space-y-8">
        <FormSection
          title="Basic details"
          description="Title and link shown with the banner.">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="title">
                Banner title <span className="text-destructive">*</span>
              </Label>
              <Controller
                name="title"
                control={control}
                render={({ field }) => (
                  <Input
                    {...field}
                    placeholder="Summer hiring campaign"
                    className={cn(errors.title && 'border-destructive')}
                  />
                )}
              />
              {errors.title && (
                <p className="text-sm text-destructive">{errors.title.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="linkUrl">Link URL</Label>
              <Controller
                name="linkUrl"
                control={control}
                render={({ field }) => (
                  <Input
                    {...field}
                    placeholder="https://example.com/promo"
                    className={cn(errors.linkUrl && 'border-destructive')}
                  />
                )}
              />
              {errors.linkUrl && (
                <p className="text-sm text-destructive">
                  {errors.linkUrl.message}
                </p>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">
              Description <span className="text-destructive">*</span>
            </Label>
            <Controller
              name="description"
              control={control}
              render={({ field }) => (
                <Textarea
                  {...field}
                  placeholder="Short copy that appears with or below the banner."
                  className={cn(
                    'min-h-[88px] resize-none',
                    errors.description && 'border-destructive'
                  )}
                  rows={3}
                />
              )}
            />
            {errors.description && (
              <p className="text-sm text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>
        </FormSection>

        <Separator />

        <FormSection
          title="Banner image"
          description="Upload a wide hero image. HEIC and other formats are supported.">
          <div className="grid gap-5 lg:grid-cols-2">
            <div
              className={cn(
                'relative flex min-h-[220px] flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 transition-colors',
                uploadingImage && 'border-primary/50 bg-primary/5',
                dragActive && 'border-primary bg-primary/5',
                errors.imageUrl && !uploadingImage
                  ? 'border-destructive/50 bg-destructive/5'
                  : 'border-border hover:border-primary/40 hover:bg-muted/40'
              )}
              onDragOver={e => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={e => {
                e.preventDefault();
                setDragActive(false);
              }}
              onDrop={e => {
                e.preventDefault();
                setDragActive(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleFileDrop(file);
              }}>
              <div className="flex flex-col items-center text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                  <Upload className="h-5 w-5 text-muted-foreground" />
                </div>
                <Label
                  htmlFor="image-upload"
                  className="cursor-pointer text-sm font-medium text-primary hover:underline">
                  Click to upload
                </Label>
                <span className="text-sm text-muted-foreground">
                  {' '}
                  or drag and drop
                </span>
                <p className="mt-2 max-w-xs text-xs text-muted-foreground">
                  PNG, JPG, GIF, WebP, HEIC, HEIF, BMP, TIFF, AVIF — max 5MB
                </p>
              </div>
              <Input
                id="image-upload"
                type="file"
                accept={IMAGE_FILE_ACCEPT}
                onChange={handleImageUpload}
                disabled={uploadingImage}
                className="hidden"
              />
              {uploadingImage && (
                <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-background/80 backdrop-blur-sm">
                  <div className="flex items-center gap-2 text-sm font-medium text-primary">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading…
                  </div>
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-xl border border-border bg-muted/30">
              <div className="border-b border-border bg-muted/50 px-4 py-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Live preview
                </p>
              </div>
              <div className="relative aspect-[16/5] bg-muted">
                {previewUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Banner preview"
                      className="h-full w-full object-cover"
                    />
                    {imageFile && (
                      <button
                        type="button"
                        onClick={clearImage}
                        className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm hover:bg-background"
                        aria-label="Remove image">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
                    <ImageIcon className="h-8 w-8 opacity-40" />
                    <p className="text-sm">Preview appears after upload</p>
                  </div>
                )}
              </div>
              {imageFile && (
                <div className="border-t border-border px-4 py-2">
                  <p className="truncate text-xs text-muted-foreground">
                    {imageFile.name}
                  </p>
                </div>
              )}
            </div>
          </div>
          {errors.imageUrl && (
            <p className="text-sm text-destructive">{errors.imageUrl.message}</p>
          )}
        </FormSection>

        <Separator />

        <FormSection
          title="Placement & audience"
          description="Control where the banner appears and who sees it.">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="position">Position</Label>
              <Controller
                name="position"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="position">
                      <SelectValue placeholder="Select position" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="top">Top</SelectItem>
                      <SelectItem value="middle">Middle</SelectItem>
                      <SelectItem value="bottom">Bottom</SelectItem>
                      <SelectItem value="sidebar">Sidebar</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Controller
                name="priority"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value.toString()}
                    onValueChange={value => field.onChange(parseInt(value))}>
                    <SelectTrigger id="priority">
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 10 }, (_, i) => i + 1).map(
                        priority => (
                          <SelectItem
                            key={priority}
                            value={priority.toString()}
                            disabled={usedPriorities.includes(priority)}>
                            Priority {priority}
                            {priority === 1 ? ' (highest)' : ''}
                            {priority === 10 ? ' (lowest)' : ''}
                            {usedPriorities.includes(priority)
                              ? ' — taken'
                              : ''}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="targetAudience">Target audience</Label>
              <Controller
                name="targetAudience"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="targetAudience">
                      <SelectValue placeholder="Select audience" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All users</SelectItem>
                      <SelectItem value="applicants">Applicants</SelectItem>
                      <SelectItem value="employers">Employers</SelectItem>
                      <SelectItem value="admin">Admin only</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>
        </FormSection>

        <Separator />

        <FormSection
          title="Schedule"
          description="Optional start and end dates for automatic activation.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="startDate">Start date</Label>
              <Controller
                name="startDate"
                control={control}
                render={({ field }) => <Input {...field} type="date" />}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">End date</Label>
              <Controller
                name="endDate"
                control={control}
                render={({ field }) => <Input {...field} type="date" />}
              />
            </div>
          </div>
        </FormSection>

        <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setActiveTab('manage')}
            className="text-muted-foreground">
            Cancel
          </Button>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" variant="outline" onClick={previewBanner}>
              <Eye className="mr-2 h-4 w-4" />
              Preview
            </Button>
            <Button type="submit" disabled={isSubmitting || uploadingImage}>
              {isSubmitting ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Publishing…
                </>
              ) : (
                'Publish banner'
              )}
            </Button>
          </div>
        </div>
      </form>
    </TabsContent>
  );
}
