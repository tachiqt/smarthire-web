export interface Banner {
  _id: string;
  title: string;
  description: string;
  imageUrl: string;
  linkUrl: string;
  position: 'top' | 'middle' | 'bottom' | 'sidebar';
  status: 'active' | 'inactive' | 'scheduled';
  priority: number;
  startDate?: string;
  endDate?: string;
  startDateTime?: string;
  endDateTime?: string;
  timezone?: string;
  recurring?: boolean;
  recurringPattern?: 'none' | 'daily' | 'weekly' | 'monthly';
  category?: string;
  tags?: string[];
  targetAudience: 'all' | 'applicants' | 'employers' | 'admin';
  clicks: number;
  impressions: number;
  createdAt: string;
  updatedAt: string;
}

export interface BannerTemplate {
  _id: string;
  name: string;
  description: string;
  category: string;
  templateData: {
    title: string;
    description: string;
    imageUrl: string;
    linkUrl?: string;
    position: string;
    priority: number;
    targetAudience: string;
  };
  usageCount: number;
  createdAt: string;
}