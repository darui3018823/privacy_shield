#!/usr/bin/env node

/* eslint-env node */

const fs = require('fs');
const path = require('path');

const packagePath = path.join(__dirname, 'package.json');
const manifestPath = path.join(__dirname, 'manifest.json');

const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));

const currentVersion = packageJson.version;
const versionParts = currentVersion.split('.');
let [major, minor, patch] = versionParts.map(Number);

const arg = process.argv[2];

switch (arg) {
  case 'major':
    major++;
    minor = 0;
    patch = 0;
    break;
  case 'minor':
    minor++;
    patch = 0;
    break;
  case 'patch':
  default:
    patch++;
    break;
}

const newVersion = `${major}.${minor}.${patch}`;

packageJson.version = newVersion;
fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2) + '\n');
console.log(`📝 Updated ${path.relative(__dirname, packagePath)}`);

try {
  const manifestJson = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifestJson.version = newVersion;
  fs.writeFileSync(manifestPath, JSON.stringify(manifestJson, null, 2) + '\n');
  console.log(`📝 Updated ${path.relative(__dirname, manifestPath)}`);
} catch (error) {
  console.error('⚠️  Failed to update manifest.json:', error);
}

// popup / options read the version from chrome.runtime.getManifest(), so no HTML needs updating.

console.log(`✅ Version updated: ${currentVersion} → ${newVersion}`);
