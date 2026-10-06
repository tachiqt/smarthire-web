import fs from 'fs';
import path from 'path';

const dir = path.resolve('components/admin/banners');
const pagePath = path.resolve('app/dashboard/admin/banners/page.tsx');
const page = fs.readFileSync(pagePath, 'utf8');
const lines = page.split(/\r?\n/);

const slice = (a, b) => lines.slice(a - 1, b).join('\n');

// --- types ---
fs.writeFileSync(
  path.join(dir, 'types.ts'),
  slice(70, 111).replace(/^interface /gm, 'export interface ')
);

// --- helpers ---
const helperBlock = slice(970, 1027);
fs.writeFileSync(
  path.join(dir, 'banner-helpers.tsx'),
  `'use client';

import {
  AlertCircle,
  CheckCircle,
  Clock,
  Monitor,
  Smartphone,
  Tablet
} from 'lucide-react';
import type { Banner } from './types';

${helperBlock
  .replace(/^  const getVersionStatus = \(version: Banner\) => \{/m, 'export function getVersionStatus(version: Banner, versioningBanner: Banner | null) {')
  .replace(/version\._id === versioningBanner\?\._id/g, 'version._id === versioningBanner?._id')
  .replace(/^  const getStatusIcon/m, 'export function getStatusIcon')
  .replace(/^  const getStatusColor/m, 'export function getStatusColor')
  .replace(/^  const getPositionIcon/m, 'export function getPositionIcon')
  .replace(/^  const formatDate/m, 'export function formatDate')
  .replace(/^  const calculateCTR/m, 'export function calculateCTR')
  .replace(/return \(\(clicks \/ impressions\) \* 100\)\.toFixed\(2\);/g, 'return Number(((clicks / impressions) * 100).toFixed(2));')}
`
);

// --- provider logic: lines 113-968 (before helpers), minus form blocks ---
let logic = slice(113, 968);
logic = logic.replace(/[\s\S]*?\/\/ Banner form state[\s\S]*?disabled: activeTab !== 'create'[\s\S]*?\) as Partial<BannerFormDataRH>;\r?\n\r?\n/, '');
logic = logic.replace(/  const \[imageFile[\s\S]*?const \[uploadingImage[\s\S]*?\r?\n\r?\n/, '');
logic = logic.replace(/  const handleImageUpload = async[\s\S]*?  };\r?\n\r?\n/, '');
logic = logic.replace(/  const createBanner = async[\s\S]*?  };\r?\n\r?\n/, '');
logic = logic.replace(/  const previewBanner = \(\) => \{[\s\S]*?  };\r?\n\r?\n/, '');

const provider = `'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useBannerBootstrap } from '@/lib/hooks/use-admin-queries';
import { bannerAPI } from '@/lib/api/bannerAPI';
import { bannerTemplateAPI } from '@/lib/api/bannerTemplateAPI';
import { bannerCategoryAPI } from '@/lib/api/bannerCategoryAPI';
import { bannerTagAPI } from '@/lib/api/bannerTagAPI';
import { validateBannerForm, type BannerFormData } from '@/lib/validations/bannerValidation';
import type { Banner, BannerTemplate } from './types';
import {
  calculateCTR,
  formatDate,
  getPositionIcon,
  getStatusColor,
  getStatusIcon,
  getVersionStatus
} from './banner-helpers';

type Ctx = ReturnType<typeof useBannerAdminState>;

const BannerAdminContext = createContext<Ctx | null>(null);

export function useBannerAdmin() {
  const ctx = useContext(BannerAdminContext);
  if (!ctx) throw new Error('useBannerAdmin must be used within BannerAdminProvider');
  return ctx;
}

function useBannerAdminState() {
${logic}

  return {
    banners,
    setBanners,
    templates,
    loading,
    activeTab,
    setActiveTab,
    fetchBannerData,
    selectedBanners,
    setSelectedBanners,
    bulkAction,
    setBulkAction,
    showBulkActions,
    setShowBulkActions,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    positionFilter,
    setPositionFilter,
    audienceFilter,
    setAudienceFilter,
    selectedTemplate,
    setSelectedTemplate,
    showTemplateModal,
    setShowTemplateModal,
    previewBannerData,
    setPreviewBannerData,
    showPreviewModal,
    setShowPreviewModal,
    showABTestModal,
    setShowABTestModal,
    editingBanner,
    setEditingBanner,
    showEditModal,
    setShowEditModal,
    editFormData,
    setEditFormData,
    editTagsInput,
    setEditTagsInput,
    showSchedulingModal,
    setShowSchedulingModal,
    schedulingBanner,
    setSchedulingBanner,
    scheduleForm,
    setScheduleForm,
    categories,
    setCategories,
    availableTags,
    setAvailableTags,
    showCategoryModal,
    setShowCategoryModal,
    showTagModal,
    setShowTagModal,
    newCategory,
    setNewCategory,
    newTag,
    setNewTag,
    categoryFilter,
    setCategoryFilter,
    tagFilter,
    setTagFilter,
    editFormErrors,
    setEditFormErrors,
    viewMode,
    setViewMode,
    showVersionModal,
    setShowVersionModal,
    versioningBanner,
    setVersioningBanner,
    bannerVersions,
    setBannerVersions,
    showDuplicateModal,
    setShowDuplicateModal,
    duplicatingBanner,
    setDuplicatingBanner,
    toggleBannerStatus,
    deleteBanner,
    openEditModal,
    closeEditModal,
    updateBanner,
    handleEditImageUpload,
    handleBulkAction,
    toggleBannerSelection,
    selectAllBanners,
    createBannerFromTemplate,
    filteredBanners,
    openPreview,
    closePreview,
    startABTest,
    stopABTest,
    openSchedulingModal,
    closeSchedulingModal,
    saveSchedule,
    getTimezoneOptions,
    formatScheduleInfo,
    addCategory,
    removeCategory,
    addTag,
    removeTag,
    getCategoryColor,
    duplicateBanner,
    openDuplicateModal,
    closeDuplicateModal,
    openVersionModal,
    closeVersionModal,
    restoreVersion,
    getVersionStatus: (version: Banner) => getVersionStatus(version, versioningBanner),
    getStatusIcon,
    getStatusColor,
    getPositionIcon,
    formatDate,
    calculateCTR
  };
}

export function BannerAdminProvider({ children }: { children: ReactNode }) {
  const value = useBannerAdminState();
  return (
    <BannerAdminContext.Provider value={value}>{children}</BannerAdminContext.Provider>
  );
}
`;

