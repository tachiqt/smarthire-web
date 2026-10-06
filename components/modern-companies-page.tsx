'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Search,
  MapPin,
  Building2,
  Filter,
  X,
  Loader2,
  Briefcase,
  CheckCircle,
  Globe,
  Mail,
  Phone,
  Grid3X3,
  List,
  Landmark,
  Wifi,
  ExternalLink
} from 'lucide-react';
import { companyAPI } from '@/lib/api-service';
import { getUploadUrl } from '@/lib/media-url';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import {
  PaginationControls
} from '@/components/pagination-controls';

const COMPANIES_PAGE_SIZE = 12;

interface Company {
  _id: string;
  name: string;
  logo?: string;
  description?: string;
  industry?: string;
  website?: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: {
    street?: string;
    city?: string;
    province?: string;
    zipCode?: string;
  };
  isGovernment?: boolean;
  isVerified?: boolean;
  createdAt: string;
  jobCount?: number;
  isHiring?: boolean;
  allowsRemote?: boolean;
}

type TabKey = 'all' | 'hiring' | 'government' | 'verified';

interface FilterState {
  search: string;
  industry: string;
  location: string;
  isHiring: boolean | null;
  isVerified: boolean | null;
  isGovernment: boolean | null;
  allowsRemote: boolean | null;
  sort: string;
}

const DEFAULT_FILTERS: FilterState = {
  search: '',
  industry: '',
  location: '',
  isHiring: null,
  isVerified: null,
  isGovernment: null,
  allowsRemote: null,
  sort: '-createdAt'
};

function formatLocation(company: Company) {
  const city = company.address?.city?.trim();
  const province = company.address?.province?.trim();
  if (city && province) return `${city}, ${province}`;
  return city || province || 'Location not specified';
}

