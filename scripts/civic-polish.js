const fs = require('fs');
const path = require('path');

const files = [
  'components/forgot-password-form.tsx',
  'components/reset-password-form.tsx',
  'components/shared-sidebar.tsx',
  'components/main-header.tsx',
  'components/jobs-section.tsx',
  'components/modern-jobs-page.tsx',
  'app/dashboard/admin/layout.tsx',
  'app/dashboard/employer/layout.tsx',
  'app/dashboard/applicant/layout.tsx'
].map(
  f =>
    path.join(
      'C:/Users/Mark Vincent Perez/OneDrive/Desktop/IntelliHire-Client',
      f
    )
);

const hsl = 'hsl(192_72%_22%)';
const reps = [
  [
    `bg-gradient-to-r from-primary to-[${hsl}] hover:from-primary/90 hover:to-primary text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-0.5 rounded-xl group`,
    'cta-primary font-semibold rounded-lg group'
  ],
  [
    `bg-gradient-to-r from-primary to-[${hsl}] text-white shadow-lg`,
    'bg-primary text-primary-foreground shadow-sm'
  ],
  [
    `bg-gradient-to-r from-primary to-[${hsl}] text-white shadow-lg transform scale-[1.02]`,
    'bg-primary text-primary-foreground shadow-sm'
  ],
  [
    `bg-gradient-to-r from-primary to-[${hsl}]`,
    'bg-primary'
  ],
  ['hover:from-primary/90 hover:to-primary', 'hover:bg-primary/90'],
  ['group-hover:bg-purple-200', 'group-hover:bg-secondary'],
  [
    'bg-gradient-to-br from-gray-50 via-white to-blue-50',
    'page-shell'
  ],
  [
    'absolute top-40 right-20 w-72 h-72 bg-transparent rounded-full blur-3xl animate-float',
    'hidden'
  ],
  [
    'absolute top-40 right-20 w-72 h-72 bg-transparent rounded-full animate-float',
    'hidden'
  ]
];

for (const f of files) {
  if (!fs.existsSync(f)) {
    console.log('missing', f);
    continue;
  }
  let t = fs.readFileSync(f, 'utf8');
  const before = t;
  for (const [a, b] of reps) t = t.split(a).join(b);
  if (t !== before) {
    fs.writeFileSync(f, t);
    console.log('updated', path.basename(f));
  } else {
    console.log('unchanged', path.basename(f));
  }
}
