'use client';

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
import { getUploadUrl } from '@/lib/media-url';
import { IMAGE_FILE_ACCEPT } from '@/lib/image-upload';

export default function BannerModals() {
  const {
    templates,
    showTemplateModal,
    setShowTemplateModal,
    createBannerFromTemplate,
    showPreviewModal,
    previewBannerData,
    setShowPreviewModal,
    setPreviewBannerData,
    showABTestModal,
    setShowABTestModal,
    banners,
    startABTest,
    stopABTest,
    showEditModal,
    closeEditModal,
    editingBanner,
    editFormData,
    setEditFormData,
    editTagsInput,
    setEditTagsInput,
    editFormErrors,
    categories,
    availableTags,
    handleEditImageUpload,
    updateBanner,
    showSchedulingModal,
    closeSchedulingModal,
    schedulingBanner,
    scheduleForm,
    setScheduleForm,
    getTimezoneOptions,
    saveSchedule,
    showCategoryModal,
    setShowCategoryModal,
    newCategory,
    setNewCategory,
    addCategory,
    removeCategory,
    showTagModal,
    setShowTagModal,
    newTag,
    setNewTag,
    addTag,
    removeTag,
    showDuplicateModal,
    closeDuplicateModal,
    duplicatingBanner,
    duplicateBanner,
    showVersionModal,
    closeVersionModal,
    versioningBanner,
    bannerVersions,
    restoreVersion,
    getVersionStatus,
    formatDate,
    openPreview
  } = useBannerAdmin();
  return (
    <>
      {/* Template Selection Modal */}
      {showTemplateModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/50 max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="p-6 border-b border-white/50">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    Banner Templates
                  </h2>
                  <p className="text-gray-600">
                    Choose a template to create a new banner
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowTemplateModal(false)}
                  className="p-2">
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              {templates.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No templates available</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {templates.map(template => (
                    <div
                      key={template._id}
                      className="p-4 rounded-xl border border-white/50 bg-white/40 backdrop-blur-sm hover:bg-white/60 hover:shadow-lg transition-all duration-300 cursor-pointer"
                      onClick={() => createBannerFromTemplate(template)}>
                      <div className="aspect-video rounded-lg bg-gray-100 overflow-hidden mb-3">
                        <img
                          src={getUploadUrl(
                            template.templateData?.imageUrl ||
                              '/api/placeholder/400/200'
                          )}
                          alt={template.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <h3 className="font-semibold text-gray-900 mb-1">
                        {template.name}
                      </h3>
                      <p className="text-sm text-gray-600 mb-2">
                        {template.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <Badge className="bg-secondary text-primary text-xs">
                          {template.category}
                        </Badge>
                        <span className="text-xs text-gray-500">
                          Used {template.usageCount || 0} times
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Banner Scheduling Modal */}
      {showSchedulingModal && schedulingBanner && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/50 max-w-2xl w-full overflow-hidden">
            <div className="p-6 border-b border-white/50 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">
                Schedule Banner
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={closeSchedulingModal}
                className="p-2">
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="p-6 space-y-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {schedulingBanner.title}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {schedulingBanner.description}
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="startDate">Start Date</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={scheduleForm.startDate}
                      onChange={e =>
                        setScheduleForm(prev => ({
                          ...prev,
                          startDate: e.target.value
                        }))
                      }
                      className="bg-white/60 backdrop-blur-sm border-white/50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="startTime">Start Time</Label>
                    <Input
                      id="startTime"
                      type="time"
                      value={scheduleForm.startTime}
                      onChange={e =>
                        setScheduleForm(prev => ({
                          ...prev,
                          startTime: e.target.value
                        }))
                      }
                      className="bg-white/60 backdrop-blur-sm border-white/50"
                    />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="endDate">End Date</Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={scheduleForm.endDate}
                      onChange={e =>
                        setScheduleForm(prev => ({
                          ...prev,
                          endDate: e.target.value
                        }))
                      }
                      className="bg-white/60 backdrop-blur-sm border-white/50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endTime">End Time</Label>
                    <Input
                      id="endTime"
                      type="time"
                      value={scheduleForm.endTime}
                      onChange={e =>
                        setScheduleForm(prev => ({
                          ...prev,
                          endTime: e.target.value
                        }))
                      }
                      className="bg-white/60 backdrop-blur-sm border-white/50"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <select
                    id="timezone"
                    value={scheduleForm.timezone}
                    onChange={e =>
                      setScheduleForm(prev => ({
                        ...prev,
                        timezone: e.target.value
                      }))
                    }
                    className="w-full p-3 rounded-lg border border-white/50 bg-white/60 backdrop-blur-sm">
                    {getTimezoneOptions().map(timezone => (
                      <option key={timezone} value={timezone}>
                        {timezone}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="recurring"
                      checked={scheduleForm.recurring}
                      onChange={e =>
                        setScheduleForm(prev => ({
                          ...prev,
                          recurring: e.target.checked
                        }))
                      }
                      className="rounded border-gray-300"
                    />
                    <Label htmlFor="recurring">
                      Make this banner recurring
                    </Label>
                  </div>

                  {scheduleForm.recurring && (
                    <div className="space-y-2">
                      <Label htmlFor="recurringPattern">
                        Recurring Pattern
                      </Label>
                      <select
                        id="recurringPattern"
                        value={scheduleForm.recurringPattern}
                        onChange={e =>
                          setScheduleForm(prev => ({
                            ...prev,
                            recurringPattern: e.target.value as any
                          }))
                        }
                        className="w-full p-3 rounded-lg border border-white/50 bg-white/60 backdrop-blur-sm">
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-4">
                <Button
                  onClick={saveSchedule}
                  className="bg-gradient-to-r from-primary to-[hsl(192_72%_22%)] hover:from-primary/90 hover:to-primary shadow-lg">
                  <Calendar className="h-4 w-4 mr-2" />
                  Save Schedule
                </Button>
                <Button
                  variant="outline"
                  onClick={closeSchedulingModal}
                  className="bg-white/60 backdrop-blur-sm border-white/50">
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Category Management Modal */}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/50 max-w-md w-full overflow-hidden">
            <div className="p-6 border-b border-white/50 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">
                Manage Categories
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowCategoryModal(false)}
                className="p-2">
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex gap-2">
                <Input
                  value={newCategory}
                  onChange={e => setNewCategory(e.target.value)}
                  placeholder="Enter new category"
                  className="bg-white/60 backdrop-blur-sm border-white/50"
                  onKeyPress={e => e.key === 'Enter' && addCategory()}
                />
                <Button
                  onClick={addCategory}
                  className="bg-green-600 hover:bg-green-700">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="space-y-2">
                <h3 className="font-semibold text-gray-900">
                  Existing Categories
                </h3>
                <div className="flex flex-wrap gap-2">
                  {categories.map(category => (
                    <Badge
                      key={category._id}
                      className="cursor-pointer hover:opacity-80"
                      style={{
                        backgroundColor: category.color + '20',
                        color: category.color
                      }}
                      onClick={() => removeCategory(category._id)}>
                      {category.name} ×
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tag Management Modal */}
      {showTagModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/50 max-w-md w-full overflow-hidden">
            <div className="p-6 border-b border-white/50 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">Manage Tags</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowTagModal(false)}
                className="p-2">
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex gap-2">
                <Input
                  value={newTag}
                  onChange={e => setNewTag(e.target.value)}
                  placeholder="Enter new tag"
                  className="bg-white/60 backdrop-blur-sm border-white/50"
                  onKeyPress={e => e.key === 'Enter' && addTag()}
                />
                <Button
                  onClick={addTag}
                  className="bg-orange-600 hover:bg-orange-700">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="space-y-2">
                <h3 className="font-semibold text-gray-900">Existing Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {availableTags.map(tag => (
                    <Badge
                      key={tag._id}
                      className="cursor-pointer hover:opacity-80"
                      style={{
                        backgroundColor: tag.color + '20',
                        color: tag.color
                      }}
                      onClick={() => removeTag(tag._id)}>
                      {tag.name} ×
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Banner Duplication Modal */}
      {showDuplicateModal && duplicatingBanner && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/50 max-w-md w-full overflow-hidden">
            <div className="p-6 border-b border-white/50 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">
                Duplicate Banner
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={closeDuplicateModal}
                className="p-2">
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="p-6 space-y-4">
              <div className="text-center">
                <div className="flex h-16 w-24 items-center justify-center rounded-lg bg-gray-100 overflow-hidden mx-auto mb-4">
                  <img
                    src={getUploadUrl(duplicatingBanner.imageUrl)}
                    alt={duplicatingBanner.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {duplicatingBanner.title}
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  {duplicatingBanner.description}
                </p>
                <p className="text-sm text-gray-500">
                  This will create a copy of the banner with "(Copy)" added to
                  the title. The duplicated banner will be inactive by default.
                </p>
              </div>
              <div className="flex gap-4">
                <Button
                  onClick={() => duplicateBanner(duplicatingBanner)}
                  className="bg-gradient-to-r from-primary to-[hsl(192_72%_22%)] hover:from-primary/90 hover:to-primary shadow-lg">
                  <Copy className="h-4 w-4 mr-2" />
                  Duplicate Banner
                </Button>
                <Button
                  variant="outline"
                  onClick={closeDuplicateModal}
                  className="bg-white/60 backdrop-blur-sm border-white/50">
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Banner Version History Modal */}
      {showVersionModal && versioningBanner && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/50 max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="p-6 border-b border-white/50 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">
                Banner Version History
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={closeVersionModal}
                className="p-2">
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              <div className="space-y-4">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {versioningBanner.title}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {versioningBanner.description}
                  </p>
                </div>

                {bannerVersions.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <History className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>No version history available</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {bannerVersions.map((version, index) => (
                      <div
                        key={version._id}
                        className="flex items-center justify-between p-4 rounded-xl border border-white/50 bg-white/40 backdrop-blur-sm hover:bg-white/60 hover:shadow-lg transition-all duration-300">
                        <div className="flex items-center gap-4">
                          <div className="flex h-16 w-24 items-center justify-center rounded-lg bg-gray-100 overflow-hidden">
                            <img
                              src={getUploadUrl(version.imageUrl)}
                              alt={version.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-semibold text-gray-900 truncate">
                                {version.title}
                              </h4>
                              <Badge
                                className={
                                  getVersionStatus(version) === 'current'
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-gray-100 text-gray-700'
                                }>
                                {getVersionStatus(version)}
                              </Badge>
                            </div>
                            <p className="text-sm text-gray-600 mb-2">
                              {version.description}
                            </p>
                            <div className="flex items-center gap-4 text-xs text-gray-500">
                              <span>Version {index + 1}</span>
                              <span>•</span>
                              <span>
                                Updated: {formatDate(version.updatedAt)}
                              </span>
                              <span>•</span>
                              <span>Status: {version.status}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openPreview(version)}
                            className="bg-white/60 backdrop-blur-sm border-white/50">
                            <Eye className="h-4 w-4 mr-2" />
                            Preview
                          </Button>
                          {getVersionStatus(version) !== 'current' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => restoreVersion(version)}
                              className="bg-white/60 backdrop-blur-sm border-white/50">
                              <History className="h-4 w-4 mr-2" />
                              Restore
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Banner Modal */}
      {showEditModal && editingBanner && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/50 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-white/50">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    Edit Banner
                  </h2>
                  <p className="text-gray-600 mt-1">
                    Update banner information and settings
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={closeEditModal}
                  className="hover:bg-gray-100">
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="edit-title" className="text-sm font-medium">
                    Title <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="edit-title"
                    value={editFormData.title}
                    onChange={e =>
                      setEditFormData(prev => ({
                        ...prev,
                        title: e.target.value
                      }))
                    }
                    placeholder="Enter banner title"
                    className="border border-input"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="edit-priority"
                    className="text-sm font-medium">
                    Priority
                  </Label>
                  <Select
                    value={editFormData.priority.toString()}
                    onValueChange={value =>
                      setEditFormData(prev => ({
                        ...prev,
                        priority: parseInt(value)
                      }))
                    }>
                    <SelectTrigger className="border border-input">
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 10 }, (_, i) => i + 1).map(
                        priority => {
                          // Get used priorities from other banners (excluding current banner being edited)
                          const usedPriorities = banners
                            .filter(banner => banner._id !== editingBanner?._id)
                            .map(banner => banner.priority);

                          return (
                            <SelectItem
                              key={priority}
                              value={priority.toString()}
                              disabled={usedPriorities.includes(priority)}>
                              <div className="flex items-center justify-between w-full">
                                <span>Priority {priority}</span>
                                {priority === 1 && (
                                  <span className="text-xs text-green-600 ml-2">
                                    (Highest)
                                  </span>
                                )}
                                {priority === 10 && (
                                  <span className="text-xs text-gray-500 ml-2">
                                    (Lowest)
                                  </span>
                                )}
                                {usedPriorities.includes(priority) && (
                                  <span className="text-xs text-red-500 ml-2">
                                    (Taken)
                                  </span>
                                )}
                              </div>
                            </SelectItem>
                          );
                        }
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="edit-description"
                  className="text-sm font-medium">
                  Description <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="edit-description"
                  value={editFormData.description}
                  onChange={e =>
                    setEditFormData(prev => ({
                      ...prev,
                      description: e.target.value
                    }))
                  }
                  placeholder="Enter banner description"
                  rows={3}
                  className="border border-input"
                />
              </div>

              {/* Image Upload */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">Banner Image</Label>

                {/* Current Image Preview */}
                {editFormData.imageUrl && (
                  <div className="relative w-full h-48 rounded-lg overflow-hidden border border-gray-200 mb-3">
                    <img
                      src={getUploadUrl(editFormData.imageUrl)}
                      alt="Current banner"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 right-2">
                      <Badge className="bg-green-500 text-white">
                        Current Image
                      </Badge>
                    </div>
                  </div>
                )}

                {/* Drag and Drop Upload */}
                <div
                  className="relative border-2 border-dashed border-gray-300 hover:border-blue-400 rounded-lg p-6 transition-colors hover:bg-blue-50/50"
                  onDragOver={e => {
                    e.preventDefault();
                    e.currentTarget.classList.add(
                      'border-blue-400',
                      'bg-blue-50'
                    );
                  }}
                  onDragLeave={e => {
                    e.preventDefault();
                    e.currentTarget.classList.remove(
                      'border-blue-400',
                      'bg-blue-50'
                    );
                  }}
                  onDrop={e => {
                    e.preventDefault();
                    e.currentTarget.classList.remove(
                      'border-blue-400',
                      'bg-blue-50'
                    );
                    const files = e.dataTransfer.files;
                    if (files && files[0]) {
                      handleEditImageUpload(files[0]);
                    }
                  }}>
                  <div className="text-center">
                    <Upload className="mx-auto h-10 w-10 text-gray-400 mb-3" />
                    <div className="flex flex-col items-center gap-2">
                      <input
                        type="file"
                        accept={IMAGE_FILE_ACCEPT}
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (file) handleEditImageUpload(file);
                        }}
                        className="hidden"
                        id="edit-image-upload"
                      />
                      <Label
                        htmlFor="edit-image-upload"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md cursor-pointer transition-colors">
                        <Upload className="h-4 w-4" />
                        {editFormData.imageUrl
                          ? 'Change Image'
                          : 'Upload Image'}
                      </Label>
                      <p className="text-xs text-gray-500">
                        or drag and drop • PNG, JPG, GIF, WebP (max. 5MB)
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Link URL */}
              <div className="space-y-2">
                <Label htmlFor="edit-linkUrl" className="text-sm font-medium">
                  Link URL
                </Label>
                <Input
                  id="edit-linkUrl"
                  value={editFormData.linkUrl}
                  onChange={e =>
                    setEditFormData(prev => ({
                      ...prev,
                      linkUrl: e.target.value
                    }))
                  }
                  placeholder="https://example.com"
                  className="border border-input"
                />
              </div>

              {/* Settings */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Position</Label>
                  <Select
                    value={editFormData.position}
                    onValueChange={value =>
                      setEditFormData(prev => ({
                        ...prev,
                        position: value as any
                      }))
                    }>
                    <SelectTrigger className="border border-input">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="top">Top</SelectItem>
                      <SelectItem value="middle">Middle</SelectItem>
                      <SelectItem value="bottom">Bottom</SelectItem>
                      <SelectItem value="sidebar">Sidebar</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Status</Label>
                  <Select
                    value={editFormData.status}
                    onValueChange={value =>
                      setEditFormData(prev => ({
                        ...prev,
                        status: value as any
                      }))
                    }>
                    <SelectTrigger className="border border-input">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                      <SelectItem value="scheduled">Scheduled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Target Audience</Label>
                  <Select
                    value={editFormData.targetAudience}
                    onValueChange={value =>
                      setEditFormData(prev => ({
                        ...prev,
                        targetAudience: value as any
                      }))
                    }>
                    <SelectTrigger className="border border-input">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Users</SelectItem>
                      <SelectItem value="applicants">Applicants</SelectItem>
                      <SelectItem value="employers">Employers</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Category and Tags */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Category</Label>
                  <Select
                    value={editFormData.category}
                    onValueChange={value =>
                      setEditFormData(prev => ({ ...prev, category: value }))
                    }>
                    <SelectTrigger className="border border-input">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(category => (
                        <SelectItem key={category._id} value={category.name}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-tags" className="text-sm font-medium">
                    Tags
                  </Label>
                  <Textarea
                    id="edit-tags"
                    value={editTagsInput}
                    onChange={e => setEditTagsInput(e.target.value)}
                    placeholder="Enter tags separated by commas"
                    rows={2}
                    className="border border-input"
                  />
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-6 border-t border-white/50 bg-gray-50/50 backdrop-blur-sm">
              <div className="flex justify-end gap-3">
                <Button
                  variant="outline"
                  onClick={closeEditModal}
                  className="border-gray-300 hover:bg-gray-50">
                  Cancel
                </Button>
                <Button
                  onClick={updateBanner}
                  className="bg-blue-600 hover:bg-blue-700 text-white">
                  Update Banner
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {showPreviewModal && previewBannerData && (
        <BannerPreview
          banner={previewBannerData}
          isModal={true}
          onClose={() => {
            setShowPreviewModal(false);
            setPreviewBannerData(null);
          }}
        />
      )}
    </>
  );
}
