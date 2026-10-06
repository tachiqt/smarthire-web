'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import {
  isAllowedImageFile,
  imageFileTypeError
} from '@/lib/image-upload';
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
  const [banners, setBanners] = useState<Banner[]>([]);
  const [templates, setTemplates] = useState<BannerTemplate[]>([]);
  const { data: bootstrap, isLoading: loading, refetch: refetchBanners } =
    useBannerBootstrap();
  const [activeTab, setActiveTab] = useState('manage');

  // Bulk operations state
  const [selectedBanners, setSelectedBanners] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState<string>('');
  const [showBulkActions, setShowBulkActions] = useState(false);

  // Search and filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [positionFilter, setPositionFilter] = useState<string>('');
  const [audienceFilter, setAudienceFilter] = useState<string>('');

  // Template state
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [showTemplateModal, setShowTemplateModal] = useState(false);

  // Preview and A/B Testing state
  const [previewBannerData, setPreviewBannerData] = useState<Banner | null>(
    null
  );
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showABTestModal, setShowABTestModal] = useState(false);

  // Edit banner state
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editFormData, setEditFormData] = useState<BannerFormData>({
    title: '',
    description: '',
    imageUrl: '',
    linkUrl: '',
    position: 'top',
    status: 'active',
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
    recurringPattern: 'none'
  });
  const [editTagsInput, setEditTagsInput] = useState('');

  // Scheduling state
  const [showSchedulingModal, setShowSchedulingModal] = useState(false);
  const [schedulingBanner, setSchedulingBanner] = useState<Banner | null>(null);
  const [scheduleForm, setScheduleForm] = useState({
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    recurring: false,
    recurringPattern: 'none' as 'none' | 'daily' | 'weekly' | 'monthly'
  });

  // Categories and Tags state
  const [categories, setCategories] = useState<
    Array<{ _id: string; name: string; color?: string }>
  >([]);
  const [availableTags, setAvailableTags] = useState<
    Array<{ _id: string; name: string; color?: string }>
  >([]);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showTagModal, setShowTagModal] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [newTag, setNewTag] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [tagFilter, setTagFilter] = useState<string>('');

  // Form validation state
  const [editFormErrors, setEditFormErrors] = useState<Record<string, string>>(
    {}
  );

  // View mode state
  const [viewMode, setViewMode] = useState<'cards' | 'list'>('cards');

  // Duplication and Versioning state
  const [showVersionModal, setShowVersionModal] = useState(false);
  const [versioningBanner, setVersioningBanner] = useState<Banner | null>(null);
  const [bannerVersions, setBannerVersions] = useState<Banner[]>([]);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [duplicatingBanner, setDuplicatingBanner] = useState<Banner | null>(
    null
  );

  useEffect(() => {
    if (!bootstrap?.data) return;
    const payload = bootstrap.data;
    setBanners(payload.banners?.docs || []);
    setTemplates(payload.templates?.docs || []);
    setCategories(payload.categories || []);
    setAvailableTags(payload.tags || []);
  }, [bootstrap]);

  const fetchBannerData = async () => {
    try {
      await refetchBanners();
    } catch (error) {
      console.error('Error fetching banner data:', error);
      toast.error('Failed to load banner data');
    }
  };

  const toggleBannerStatus = async (bannerId: string) => {
    try {
      const banner = banners.find(b => b._id === bannerId);
      if (!banner) return;

      const newStatus = banner.status === 'active' ? 'inactive' : 'active';
      await bannerAPI.updateBannerStatus(bannerId, newStatus);

      setBanners(prev =>
        prev.map(b =>
          b._id === bannerId
            ? { ...b, status: newStatus, updatedAt: new Date().toISOString() }
            : b
        )
      );

      toast.success('Banner status updated');
    } catch (error) {
      console.error('Error updating banner status:', error);
      toast.error('Failed to update banner status');
    }
  };

  const deleteBanner = async (bannerId: string) => {
    if (confirm('Are you sure you want to delete this banner?')) {
      try {
        await bannerAPI.deleteBanner(bannerId);
        setBanners(prev => prev.filter(banner => banner._id !== bannerId));
        toast.success('Banner deleted successfully');
      } catch (error) {
        console.error('Error deleting banner:', error);
        toast.error('Failed to delete banner');
      }
    }
  };

  // Edit banner functions
  const openEditModal = (banner: Banner) => {
    setEditingBanner(banner);
    setEditFormData({
      title: banner.title,
      description: banner.description,
      imageUrl: banner.imageUrl,
      linkUrl: banner.linkUrl || '',
      position: banner.position,
      status: banner.status,
      priority: banner.priority,
      targetAudience: banner.targetAudience,
      category: banner.category || '',
      tags: banner.tags || [],
      startDate: banner.startDate
        ? new Date(banner.startDate).toISOString().split('T')[0]
        : '',
      endDate: banner.endDate
        ? new Date(banner.endDate).toISOString().split('T')[0]
        : '',
      startDateTime: banner.startDateTime || '',
      endDateTime: banner.endDateTime || '',
      timezone: banner.timezone || 'UTC',
      recurring: banner.recurring || false,
      recurringPattern: banner.recurringPattern || 'none'
    });
    setEditTagsInput(banner.tags ? banner.tags.join(', ') : '');
    setShowEditModal(true);
  };

  const closeEditModal = () => {
    setShowEditModal(false);
    setEditingBanner(null);
    setEditFormData({
      title: '',
      description: '',
      imageUrl: '',
      linkUrl: '',
      position: 'top',
      status: 'active',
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
      recurringPattern: 'none'
    });
    setEditTagsInput('');
  };

  const updateBanner = async () => {
    try {
      // Prepare validation data with proper types
      const validationData = {
        ...editFormData,
        tags: editTagsInput
          ? editTagsInput
              .split(',')
              .map(tag => tag.trim())
              .filter(tag => tag)
          : []
      };

      // Validate form data
      const validation = validateBannerForm(validationData);
      if (!validation.success) {
        toast.error(validation.errors?.[0] || 'Validation failed');
        return;
      }

      // Prepare update data
      const updateData: any = {
        ...editFormData,
        tags: editTagsInput
          ? editTagsInput
              .split(',')
              .map(tag => tag.trim())
              .filter(tag => tag)
          : [],
        startDate: editFormData.startDate
          ? new Date(editFormData.startDate).toISOString()
          : undefined,
        endDate: editFormData.endDate
          ? new Date(editFormData.endDate).toISOString()
          : undefined
      };

      // Remove empty fields
      Object.keys(updateData).forEach(key => {
        if (
          updateData[key] === '' ||
          updateData[key] === null ||
          updateData[key] === undefined
        ) {
          delete updateData[key];
        }
      });

      await bannerAPI.updateBanner(editingBanner!._id, updateData);

      // Update local state
      setBanners(prev =>
        prev.map(banner =>
          banner._id === editingBanner!._id
            ? ({
                ...banner,
                ...updateData,
                updatedAt: new Date().toISOString()
              } as Banner)
            : banner
        )
      );

      toast.success('Banner updated successfully');
      closeEditModal();
    } catch (error) {
      console.error('Error updating banner:', error);
      toast.error('Failed to update banner');
    }
  };

  const handleEditImageUpload = async (file: File) => {
    if (!isAllowedImageFile(file)) {
      toast.error(imageFileTypeError());
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB.');
      return;
    }
    try {
      const response = await bannerAPI.uploadBannerImage(file);
      setEditFormData(prev => ({ ...prev, imageUrl: response.data.imageUrl }));
      toast.success('Image uploaded successfully');
    } catch (error) {
      console.error('Error uploading image:', error);
      toast.error(
        error?.response?.data?.message ||
          error?.response?.data?.error ||
          'Failed to upload image'
      );
    }
  };

  // Bulk operations
  const handleBulkAction = async () => {
    if (selectedBanners.length === 0) {
      toast.error('Please select banners to perform bulk action');
      return;
    }

    if (!bulkAction) {
      toast.error('Please select a bulk action');
      return;
    }

    try {
      const promises = selectedBanners.map(bannerId => {
        switch (bulkAction) {
          case 'activate':
            return bannerAPI.updateBannerStatus(bannerId, 'active');
          case 'deactivate':
            return bannerAPI.updateBannerStatus(bannerId, 'inactive');
          case 'delete':
            return bannerAPI.deleteBanner(bannerId);
          default:
            return Promise.resolve();
        }
      });

      await Promise.all(promises);

      // Update local state
      if (bulkAction === 'delete') {
        setBanners(prev =>
          prev.filter(banner => !selectedBanners.includes(banner._id))
        );
      } else {
        setBanners(prev =>
          prev.map(banner =>
            selectedBanners.includes(banner._id)
              ? {
                  ...banner,
                  status: bulkAction === 'activate' ? 'active' : 'inactive',
                  updatedAt: new Date().toISOString()
                }
              : banner
          )
        );
      }

      setSelectedBanners([]);
      setBulkAction('');
      setShowBulkActions(false);
      toast.success(`Bulk ${bulkAction} completed successfully`);
    } catch (error) {
      console.error('Error performing bulk action:', error);
      toast.error('Failed to perform bulk action');
    }
  };

  const toggleBannerSelection = (bannerId: string) => {
    setSelectedBanners(prev =>
      prev.includes(bannerId)
        ? prev.filter(id => id !== bannerId)
        : [...prev, bannerId]
    );
  };

  const selectAllBanners = () => {
    if (selectedBanners.length === banners.length) {
      setSelectedBanners([]);
    } else {
      setSelectedBanners(banners.map(banner => banner._id));
    }
  };

  // Template operations
  const createBannerFromTemplate = async (template: any) => {
    try {
      const response = await bannerTemplateAPI.createBannerFromTemplate(
        template._id
      );
      setBanners(prev => [response.data, ...prev]);
      setShowTemplateModal(false);
      setSelectedTemplate(null);
      toast.success('Banner created from template successfully');
    } catch (error) {
      console.error('Error creating banner from template:', error);
      toast.error('Failed to create banner from template');
    }
  };

  // Filtered banners based on search and filters
  const filteredBanners = banners.filter(banner => {
    const matchesSearch =
      !searchTerm ||
      banner.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      banner.description.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = !statusFilter || banner.status === statusFilter;
    const matchesPosition =
      !positionFilter || banner.position === positionFilter;
    const matchesAudience =
      !audienceFilter || banner.targetAudience === audienceFilter;
    const matchesCategory =
      !categoryFilter || banner.category === categoryFilter;
    const matchesTag =
      !tagFilter || (banner.tags && banner.tags.includes(tagFilter));

    return (
      matchesSearch &&
      matchesStatus &&
      matchesPosition &&
      matchesAudience &&
      matchesCategory &&
      matchesTag
    );
  });

  // Preview and A/B Testing functions
  const openPreview = (banner: Banner) => {
    setPreviewBannerData(banner);
    setShowPreviewModal(true);
  };

  const closePreview = () => {
    setPreviewBannerData(null);
    setShowPreviewModal(false);
  };

  const startABTest = (bannerIds: string[]) => {
    console.log('Starting A/B test with banners:', bannerIds);
    toast.success('A/B test started successfully');
    setShowABTestModal(false);
  };

  const stopABTest = () => {
    console.log('Stopping A/B test');
    toast.success('A/B test stopped successfully');
  };

  // Scheduling functions
  const openSchedulingModal = (banner: Banner) => {
    setSchedulingBanner(banner);
    setScheduleForm({
      startDate: banner.startDate ? banner.startDate.split('T')[0] : '',
      startTime: banner.startDateTime
        ? banner.startDateTime.split('T')[1]?.substring(0, 5)
        : '',
      endDate: banner.endDate ? banner.endDate.split('T')[0] : '',
      endTime: banner.endDateTime
        ? banner.endDateTime.split('T')[1]?.substring(0, 5)
        : '',
      timezone:
        banner.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      recurring: banner.recurring || false,
      recurringPattern: banner.recurringPattern || 'none'
    });
    setShowSchedulingModal(true);
  };

  const closeSchedulingModal = () => {
    setSchedulingBanner(null);
    setShowSchedulingModal(false);
    setScheduleForm({
      startDate: '',
      startTime: '',
      endDate: '',
      endTime: '',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      recurring: false,
      recurringPattern: 'none'
    });
  };

  const saveSchedule = async () => {
    if (!schedulingBanner) return;

    try {
      const startDateTime =
        scheduleForm.startDate && scheduleForm.startTime
          ? `${scheduleForm.startDate}T${scheduleForm.startTime}:00`
          : undefined;
      const endDateTime =
        scheduleForm.endDate && scheduleForm.endTime
          ? `${scheduleForm.endDate}T${scheduleForm.endTime}:00`
          : undefined;

      const scheduleData = {
        startDateTime,
        endDateTime,
        timezone: scheduleForm.timezone,
        recurring: scheduleForm.recurring,
        recurringPattern: scheduleForm.recurringPattern,
        status: 'scheduled'
      };

      await bannerAPI.updateBanner(schedulingBanner._id, scheduleData);

      setBanners(prev =>
        prev.map(banner =>
          banner._id === schedulingBanner._id
            ? {
                ...banner,
                ...scheduleData,
                status: 'scheduled',
                updatedAt: new Date().toISOString()
              }
            : banner
        )
      );

      closeSchedulingModal();
      toast.success('Banner schedule updated successfully');
    } catch (error) {
      console.error('Error updating banner schedule:', error);
      toast.error('Failed to update banner schedule');
    }
  };

  const getTimezoneOptions = () => {
    const timezones = [
      'America/New_York',
      'America/Chicago',
      'America/Denver',
      'America/Los_Angeles',
      'Europe/London',
      'Europe/Paris',
      'Europe/Berlin',
      'Asia/Tokyo',
      'Asia/Shanghai',
      'Asia/Kolkata',
      'Australia/Sydney',
      'Pacific/Auckland'
    ];
    return timezones;
  };

  const formatScheduleInfo = (banner: Banner) => {
    if (!banner.startDateTime && !banner.endDateTime) return null;

    const start = banner.startDateTime
      ? new Date(banner.startDateTime).toLocaleString()
      : 'Not set';
    const end = banner.endDateTime
      ? new Date(banner.endDateTime).toLocaleString()
      : 'Not set';
    const timezone = banner.timezone || 'UTC';

    return {
      start,
      end,
      timezone,
      recurring: banner.recurring ? ` (${banner.recurringPattern})` : ''
    };
  };

  // Categories and Tags functions
  const addCategory = async () => {
    if (!newCategory.trim()) {
      toast.error('Please enter a category name');
      return;
    }

    try {
      const response = await bannerCategoryAPI.createCategory({
        name: newCategory.trim(),
        description: '',
        color: '#3B82F6'
      });

      setCategories(prev => [...prev, response.data]);
      setNewCategory('');
      toast.success('Category added successfully');
    } catch (error) {
      console.error('Error adding category:', error);
      toast.error('Failed to add category');
    }
  };

  const removeCategory = async (categoryId: string) => {
    try {
      await bannerCategoryAPI.deleteCategory(categoryId);
      setCategories(prev => prev.filter(c => c._id !== categoryId));
      toast.success('Category removed successfully');
    } catch (error) {
      console.error('Error removing category:', error);
      toast.error('Failed to remove category');
    }
  };

  const addTag = async () => {
    if (!newTag.trim()) {
      toast.error('Please enter a tag name');
      return;
    }

    try {
      const response = await bannerTagAPI.createTag({
        name: newTag.trim(),
        description: '',
        color: '#6B7280'
      });

      setAvailableTags(prev => [...prev, response.data]);
      setNewTag('');
      toast.success('Tag added successfully');
    } catch (error) {
      console.error('Error adding tag:', error);
      toast.error('Failed to add tag');
    }
  };

  const removeTag = async (tagId: string) => {
    try {
      await bannerTagAPI.deleteTag(tagId);
      setAvailableTags(prev => prev.filter(t => t._id !== tagId));
      toast.success('Tag removed successfully');
    } catch (error) {
      console.error('Error removing tag:', error);
      toast.error('Failed to remove tag');
    }
  };

  const getCategoryColor = (categoryName: string) => {
    const category = categories.find(c => c.name === categoryName);
    if (category?.color) {
      return `bg-[${category.color}]20 text-[${category.color}]`;
    }
    return 'bg-blue-100 text-blue-700';
  };

  // Duplication and Versioning functions
  const duplicateBanner = async (banner: Banner) => {
    try {
      const duplicatedData = {
        title: `${banner.title} (Copy)`,
        description: banner.description,
        imageUrl: banner.imageUrl,
        linkUrl: banner.linkUrl,
        position: banner.position,
        priority: banner.priority,
        startDate: banner.startDate,
        endDate: banner.endDate,
        startDateTime: banner.startDateTime,
        endDateTime: banner.endDateTime,
        timezone: banner.timezone,
        recurring: banner.recurring,
        recurringPattern: banner.recurringPattern,
        category: banner.category,
        tags: banner.tags,
        targetAudience: banner.targetAudience,
        status: 'inactive' // Duplicated banners start as inactive
      };

      const response = await bannerAPI.createBanner(duplicatedData);
      setBanners(prev => [response.data, ...prev]);
      setShowDuplicateModal(false);
      setDuplicatingBanner(null);
      toast.success('Banner duplicated successfully');
    } catch (error) {
      console.error('Error duplicating banner:', error);
      toast.error('Failed to duplicate banner');
    }
  };

  const openDuplicateModal = (banner: Banner) => {
    setDuplicatingBanner(banner);
    setShowDuplicateModal(true);
  };

  const closeDuplicateModal = () => {
    setDuplicatingBanner(null);
    setShowDuplicateModal(false);
  };

  const openVersionModal = async (banner: Banner) => {
    setVersioningBanner(banner);
    try {
      // In a real app, you would fetch versions from the API
      // For now, we'll simulate with the current banner
      setBannerVersions([banner]);
      setShowVersionModal(true);
    } catch (error) {
      console.error('Error fetching banner versions:', error);
      toast.error('Failed to load banner versions');
    }
  };

  const closeVersionModal = () => {
    setVersioningBanner(null);
    setBannerVersions([]);
    setShowVersionModal(false);
  };

  const restoreVersion = async (version: Banner) => {
    if (!versioningBanner) return;

    try {
      const restoreData = {
        title: version.title,
        description: version.description,
        imageUrl: version.imageUrl,
        linkUrl: version.linkUrl,
        position: version.position,
        priority: version.priority,
        startDate: version.startDate,
        endDate: version.endDate,
        startDateTime: version.startDateTime,
        endDateTime: version.endDateTime,
        timezone: version.timezone,
        recurring: version.recurring,
        recurringPattern: version.recurringPattern,
        category: version.category,
        tags: version.tags,
        targetAudience: version.targetAudience
      };

      await bannerAPI.updateBanner(versioningBanner._id, restoreData);

      setBanners(prev =>
        prev.map(banner =>
          banner._id === versioningBanner._id
            ? { ...banner, ...restoreData, updatedAt: new Date().toISOString() }
            : banner
        )
      );

      closeVersionModal();
      toast.success('Banner version restored successfully');
    } catch (error) {
      console.error('Error restoring banner version:', error);
      toast.error('Failed to restore banner version');
    }
  };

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
