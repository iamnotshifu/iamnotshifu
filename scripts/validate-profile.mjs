import { readFileSync, existsSync } from 'node:fs';

const readme = readFileSync('README.md', 'utf8');
const requiredMarkers = [
  '<!-- BLOG-POST-LIST:START -->',
  '<!-- BLOG-POST-LIST:END -->',
];

const errors = [];
for (const marker of requiredMarkers) {
  if (!readme.includes(marker)) errors.push(`README is missing marker: ${marker}`);
}

for (const asset of ['profile/metrics.svg']) {
  if (!existsSync(asset)) errors.push(`Missing generated profile asset: ${asset}`);
}

if (/https:\/\/[^\s)]*\s/.test(readme)) {
  // Catch malformed Markdown URLs with embedded whitespace.
  errors.push('README contains a URL with embedded whitespace.');
}

if (/https?:\/\/[^\s)]*https?:\/\//.test(readme)) {
  errors.push('README contains a malformed URL with a duplicated protocol.');
}

if (errors.length) {
  console.error('Profile validation failed:');
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log('Profile validation passed.');