fs.writeFileSync(path.join(dir, 'banner-admin-provider.tsx'), provider);

// --- manage tab ---
const manageInner = slice(1182, 1896); // inside TabsContent
fs.writeFileSync(
  path.join(dir, 'banner-manage-tab.tsx'),
  `'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { TabsContent } from '@/components/ui/tabs';
import {
  ImageIcon,
  Eye,
  Edit,
  Trash2,
  RefreshCw,
  Search,
  CheckSquare,
  Square,
  Copy,
  History,
  Filter,
  Calendar,
  Target,
  Zap,
  Upload,
  BarChart3
} from 'lucide-react';
import { useBannerAdmin } from './banner-admin-provider';

export default function BannerManageTab() {
  const a = useBannerAdmin();
  const {
    banners,
    filteredBanners,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    positionFilter,
    setPositionFilter,
    audienceFilter,
    setAudienceFilter,
    categoryFilter,
    setCategoryFilter,
    tagFilter,
    setTagFilter,
    categories,
    availableTags,
    viewMode,
    setViewMode,
    selectedBanners,
    toggleBannerSelection,
    selectAllBanners,
    showBulkActions,
    bulkAction,
    setBulkAction,
    handleBulkAction,
    fetchBannerData,
    openEditModal,
    openPreview,
    openSchedulingModal,
    openDuplicateModal,
    openVersionModal,
    toggleBannerStatus,
    deleteBanner,
    getStatusIcon,
    getStatusColor,
    getPositionIcon,
    formatDate,
    formatScheduleInfo,
    getCategoryColor
  } = a;

  return (
    <TabsContent value="manage" className="space-y-6">
${manageInner.replace(/^              /gm, '      ')}
    </TabsContent>
  );
}
`
);

// --- create tab: extract form section from page lines 1913-2312 ---
const createInner = slice(1913, 2312);
fs.writeFileSync(
  path.join(dir, 'banner-create-tab.tsx'),
  `'use client';

import { useState } from 'react';
import { useForm, Controller, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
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
import { TabsContent } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { ImageIcon, Eye, Plus, RefreshCw, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { bannerAPI } from '@/lib/api/bannerAPI';
import {
  bannerFormSchemaRH,
  type BannerFormDataRH
} from '@/lib/validations/bannerValidation';
import { useBannerAdmin } from './banner-admin-provider';
import type { Banner } from './types';

export default function BannerCreateTab() {
  const { categories, availableTags, setBanners, setActiveTab, setPreviewBannerData, setShowPreviewModal } = useBannerAdmin();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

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
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Invalid file type. Only JPEG, PNG, GIF and WebP images are allowed.');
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
      toast.error('Failed to upload image');
      setImageFile(null);
    } finally {
      setUploadingImage(false);
    }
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

  return (
    <TabsContent value="create" className="space-y-6">
      <Card className="group hover:shadow-xl transition-all duration-300 bg-white/80 backdrop-blur-xl border border-white/50 shadow-lg hover:-translate-y-1">
${createInner.replace(/^                /gm, '        ')}
      </Card>
    </TabsContent>
  );
}
`
);

