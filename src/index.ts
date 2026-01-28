#!/usr/bin/env node
/**
 * skylily-clean v1.0.0
 * Project cleanup utility
 */

import { execSync } from 'child_process';
import { existsSync, rmSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

const c = { reset: '\x1b[0m', bright: '\x1b[1m', dim: '\x1b[2m', red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m', cyan: '\x1b[36m', magenta: '\x1b[35m' };

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)}GB`;
}

function getDirSize(dir: string): number {
  try {
    const result = execSync(`du -sk "${dir}" 2>/dev/null | cut -f1`, { encoding: 'utf8' });
    return parseInt(result.trim()) * 1024;
  } catch { return 0; }
}

function clean(dir: string, dryRun: boolean): void {
  const targets = ['node_modules', 'dist', 'build', '.next', '.nuxt', '.cache', 'coverage', '.turbo', '.parcel-cache'];
  
  console.log(`\n${c.bright}${c.magenta}🧹 sky-clean${c.reset}`);
  console.log(`${c.dim}Directory: ${dir}${c.reset}`);
  if (dryRun) console.log(`${c.yellow}[DRY RUN]${c.reset}`);
  console.log('');
  
  let totalSize = 0;
  let cleaned = 0;
  
  for (const target of targets) {
    const path = join(dir, target);
    if (existsSync(path)) {
      const size = getDirSize(path);
      totalSize += size;
      
      if (dryRun) {
        console.log(`  ${c.yellow}Would remove:${c.reset} ${target} (${formatSize(size)})`);
      } else {
        rmSync(path, { recursive: true, force: true });
        console.log(`  ${c.green}✓${c.reset} Removed ${target} (${formatSize(size)})`);
      }
      cleaned++;
    }
  }
  
  if (cleaned === 0) {
    console.log(`  ${c.dim}Nothing to clean${c.reset}`);
  } else {
    console.log(`\n  ${c.green}Freed: ${formatSize(totalSize)}${c.reset}`);
  }
  console.log('');
}

function cleanAll(dir: string, dryRun: boolean): void {
  console.log(`\n${c.bright}${c.magenta}🧹 sky-clean --all${c.reset}`);
  console.log(`${c.dim}Scanning: ${dir}${c.reset}\n`);
  
  let totalSize = 0;
  
  function scan(d: string, depth: number = 0): void {
    if (depth > 5) return;
    try {
      const entries = readdirSync(d);
      for (const entry of entries) {
        if (entry === 'node_modules') {
          const path = join(d, entry);
          const size = getDirSize(path);
          totalSize += size;
          const rel = path.replace(dir, '.');
          
          if (dryRun) {
            console.log(`  ${c.yellow}Would remove:${c.reset} ${rel} (${formatSize(size)})`);
          } else {
            rmSync(path, { recursive: true, force: true });
            console.log(`  ${c.green}✓${c.reset} ${rel} (${formatSize(size)})`);
          }
        } else if (!entry.startsWith('.')) {
          const path = join(d, entry);
          try {
            if (statSync(path).isDirectory()) scan(path, depth + 1);
          } catch {}
        }
      }
    } catch {}
  }
  
  scan(dir);
  console.log(`\n  ${c.green}Total: ${formatSize(totalSize)}${c.reset}\n`);
}

const args = process.argv.slice(2);
if (args.includes('--version') || args.includes('-V')) { console.log('sky-clean v1.0.0'); process.exit(0); }
if (args.includes('--help') || args.includes('-h')) {
  console.log(`\n${c.magenta}🧹 sky-clean${c.reset}\n\nUsage:\n  sky-clean              Clean current project\n  sky-clean --all        Clean all node_modules recursively\n  sky-clean --dry-run    Preview only\n`);
  process.exit(0);
}

const dryRun = args.includes('--dry-run');
const all = args.includes('--all');
const dir = args.find(a => !a.startsWith('-')) || process.cwd();

if (all) cleanAll(dir, dryRun);
else clean(dir, dryRun);
