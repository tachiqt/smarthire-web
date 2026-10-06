const fs = require('fs');
const f =
  'C:/Users/Mark Vincent Perez/OneDrive/Desktop/IntelliHire-Client/components/reset-password-form.tsx';
let t = fs.readFileSync(f, 'utf8');
t = t.split(
  'relative bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/50 overflow-hidden'
).join('relative surface rounded-2xl overflow-hidden');
t = t.replace(
  /\{\/\* Card Glow Effect \*\/\}\s*<div className="absolute inset-0 rounded-3xl"><\/div>\s*/g,
  ''
);
t = t.replace(
  /bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent/g,
  'text-foreground'
);
t = t.replace(
  /h-12 bg-white\/80 border-gray-200 focus:bg-white focus:border-blue-500 focus:ring-blue-500\/20 transition-all duration-300 rounded-xl backdrop-blur-sm/g,
  'h-12 input-readable rounded-lg'
);
t = t.replace(
  /pr-12 h-12 bg-white\/80 border-gray-200 focus:bg-white focus:border-blue-500 focus:ring-blue-500\/20 transition-all duration-300 rounded-xl backdrop-blur-sm/g,
  'pr-12 h-12 input-readable rounded-lg'
);
fs.writeFileSync(f, t);
console.log('reset form updated');
