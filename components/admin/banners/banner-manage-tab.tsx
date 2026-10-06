'use client';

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
  Calendar,
  Target,
  Plus,
  CheckCircle,
  TrendingUp,
  LayoutGrid,
  List,
  X
} from 'lucide-react';
import { getUploadUrl } from '@/lib/media-url';
import { useBannerAdmin } from './banner-admin-provider';
import { cn } from '@/lib/utils';

export default function BannerManageTab() {
  const {
    banners,
    filteredBanners,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    positionFilter,
    setPositionFilter,
    categoryFilter,
    setCategoryFilter,
    tagFilter,
    setTagFilter,
    viewMode,
    setViewMode,
    selectedBanners,
    toggleBannerSelection,
    selectAllBanners,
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
    setSelectedBanners,
    setActiveTab,
    calculateCTR
  } = useBannerAdmin();

  const hasFilters =
    Boolean(searchTerm) ||
    Boolean(statusFilter) ||
    Boolean(positionFilter) ||
    Boolean(categoryFilter) ||
    Boolean(tagFilter);

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('');
    setPositionFilter('');
    setCategoryFilter('');
    setTagFilter('');
  };

  return (
    <TabsContent value="manage" className="mt-0 space-y-5 outline-none">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search banners..."
            className="pl-9"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={statusFilter || 'all'}
            onValueChange={v => setStatusFilter(v === 'all' ? '' : v)}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={positionFilter || 'all'}
            onValueChange={v => setPositionFilter(v === 'all' ? '' : v)}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Position" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All positions</SelectItem>
              <SelectItem value="top">Top</SelectItem>
              <SelectItem value="middle">Middle</SelectItem>
              <SelectItem value="bottom">Bottom</SelectItem>
              <SelectItem value="sidebar">Sidebar</SelectItem>
            </SelectContent>
          </Select>

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="mr-1 h-4 w-4" />
              Clear
            </Button>
          )}

          <div className="flex items-center rounded-lg border border-border bg-muted/40 p-1">
            <Button
              type="button"
              variant={viewMode === 'cards' ? 'secondary' : 'ghost'}
              size="icon"
              className="h-8 w-8"
              onClick={() => setViewMode('cards')}
              aria-label="Card view">
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant={viewMode === 'list' ? 'secondary' : 'ghost'}
              size="icon"
              className="h-8 w-8"
              onClick={() => setViewMode('list')}
              aria-label="List view">
              <List className="h-4 w-4" />
            </Button>
          </div>

          <Button variant="outline" size="sm" onClick={fetchBannerData}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Showing {filteredBanners.length} of {banners.length} banner
          {banners.length === 1 ? '' : 's'}
        </span>
        {filteredBanners.length > 0 && (
          <button
            type="button"
            onClick={selectAllBanners}
            className="inline-flex items-center gap-2 hover:text-foreground">
            {selectedBanners.length === filteredBanners.length ? (
              <CheckSquare className="h-4 w-4 text-primary" />
            ) : (
              <Square className="h-4 w-4" />
            )}
            Select all
          </button>
        )}
      </div>

      {selectedBanners.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
          <span className="text-sm font-medium">
            {selectedBanners.length} selected
          </span>
          <Select value={bulkAction || 'none'} onValueChange={v => setBulkAction(v === 'none' ? '' : v)}>
            <SelectTrigger className="h-8 w-[150px] bg-background">
              <SelectValue placeholder="Bulk action" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Choose action</SelectItem>
              <SelectItem value="activate">Activate</SelectItem>
              <SelectItem value="deactivate">Deactivate</SelectItem>
              <SelectItem value="delete">Delete</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" onClick={handleBulkAction} disabled={!bulkAction}>
            Apply
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedBanners([])}>
            Cancel
          </Button>
        </div>
      )}

      {filteredBanners.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-6 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-muted">
            <ImageIcon className="h-7 w-7 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            {hasFilters ? 'No matching banners' : 'No banners yet'}
          </h3>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {hasFilters
              ? 'Try different search terms or filters.'
              : 'Publish your first promotional banner to get started.'}
          </p>
          {hasFilters ? (
            <Button variant="outline" className="mt-6" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : (
            <Button className="mt-6" onClick={() => setActiveTab('create')}>
              <Plus className="mr-2 h-4 w-4" />
              Create banner
            </Button>
          )}
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredBanners.map(banner => (
            <article
              key={banner._id}
              className="group relative overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-shadow hover:shadow-md">
              <div className="absolute left-3 top-3 z-10">
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="h-8 w-8 bg-background/90 shadow-sm"
                  onClick={() => toggleBannerSelection(banner._id)}>
                  {selectedBanners.includes(banner._id) ? (
                    <CheckSquare className="h-4 w-4 text-primary" />
                  ) : (
                    <Square className="h-4 w-4 text-muted-foreground" />
                  )}
                </Button>
              </div>

              <div className="relative aspect-[16/5] overflow-hidden bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getUploadUrl(banner.imageUrl)}
                  alt={banner.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                <div className="absolute right-3 top-3">
                  <Badge className={cn('text-xs', getStatusColor(banner.status))}>
                    {getStatusIcon(banner.status)}
                    {banner.status.charAt(0).toUpperCase() + banner.status.slice(1)}
                  </Badge>
                </div>
                <div className="absolute bottom-3 left-3">
                  <Badge variant="secondary" className="text-xs capitalize">
                    {getPositionIcon(banner.position)}
                    {banner.position}
                  </Badge>
                </div>
              </div>

              <div className="space-y-3 p-4">
                <div>
                  <h4 className="line-clamp-1 font-semibold text-foreground">
                    {banner.title}
                  </h4>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    {banner.description}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Target className="h-3.5 w-3.5" />
                      {banner.clicks}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      {banner.impressions}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <TrendingUp className="h-3.5 w-3.5" />
                      {calculateCTR(banner.clicks, banner.impressions)}%
                    </span>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    P{banner.priority}
                  </Badge>
                </div>

                {banner.status === 'scheduled' && (() => {
                  const scheduleInfo = formatScheduleInfo(banner);
                  return scheduleInfo ? (
                    <div className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                      <div className="mb-1 flex items-center gap-1 font-medium text-foreground">
                        <Calendar className="h-3.5 w-3.5" />
                        Scheduled
                      </div>
                      <div>Start: {scheduleInfo.start}</div>
                      <div>End: {scheduleInfo.end}</div>
                    </div>
                  ) : null;
                })()}

                <div className="flex items-center justify-between border-t border-border pt-3">
                  <span className="text-xs text-muted-foreground">
                    {formatDate(banner.createdAt)}
                  </span>
                  <div className="flex items-center gap-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openPreview(banner)}
                      aria-label="Preview">
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openEditModal(banner)}
                      aria-label="Edit">
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => toggleBannerStatus(banner._id)}
                      aria-label="Toggle status">
                      <CheckCircle className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openSchedulingModal(banner)}
                      aria-label="Schedule">
                      <Calendar className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openDuplicateModal(banner)}
                      aria-label="Duplicate">
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openVersionModal(banner)}
                      aria-label="Versions">
                      <History className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => deleteBanner(banner._id)}
                      aria-label="Delete">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/40">
                <tr>
                  <th className="w-10 px-4 py-3" />
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Banner
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Position
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Performance
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Priority
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Created
                  </th>
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredBanners.map(banner => (
                  <tr key={banner._id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => toggleBannerSelection(banner._id)}>
                        {selectedBanners.includes(banner._id) ? (
                          <CheckSquare className="h-4 w-4 text-primary" />
                        ) : (
                          <Square className="h-4 w-4 text-muted-foreground" />
                        )}
                      </Button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex min-w-[220px] items-center gap-3">
                        <div className="h-10 w-16 shrink-0 overflow-hidden rounded-md bg-muted">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={getUploadUrl(banner.imageUrl)}
                            alt={banner.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {banner.title}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {banner.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={cn('text-xs', getStatusColor(banner.status))}>
                        {getStatusIcon(banner.status)}
                        {banner.status.charAt(0).toUpperCase() + banner.status.slice(1)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 capitalize text-muted-foreground">
                      {banner.position}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3 text-muted-foreground">
                        <span>{banner.clicks} clicks</span>
                        <span>{banner.impressions} views</span>
                        <span>
                          {calculateCTR(banner.clicks, banner.impressions)}% CTR
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">{banner.priority}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatDate(banner.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-0.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => openPreview(banner)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => openEditModal(banner)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => toggleBannerStatus(banner._id)}>
                          <CheckCircle className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => deleteBanner(banner._id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </TabsContent>
  );
}
