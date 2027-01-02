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

// Inspect actual Markdown destinations and HTML URL attributes. Avoid
// scanning arbitrary README text, which can produce false positives.
const destinations = [];
for (const match of readme.matchAll(/\]\(([^)]+)\)/g)) {
  destinations.push(match[1].trim());
}
for (const match of readme.matchAll(/\b(?:href|src)=["']([^"']+)["']/gi)) {
  destinations.push(match[1].trim());
}

for (const destination of destinations) {
  if (/^https?:\/\//i.test(destination) && /\s/.test(destination)) {
    errors.push(`URL contains embedded whitespace: ${destination}`);
  }
  if (/https?:\/\/.*https?:\/\//i.test(destination)) {
    errors.push(`URL contains a duplicated protocol: ${destination}`);
  }
}

if (errors.length) {
  console.error('Profile validation failed:');
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Profile validation passed (${destinations.length} links checked).`);
