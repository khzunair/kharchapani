#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

// Copy generated folder to dist
const src = path.join(__dirname, 'generated');
const dst = path.join(__dirname, 'dist', 'generated');

function copyDir(src, dst) {
  if (!fs.existsSync(dst)) {
    fs.mkdirSync(dst, { recursive: true });
  }
  const files = fs.readdirSync(src);
  files.forEach(file => {
    const srcPath = path.join(src, file);
    const dstPath = path.join(dst, file);
    const stat = fs.statSync(srcPath);
    if (stat.isDirectory()) {
      copyDir(srcPath, dstPath);
    } else {
      fs.copyFileSync(srcPath, dstPath);
    }
  });
}

try {
  copyDir(src, dst);
  console.log('✓ Generated folder copied to dist/');
} catch (err) {
  console.error('Failed to copy generated folder:', err.message);
  process.exit(1);
}