export function ModernCompaniesPage({
  variant = 'public',
  basePath = '/companies',
  jobsBasePath = '/jobs'
}: {
  variant?: 'public' | 'dashboard';
  basePath?: string;
  jobsBasePath?: string;
} = {}) {
  const router = useRouter();
  const isDashboard = variant === 'dashboard';
  void basePath;
  const [companies, setCompanies] = useState<Company[]>([]);
  const [industries, setIndustries] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageLoading, setPageLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCompanies, setTotalCompanies] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [showCompanyDetails, setShowCompanyDetails] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [debouncedLocation, setDebouncedLocation] = useState('');

  const buildQuery = useCallback(
    (pageNum: number) => {
      const params: Record<string, string | number> = {
        limit: COMPANIES_PAGE_SIZE,
        page: pageNum,
        sort: filters.sort || '-createdAt'
      };

      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (filters.industry) params.industry = filters.industry;
      if (debouncedLocation.trim())
        params.location = debouncedLocation.trim();

      const isHiring =
        activeTab === 'hiring' ? true : filters.isHiring;
      const isGovernment =
        activeTab === 'government' ? true : filters.isGovernment;
      const isVerified =
        activeTab === 'verified' ? true : filters.isVerified;

      if (isHiring === true) params.hiring = 'true';
      if (isVerified === true) params.isVerified = 'true';
      if (isGovernment === true) params.isGovernment = 'true';
      if (filters.allowsRemote === true) params.allowsRemote = 'true';

      return params;
    },
    [filters, debouncedSearch, debouncedLocation, activeTab]
  );

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(filters.search), 350);
    return () => clearTimeout(t);
  }, [filters.search]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedLocation(filters.location), 350);
    return () => clearTimeout(t);
  }, [filters.location]);

  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        setLoading(true);
        const res = await companyAPI.getCompanies(buildQuery(1));
        const data = res.companies || res;
        setCompanies(Array.isArray(data) ? data : []);
        setPage(1);
        setTotalCompanies(res.total ?? (Array.isArray(data) ? data.length : 0));
        setTotalPages(
          Math.max(
            1,
            Number(res.totalPages) ||
              Math.ceil(
                (res.total ?? (Array.isArray(data) ? data.length : 0)) /
                  COMPANIES_PAGE_SIZE
              ) ||
              1
          )
        );
        if (Array.isArray(res.industries)) {
          setIndustries(res.industries.filter(Boolean));
        }
      } catch (error) {
        console.error('Error loading companies:', error);
        toast.error('Failed to load companies');
      } finally {
        setLoading(false);
      }
    };

    fetchCompanies();
  }, [buildQuery]);

  const goToPage = async (nextPage: number) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return;

    try {
      setPageLoading(true);
      const res = await companyAPI.getCompanies(buildQuery(nextPage));
      const data = res.companies || [];
      setCompanies(Array.isArray(data) ? data : []);
      setPage(nextPage);
      setTotalCompanies(res.total ?? data.length);
      setTotalPages(
        Math.max(
          1,
          Number(res.totalPages) ||
            Math.ceil((res.total ?? data.length) / COMPANIES_PAGE_SIZE) ||
            1
        )
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      console.error('Error loading companies page:', error);
      toast.error('Failed to load companies');
    } finally {
      setPageLoading(false);
    }
  };

  const handleCompanyClick = (company: Company) => {
    setSelectedCompany(company);
    setShowCompanyDetails(true);
  };

  const closeCompanyDetails = () => {
    setShowCompanyDetails(false);
    setSelectedCompany(null);
  };

  const clearFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setActiveTab('all');
  };

  const activeFilterCount = [
    filters.industry,
    filters.location,
    filters.isHiring === true,
    filters.isVerified === true,
    filters.isGovernment === true,
    filters.allowsRemote === true
  ].filter(Boolean).length;

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'hiring', label: 'Hiring' },
    { key: 'government', label: 'Government' },
    { key: 'verified', label: 'Verified' }
  ];

  return (
    <div
      className={
        isDashboard
          ? 'bg-transparent'
          : 'min-h-[70vh] bg-gradient-to-b from-slate-50 via-background to-background'
      }>
      <div
        className={
          isDashboard
            ? 'w-full'
            : 'w-full px-3 py-6 sm:px-4 md:px-5 md:py-8 lg:px-6'
        }>
        {/* Hero */}
        <div className={isDashboard ? 'mb-6' : 'mb-8 md:mb-10'}>
          {!isDashboard && (
            <>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-primary">
                Sto. Tomas PESO
              </p>
              <h1 className="font-display mb-2 text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">
                Discover Companies
              </h1>
              <p className="mb-6 max-w-2xl text-base text-muted-foreground md:text-lg">
                Explore employers hiring in Sto. Tomas and beyond — filter by
                industry, location, and open roles.
              </p>
            </>
          )}

          <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm md:p-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by name, industry, or description..."
                  value={filters.search}
                  onChange={e =>
                    setFilters(prev => ({ ...prev, search: e.target.value }))
                  }
                  className="h-12 rounded-xl border-border/50 bg-muted/40 pl-10 text-base"
                />
              </div>
              <div className="relative md:w-56">
                <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="City or province"
                  value={filters.location}
                  onChange={e =>
                    setFilters(prev => ({ ...prev, location: e.target.value }))
                  }
                  className="h-12 rounded-xl border-border/50 bg-muted/40 pl-10"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                className="h-12 gap-2 rounded-xl lg:hidden"
                onClick={() => setShowFilters(v => !v)}>
                <Filter className="h-4 w-4" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                    {activeFilterCount}
                  </span>
                )}
              </Button>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-2">
                {tabs.map(tab => (
                  <Button
                    key={tab.key}
                    type="button"
                    size="sm"
                    variant={activeTab === tab.key ? 'default' : 'outline'}
                    onClick={() => setActiveTab(tab.key)}
                    className="rounded-xl">
                    {tab.label}
                  </Button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <div className="flex rounded-xl border border-border/60 bg-muted/30 p-0.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={viewMode === 'grid' ? 'default' : 'ghost'}
                    onClick={() => setViewMode('grid')}
                    className="h-8 rounded-lg px-2.5">
                    <Grid3X3 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={viewMode === 'list' ? 'default' : 'ghost'}
                    onClick={() => setViewMode('list')}
                    className="h-8 rounded-lg px-2.5">
                    <List className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-8 lg:flex-row">
          {/* Filters sidebar */}
          <aside
            className={`${
              showFilters ? 'block' : 'hidden'
            } lg:block lg:w-72 xl:w-80 lg:sticky lg:top-20 lg:self-start`}>
            <div className="space-y-6 rounded-2xl border border-border/60 bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-foreground">
                  Filters
                </h3>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-xs font-semibold text-primary hover:underline">
                    Clear all
                  </button>
                )}
              </div>

              <div className="space-y-3">
                <Label className="text-sm font-semibold text-foreground">
                  Industry
                </Label>
                <Select
                  value={filters.industry || 'all'}
                  onValueChange={value =>
                    setFilters(prev => ({
                      ...prev,
                      industry: value === 'all' ? '' : value
                    }))
                  }>
                  <SelectTrigger className="h-11 rounded-xl border-border/50 bg-muted/40">
                    <SelectValue placeholder="All industries" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All industries</SelectItem>
                    {industries.map(industry => (
                      <SelectItem key={industry} value={industry}>
                        {industry}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <hr className="border-border/70" />

              <div className="space-y-3">
                <Label className="text-sm font-semibold text-foreground">
                  Sort by
                </Label>
                <Select
                  value={filters.sort}
                  onValueChange={value =>
                    setFilters(prev => ({ ...prev, sort: value }))
                  }>
                  <SelectTrigger className="h-11 rounded-xl border-border/50 bg-muted/40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="-createdAt">Newest first</SelectItem>
                    <SelectItem value="createdAt">Oldest first</SelectItem>
                    <SelectItem value="name">Name A–Z</SelectItem>
                    <SelectItem value="-name">Name Z–A</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <hr className="border-border/70" />

              <div className="space-y-3">
                <Label className="text-sm font-semibold text-foreground">
                  Quick filters
                </Label>
                <div className="space-y-2.5">
                  <div className="flex items-center space-x-2.5">
                    <Checkbox
                      id="filter-hiring"
                      checked={filters.isHiring === true}
                      disabled={activeTab === 'hiring'}
                      onCheckedChange={checked =>
                        setFilters(prev => ({
                          ...prev,
                          isHiring: checked ? true : null
                        }))
                      }
                    />
                    <Label
                      htmlFor="filter-hiring"
                      className="cursor-pointer text-sm font-normal text-muted-foreground">
                      Hiring now
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2.5">
                    <Checkbox
                      id="filter-verified"
                      checked={filters.isVerified === true}
                      disabled={activeTab === 'verified'}
                      onCheckedChange={checked =>
                        setFilters(prev => ({
                          ...prev,
                          isVerified: checked ? true : null
                        }))
                      }
                    />
                    <Label
                      htmlFor="filter-verified"
                      className="cursor-pointer text-sm font-normal text-muted-foreground">
                      Verified only
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2.5">
                    <Checkbox
                      id="filter-government"
                      checked={filters.isGovernment === true}
                      disabled={activeTab === 'government'}
                      onCheckedChange={checked =>
                        setFilters(prev => ({
                          ...prev,
                          isGovernment: checked ? true : null
                        }))
                      }
                    />
                    <Label
                      htmlFor="filter-government"
                      className="cursor-pointer text-sm font-normal text-muted-foreground">
                      Government
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2.5">
                    <Checkbox
                      id="filter-remote"
                      checked={filters.allowsRemote === true}
                      onCheckedChange={checked =>
                        setFilters(prev => ({
                          ...prev,
                          allowsRemote: checked ? true : null
                        }))
                      }
                    />
                    <Label
                      htmlFor="filter-remote"
                      className="cursor-pointer text-sm font-normal text-muted-foreground">
                      Offers remote roles
                    </Label>
                  </div>
                </div>
              </div>
            </div>
          </aside>

          {/* Results */}
          <div className="min-w-0 flex-1">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-foreground">
                  Companies
                  <span className="ml-2 text-base font-semibold text-muted-foreground">
                    ({totalCompanies.toLocaleString()})
                  </span>
                </h2>
                <p className="text-sm text-muted-foreground">
                  {activeTab === 'all' && 'Browse all employers'}
                  {activeTab === 'hiring' && 'Companies with open positions'}
                  {activeTab === 'government' && 'Government agencies'}
                  {activeTab === 'verified' && 'Verified employers'}
                </p>
              </div>
              {activeFilterCount > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={clearFilters}
                  className="rounded-xl">
                  <X className="mr-1.5 h-3.5 w-3.5" />
                  Clear filters
                </Button>
              )}
            </div>

            {loading ? (
              <div className="flex h-64 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="ml-3 text-muted-foreground">
                  Loading companies...
                </span>
              </div>
            ) : companies.length === 0 ? (
              <div className="rounded-2xl border border-border/60 bg-card px-6 py-16 text-center shadow-sm">
                <Building2 className="mx-auto mb-4 h-14 w-14 text-muted-foreground/40" />
                <p className="font-display text-lg font-bold text-foreground">
                  No companies found
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Try adjusting your search or filters.
                </p>
                <Button
                  variant="outline"
                  onClick={clearFilters}
                  className="mt-5 rounded-xl">
                  Clear all filters
                </Button>
              </div>
            ) : (
              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3'
                    : 'space-y-3'
                }>
                {companies.map((company, index) => (
                  <motion.button
                    key={company._id}
                    type="button"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.3) }}
                    onClick={() => handleCompanyClick(company)}
                    className={`group w-full rounded-2xl border border-border/60 bg-card text-left shadow-sm transition hover:border-primary/40 hover:shadow-md ${
                      viewMode === 'list'
                        ? 'flex items-start gap-4 p-4'
                        : 'flex flex-col p-5'
                    }`}>
                    <div
                      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted ${
                        viewMode === 'list' ? 'h-14 w-14' : 'mb-4 h-16 w-16'
                      }`}>
                      {company.logo ? (
                        <img
                          src={getUploadUrl(company.logo)}
                          alt={company.name}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <Building2 className="h-7 w-7 text-muted-foreground" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex flex-wrap items-start gap-2">
                        <h3 className="font-display text-base font-bold text-foreground transition-colors group-hover:text-primary">
                          {company.name}
                        </h3>
                        {company.isVerified && (
                          <Badge
                            variant="secondary"
                            className="gap-1 text-[10px]">
                            <CheckCircle className="h-3 w-3" />
                            Verified
                          </Badge>
                        )}
                        {company.isGovernment && (
                          <Badge
                            variant="outline"
                            className="gap-1 text-[10px]">
                            <Landmark className="h-3 w-3" />
                            Government
                          </Badge>
                        )}
                      </div>

                      <p className="truncate text-sm font-medium text-muted-foreground">
                        {company.industry || 'Industry not specified'}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {formatLocation(company)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Briefcase className="h-3.5 w-3.5" />
                          {company.jobCount ?? 0} open{' '}
                          {(company.jobCount ?? 0) === 1 ? 'job' : 'jobs'}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {company.isHiring && (
                          <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 text-[10px]">
                            Hiring
                          </Badge>
                        )}
                        {company.allowsRemote && (
                          <Badge className="bg-sky-100 text-sky-800 hover:bg-sky-100 gap-1 text-[10px]">
                            <Wifi className="h-3 w-3" />
                            Remote hiring
                          </Badge>
                        )}
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            )}

            <PaginationControls
              page={page}
              totalPages={totalPages}
              onPageChange={goToPage}
              loading={pageLoading}
              className="mt-8"
            />
          </div>
        </div>
      </div>

      {/* Company details modal */}
      <AnimatePresence>
        {showCompanyDetails && selectedCompany && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            onClick={closeCompanyDetails}>
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border/60 bg-card shadow-2xl">
              <div className="relative border-b border-border/60 bg-gradient-to-br from-primary to-[hsl(192_72%_22%)] p-6 text-primary-foreground">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={closeCompanyDetails}
                  className="absolute right-3 top-3 text-primary-foreground hover:bg-white/15">
                  <X className="h-5 w-5" />
                </Button>

                <div className="flex items-start gap-4 pr-10">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/15">
                    {selectedCompany.logo ? (
                      <img
                        src={getUploadUrl(selectedCompany.logo)}
                        alt={selectedCompany.name}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <Building2 className="h-8 w-8" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-xl font-bold sm:text-2xl">
                      {selectedCompany.name}
                    </h2>
                    <p className="mt-1 text-sm text-primary-foreground/80">
                      {selectedCompany.industry || 'Industry not specified'}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {selectedCompany.isVerified && (
                        <Badge className="gap-1 bg-white/20 text-white hover:bg-white/20">
                          <CheckCircle className="h-3 w-3" />
                          Verified
                        </Badge>
                      )}
                      {selectedCompany.isGovernment && (
                        <Badge className="gap-1 bg-white/20 text-white hover:bg-white/20">
                          <Landmark className="h-3 w-3" />
                          Government
                        </Badge>
                      )}
                      {selectedCompany.allowsRemote && (
                        <Badge className="gap-1 bg-white/20 text-white hover:bg-white/20">
                          <Wifi className="h-3 w-3" />
                          Remote hiring
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="overflow-y-auto p-6 space-y-5">
                <div>
                  <h3 className="mb-2 font-display text-sm font-bold uppercase tracking-[0.08em] text-muted-foreground">
                    About
                  </h3>
                  <p className="text-sm leading-relaxed text-foreground">
                    {selectedCompany.description?.trim() ||
                      'No description available for this company.'}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border/60 bg-muted/30 p-4 space-y-2.5 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="h-4 w-4 shrink-0" />
                      <span>{formatLocation(selectedCompany)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Briefcase className="h-4 w-4 shrink-0" />
                      <span>
                        {selectedCompany.jobCount ?? 0} open{' '}
                        {(selectedCompany.jobCount ?? 0) === 1 ? 'job' : 'jobs'}
                      </span>
                    </div>
                    {selectedCompany.website && (
                      <a
                        href={
                          selectedCompany.website.startsWith('http')
                            ? selectedCompany.website
                            : `https://${selectedCompany.website}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-primary hover:underline">
                        <Globe className="h-4 w-4 shrink-0" />
                        Visit website
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <div className="rounded-xl border border-border/60 bg-muted/30 p-4 space-y-2.5 text-sm">
                    {selectedCompany.contactEmail && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Mail className="h-4 w-4 shrink-0" />
                        <span className="truncate">
                          {selectedCompany.contactEmail}
                        </span>
                      </div>
                    )}
                    {selectedCompany.contactPhone && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Phone className="h-4 w-4 shrink-0" />
                        <span>{selectedCompany.contactPhone}</span>
                      </div>
                    )}
                    {!selectedCompany.contactEmail &&
                      !selectedCompany.contactPhone && (
                        <p className="text-muted-foreground">
                          No public contact details listed.
                        </p>
                      )}
                  </div>
                </div>
              </div>

              <div className="shrink-0 border-t border-border/60 bg-card px-5 py-4 sm:px-6">
                <Button
                  size="lg"
                  className="h-11 w-full rounded-xl"
                  onClick={() => {
                    closeCompanyDetails();
                    router.push(
                      `${jobsBasePath}?company=${selectedCompany._id}`
                    );
                  }}>
                  <Briefcase className="mr-2 h-4 w-4" />
                  View open jobs ({selectedCompany.jobCount ?? 0})
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default ModernCompaniesPage;
