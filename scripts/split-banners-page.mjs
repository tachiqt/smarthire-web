import fs from 'fs';
import path from 'path';

const root = path.resolve('app/dashboard/admin/banners');
const srcPath = path.join(root, 'page.tsx');
const outDir = path.resolve('components/admin/banners');
const lines = fs.readFileSync(srcPath, 'utf8').split(/\r?\n/);

fs.mkdirSync(outDir, { recursive: true });

const slice = (start, end) => lines.slice(start - 1, end).join('\n');

// Shared types
fs.writeFileSync(
  path.join(outDir, 'types.ts'),
  `export type BannerPosition = 'top' | 'middle' | 'bottom' | 'sidebar';
export type BannerStatus = 'active' | 'inactive' | 'scheduled';
export type BannerAudience = 'all' | 'applicants' | 'employers' | 'admin';

export interface Banner {
  _id: string;
  title: string;
  description: string;
  imageUrl: string;
  linkUrl: string;
  position: BannerPosition;
  status: BannerStatus;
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
  targetAudience: BannerAudience;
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

export interface BannerCategory {
  _id: string;
  name: string;
  color?: string;
}
`
);

// Utils extracted from original helpers
fs.writeFileSync(
  path.join(outDir, 'utils.ts'),
  slice(970, 1027)
    .replace(/^  const /gm, 'export function ')
    .replace(/ = \(.*\) => \{/g, '(')
    .replace(/ = async \(/g, 'export async function ')
    + '\n'
);

console.log('Wrote types.ts and utils.ts');
console.log('Total lines in source:', lines.length);