// --- modals ---
const modalsInner = slice(2396, 3261);
fs.writeFileSync(
  path.join(dir, 'banner-modals.tsx'),
  `'use client';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Eye,
  Edit,
  Trash2,
  RefreshCw,
  X,
  Copy,
  History,
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  FileText,
  Plus
} from 'lucide-react';
import { BannerPreview, ABTestManager } from '@/components/banner-preview-ab';
import { useBannerAdmin } from './banner-admin-provider';

export default function BannerModals() {
  const a = useBannerAdmin();
  return (
    <>
${modalsInner.replace(/^      /gm, '      ')}
    </>
  );
}
`
);

// --- slim page ---
const pageOut = `'use client';

import dynamic from 'next/dynamic';
import { Plus, Megaphone, ImageIcon, CheckCircle, Target, TrendingUp, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import {
  BannerAdminProvider,
  useBannerAdmin
} from '@/components/admin/banners/banner-admin-provider';
import { calculateCTR } from '@/components/admin/banners/banner-helpers';

const BannerManageTab = dynamic(
  () => import('@/components/admin/banners/banner-manage-tab'),
  {
    loading: () => <TabSkeleton />,
    ssr: false
  }
);

const BannerCreateTab = dynamic(
  () => import('@/components/admin/banners/banner-create-tab'),
  {
    loading: () => <TabSkeleton />,
    ssr: false
  }
);

const BannerModals = dynamic(
  () => import('@/components/admin/banners/banner-modals'),
  { ssr: false }
);

function TabSkeleton() {
  return (
    <div className="space-y-4 p-4">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

function BannerManagementContent() {
  const { banners, loading, activeTab, setActiveTab, calculateCTR: calcCTR } =
    useBannerAdmin();

  if (loading) {
    return (
      <div className="flex flex-col h-full page-shell">
        <div className="flex items-center justify-center h-full relative z-10">
          <div className="flex flex-col items-center gap-4 bg-white/80 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/50">
            <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
            <p className="text-gray-600 font-medium">Loading banner data...</p>
          </div>
        </div>
      </div>
    );
  }

  const totalClicks = banners.reduce((sum, b) => sum + b.clicks, 0);
  const totalImpressions = banners.reduce((sum, b) => sum + b.impressions, 0);

  return (
    <div className="flex flex-col h-full">
      <header className="bg-card/95 backdrop-blur-md border-b border-border shadow-sm relative z-10">
        <div className="container flex h-20 items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Megaphone className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-foreground">Banner Management</h1>
              <p className="text-sm text-muted-foreground">Manage and oversee all promotional banners</p>
            </div>
          </div>
          <Button className="cta-primary" onClick={() => setActiveTab('create')}>
            <Plus className="mr-2 h-4 w-4" /> Create Banner
          </Button>
        </div>
      </header>

      <main className="flex-1 overflow-auto relative z-10">
        <div className="container px-6 py-8 space-y-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card className="group hover:shadow-xl transition-all duration-300 bg-white/80 backdrop-blur-xl border border-white/50 shadow-lg hover:-translate-y-1">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">Total Banners</CardTitle>
                <ImageIcon className="h-5 w-5 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-gray-900">{banners.length}</div>
              </CardContent>
            </Card>
            <Card className="group hover:shadow-xl transition-all duration-300 bg-white/80 backdrop-blur-xl border border-white/50 shadow-lg hover:-translate-y-1">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">Active Banners</CardTitle>
                <CheckCircle className="h-5 w-5 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-gray-900">
                  {banners.filter(b => b.status === 'active').length}
                </div>
              </CardContent>
            </Card>
            <Card className="group hover:shadow-xl transition-all duration-300 bg-white/80 backdrop-blur-xl border border-white/50 shadow-lg hover:-translate-y-1">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">Total Clicks</CardTitle>
                <Target className="h-5 w-5 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-gray-900">{totalClicks}</div>
              </CardContent>
            </Card>
            <Card className="group hover:shadow-xl transition-all duration-300 bg-white/80 backdrop-blur-xl border border-white/50 shadow-lg hover:-translate-y-1">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-700">Avg CTR</CardTitle>
                <TrendingUp className="h-5 w-5 text-orange-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-gray-900">
                  {calcCTR(totalClicks, totalImpressions)}%
                </div>
              </CardContent>
            </Card>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-2 bg-secondary/80 border border-border">
              <TabsTrigger value="manage" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                Manage
              </TabsTrigger>
              <TabsTrigger value="create" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                Create
              </TabsTrigger>
            </TabsList>

            {activeTab === 'manage' && <BannerManageTab />}
            {activeTab === 'create' && <BannerCreateTab />}
          </Tabs>
        </div>
      </main>

      <BannerModals />
    </div>
  );
}

export default function BannerManagementPage() {
  return (
    <BannerAdminProvider>
      <BannerManagementContent />
    </BannerAdminProvider>
  );
}
`;

fs.writeFileSync(pagePath, pageOut);

console.log('Banner page split complete.');
