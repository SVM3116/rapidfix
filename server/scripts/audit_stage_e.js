/**
 * ============================================================================
 * FILE: server/scripts/audit_stage_e.js
 * ============================================================================
 * 
 * RAPIDFIX DAY 52 — STAGE E: COMPLETE PROJECT AUDIT & REPOSITORY CLEANUP
 * Comprehensive Read-Only Audit Script
 * Gathers exact file counts, sizes, git status, security risks, dependencies,
 * and classifies every single file in the workspace.
 * ============================================================================
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '../..');

function getDirStats(dirPath, excludeDirs = []) {
  let fileCount = 0;
  let dirCount = 0;
  let totalBytes = 0;

  function traverse(current) {
    let entries;
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);
      const relPath = path.relative(ROOT_DIR, fullPath);

      if (entry.isDirectory()) {
        if (excludeDirs.some(ex => relPath === ex || relPath.startsWith(ex + path.sep))) {
          continue;
        }
        dirCount++;
        traverse(fullPath);
      } else if (entry.isFile()) {
        fileCount++;
        try {
          const stat = fs.statSync(fullPath);
          totalBytes += stat.size;
        } catch {}
      }
    }
  }

  traverse(dirPath);
  return { fileCount, dirCount, totalBytes, sizeMB: (totalBytes / (1024 * 1024)).toFixed(2) };
}

function runGitCommand(cmd) {
  try {
    return execSync(cmd, { cwd: ROOT_DIR, encoding: 'utf8' }).trim();
  } catch (err) {
    return `ERROR: ${err.message}`;
  }
}

async function main() {
  console.log('Gathering Stage E Comprehensive Audit Data...\n');

  // 1. Git Baseline
  const branch = runGitCommand('git rev-parse --abbrev-ref HEAD');
  const headCommit = runGitCommand('git rev-parse HEAD');
  const commitLog = runGitCommand('git log -1 --pretty=format:"%h - %an, %ar : %s"');
  const gitStatusRaw = runGitCommand('git status --porcelain=v1');
  const gitIgnoredRaw = runGitCommand('git status --ignored --porcelain=v1');

  const modifiedTracked = [];
  const untracked = [];
  const staged = [];

  gitStatusRaw.split('\n').filter(Boolean).forEach(line => {
    const code = line.slice(0, 2);
    const file = line.slice(3).trim();
    if (code[0] !== ' ' && code[0] !== '?' && code[0] !== '!') staged.push(file);
    if (code[1] === 'M') modifiedTracked.push(file);
    if (code === '??') untracked.push(file);
  });

  const ignoredFiles = [];
  gitIgnoredRaw.split('\n').filter(Boolean).forEach(line => {
    if (line.startsWith('!! ')) {
      ignoredFiles.push(line.slice(3).trim());
    }
  });

  // 2. Directory Stats
  const topLevel = fs.readdirSync(ROOT_DIR, { withFileTypes: true });
  const dirSummaries = {};

  for (const item of topLevel) {
    const itemPath = path.join(ROOT_DIR, item.name);
    if (item.isDirectory()) {
      if (item.name === '.git') {
        dirSummaries['.git'] = getDirStats(itemPath);
      } else if (item.name === 'node_modules') {
        dirSummaries['node_modules (root)'] = getDirStats(itemPath);
      } else {
        dirSummaries[item.name] = getDirStats(itemPath);
      }
    } else {
      try {
        const stat = fs.statSync(itemPath);
        dirSummaries[item.name] = { fileCount: 1, dirCount: 0, totalBytes: stat.size, sizeMB: (stat.size / (1024 * 1024)).toFixed(3) };
      } catch {}
    }
  }

  const workspaceTotal = getDirStats(ROOT_DIR, ['.git']);
  const workspaceSourceOnly = getDirStats(ROOT_DIR, ['.git', 'node_modules', 'client/node_modules', 'server/node_modules', 'client/dist', 'client/dev-dist']);

  // 3. Sensitive / Credential Files
  const allFilesRel = [];
  function collectAllFiles(dir) {
    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const e of entries) {
        const full = path.join(dir, e.name);
        const rel = path.relative(ROOT_DIR, full);
        if (e.isDirectory()) {
          if (e.name !== '.git' && e.name !== 'node_modules') {
            collectAllFiles(full);
          }
        } else {
          allFilesRel.push(rel);
        }
      }
    } catch {}
  }
  collectAllFiles(ROOT_DIR);

  const envFiles = allFilesRel.filter(f => path.basename(f).includes('.env'));
  const credentialFiles = allFilesRel.filter(f => 
    path.basename(f).toLowerCase().includes('serviceaccount') ||
    path.basename(f).toLowerCase().includes('credential') ||
    path.basename(f).toLowerCase().includes('secret')
  );

  // Check frontend dist bundle for leaked secrets
  const distDir = path.join(ROOT_DIR, 'client/dist');
  let distSecretLeaks = [];
  if (fs.existsSync(distDir)) {
    const distFiles = fs.readdirSync(path.join(distDir, 'assets')).filter(f => f.endsWith('.js'));
    for (const df of distFiles) {
      const content = fs.readFileSync(path.join(distDir, 'assets', df), 'utf8');
      if (content.includes('private_key') || content.includes('JWT_SECRET') || content.includes('MONGODB_URI')) {
        distSecretLeaks.push({ file: df, leak: 'Found dangerous token/secret pattern' });
      }
    }
  }

  // 4. Dependencies
  const clientPkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'client/package.json'), 'utf8'));
  const serverPkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'server/package.json'), 'utf8'));

  const result = {
    gitBaseline: {
      branch,
      headCommit,
      commitLog,
      modifiedTracked,
      untracked,
      staged,
      ignoredSummaryCount: ignoredFiles.length
    },
    directoryStats: {
      dirSummaries,
      workspaceTotal,
      workspaceSourceOnly
    },
    securityAudit: {
      envFiles,
      credentialFiles,
      distSecretLeaks
    },
    dependencies: {
      client: {
        dependencies: clientPkg.dependencies,
        devDependencies: clientPkg.devDependencies
      },
      server: {
        dependencies: serverPkg.dependencies,
        devDependencies: serverPkg.devDependencies
      }
    }
  };

  fs.writeFileSync(path.join(ROOT_DIR, 'server/stage_e_audit_data.json'), JSON.stringify(result, null, 2));
  console.log('Stage E audit data exported to server/stage_e_audit_data.json\n');
}

main().catch(err => {
  console.error('[AUDIT SCRIPT ERROR]', err);
  process.exit(1);
});
