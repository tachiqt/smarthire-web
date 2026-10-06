const fs = require('fs');
const path = require('path');
const root =
  'C:/Users/Mark Vincent Perez/OneDrive/Desktop/IntelliHire-Client';

function walk(d, acc = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory() && e.name !== 'node_modules' && e.name !== '.next')
      walk(p, acc);
    else if (/\.(tsx|jsx)$/.test(e.name)) acc.push(p);
  }
  return acc;
}

const files = walk(path.join(root, 'app/dashboard')).concat([
  path.join(root, 'components/hero-section.tsx'),
  path.join(root, 'components/landing-page.tsx'),
  path.join(root, 'components/cta-section.tsx'),
  path.join(root, 'components/features-section.tsx'),
  path.join(root, 'components/job-categories.tsx'),
  path.join(root, 'components/jobs-section.tsx'),
  path.join(root, 'components/government-jobs.tsx'),
  path.join(root, 'app/login/page.tsx'),
  path.join(root, 'app/register/page.tsx')
]);

const reps = [
  [/bg-gradient-to-br from-gray-50 via-white to-blue-50/g, 'page-shell'],
  [/bg-gradient-to-br from-slate-50 to-blue-50/g, 'page-shell'],
  [/from-blue-600 to-blue-700/g, 'from-primary to-[hsl(192_72%_22%)]'],
  [
    /hover:from-blue-700 hover:to-blue-800/g,
    'hover:from-primary/90 hover:to-primary'
  ],
  [/from-blue-500 to-blue-600/g, 'from-primary to-[hsl(192_72%_22%)]'],
  [/from-blue-500 to-purple-600/g, 'from-primary to-[hsl(192_72%_22%)]'],
  [/from-blue-500 to-purple-500/g, 'from-primary to-primary'],
  [/from-blue-700 to-purple-600/g, 'from-primary to-primary'],
  [/from-blue-600 to-purple-600/g, 'from-primary to-primary'],
  [/from-blue-50 to-purple-50/g, 'from-secondary to-secondary'],
  [/bg-blue-300\/20/g, 'bg-primary/10'],
  [/bg-purple-300\/15/g, 'bg-transparent'],
  [/bg-pink-300\/20/g, 'bg-transparent'],
  [/bg-green-300\/15/g, 'bg-transparent'],
  [/bg-yellow-300\/10/g, 'bg-accent/10'],
  [/text-purple-600/g, 'text-primary'],
  [/text-purple-700/g, 'text-primary'],
  [/text-purple-800/g, 'text-foreground'],
  [/bg-purple-50/g, 'bg-secondary'],
  [/bg-purple-100/g, 'bg-secondary'],
  [/bg-purple-600/g, 'bg-primary'],
  [/border-purple-200/g, 'border-border'],
  [
    /from-blue-500\/10 via-purple-500\/5 to-pink-500\/10/g,
    'from-secondary to-background'
  ]
];

let total = 0;
for (const f of files) {
  if (!fs.existsSync(f)) continue;
  let t = fs.readFileSync(f, 'utf8');
  let n = 0;
  for (const [a, b] of reps) {
    const c = (t.match(a) || []).length;
    if (c) {
      t = t.replace(a, b);
      n += c;
    }
  }
  if (n) {
    fs.writeFileSync(f, t);
    console.log(path.relative(root, f), n);
    total += n;
  }
}
console.log('total', total);
