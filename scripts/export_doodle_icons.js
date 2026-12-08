#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const sourceRoot = process.argv[2];
const outputRoot = process.argv[3];

if (!sourceRoot || !outputRoot) {
  console.error('Usage: node scripts/export_doodle_icons.js <source-icons> <output-directory>');
  process.exit(1);
}

const icons = {
  pencil: 'Pencil2Icon.tsx',
  notes: 'FileNotesIcon.tsx',
  bookmark: 'BookmarkIcon.tsx',
  camera: 'CameraIcon.tsx',
  plane: 'PlaneIcon.tsx',
  map: 'MapIcon.tsx',
  home: 'HomeIcon.tsx',
  coffee: 'CoffeeCup1Icon.tsx',
  hand: 'HandIcon.tsx'
};

fs.mkdirSync(outputRoot, { recursive: true });

for (const [name, filename] of Object.entries(icons)) {
  const source = fs.readFileSync(path.join(sourceRoot, filename), 'utf8');
  const match = source.match(/<svg[\s\S]*?<\/svg>/);

  if (!match) {
    throw new Error(`Could not find SVG markup in ${filename}`);
  }

  const svg = match[0]
    .replace(/\sref=\{ref\}/g, '')
    .replace(/\s\{\.\.\.props\}/g, '')
    .replace(/width=\{size\}/g, 'width="160"')
    .replace(/height=\{size\}/g, 'height="160"')
    .replace(/fill=\{color\}/g, 'fill="#111111"')
    .replace(/clip-path=/g, 'clip-path=')
    .replace(/^<svg/, '<svg aria-hidden="true" focusable="false"');

  fs.writeFileSync(path.join(outputRoot, `${name}.svg`), `${svg}\n`);
}

