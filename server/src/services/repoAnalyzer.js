import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import simpleGit from 'simple-git';

const ALLOWED_EXTENSIONS = new Set([
  '.js',
  '.jsx',
  '.ts',
  '.tsx',
  '.json',
  '.md',
  '.html',
  '.css',
  '.scss',
  '.sass',
  '.yml',
  '.yaml',
]);

const IGNORED_DIRS = new Set([
  '.git',
  '.github',
  '.next',
  '.cache',
  '.turbo',
  'dist',
  'build',
  'out',
  'node_modules',
  'coverage',
  'tmp',
]);

const MAX_FILE_SIZE_BYTES = 32 * 1024;
const MAX_FILES = 60;

export async function analyzeRepository(repoUrl) {
  const workdir = await prepareWorkdir();
  const repoDir = path.join(workdir, 'repo');
  const git = simpleGit();

  try {
    await git.clone(repoUrl, repoDir, ['--depth', '1']);
  } catch (error) {
    throw new Error(`Falha ao clonar repositório: ${error.message}`);
  }

  const files = await collectProjectFiles(repoDir);
  const structureSummary = describeProjectStructure(files);
  const metrics = buildMetrics(files);

  return {
    workdir,
    repoDir,
    repoUrl,
    repoName: path.basename(repoUrl).replace(/\.git$/, ''),
    files,
    structureSummary,
    metrics,
  };
}

export async function cleanupWorkdir(workdir) {
  if (!workdir) return;
  try {
    await fs.rm(workdir, { recursive: true, force: true });
  } catch {
    // ignore cleanup errors
  }
}

async function prepareWorkdir() {
  const baseTemp = path.join(os.tmpdir(), 'repo-inspector');
  await fs.mkdir(baseTemp, { recursive: true });

  const uniquePart = crypto.randomUUID();
  const newDir = path.join(baseTemp, uniquePart);

  await fs.mkdir(newDir, { recursive: true });
  return newDir;
}

async function collectProjectFiles(rootDir) {
  const gathered = [];
  const stack = ['.'];

  while (stack.length) {
    const relativePath = stack.pop();
    const absolutePath = path.join(rootDir, relativePath);
    const stat = await fs.lstat(absolutePath);

    if (stat.isDirectory()) {
      const directoryName = path.basename(absolutePath);
      if (IGNORED_DIRS.has(directoryName)) {
        continue;
      }

      const entries = await fs.readdir(absolutePath);
      for (const entry of entries) {
        stack.push(path.join(relativePath, entry));
      }
      continue;
    }

    if (!stat.isFile()) {
      continue;
    }

    if (stat.size > MAX_FILE_SIZE_BYTES) {
      continue;
    }

    const ext = path.extname(relativePath);

    if (!ALLOWED_EXTENSIONS.has(ext)) {
      continue;
    }

    const fileContent = await fs.readFile(absolutePath, 'utf8');
    gathered.push({
      path: relativePath,
      size: stat.size,
      content: fileContent,
    });

    if (gathered.length >= MAX_FILES) {
      break;
    }
  }

  return gathered.sort((a, b) => a.path.localeCompare(b.path));
}

export async function detectTechnologies(files) {
  const techSet = new Set();

  for (const { path: filePath, content } of files) {
    if (/@react/i.test(content) || filePath.endsWith('.jsx') || filePath.endsWith('.tsx')) {
      techSet.add('React');
    }
    if (/next\.config\.js/.test(filePath) || /from 'next'/.test(content)) {
      techSet.add('Next.js');
    }
    if (/express/.test(content)) {
      techSet.add('Express');
    }
    if (filePath.endsWith('.ts') || filePath.endsWith('.tsx')) {
      techSet.add('TypeScript');
    }
    if (/tailwind\.config\.js/.test(filePath) || /@tailwind/.test(content)) {
      techSet.add('TailwindCSS');
    }
    if (/dockerfile/i.test(filePath)) {
      techSet.add('Docker');
    }
  }

  return Array.from(techSet);
}

function describeProjectStructure(files) {
  if (!files.length) {
    return 'Não foi possível mapear arquivos relevantes.';
  }

  const directoryCount = new Map();
  const extensionCount = new Map();
  const rootFiles = [];

  for (const file of files) {
    const segments = file.path.split('/');
    if (segments.length === 1) {
      rootFiles.push(file.path);
    } else {
      const top = segments[0];
      directoryCount.set(top, (directoryCount.get(top) ?? 0) + 1);
    }

    const ext = path.extname(file.path) || 'sem_ext';
    extensionCount.set(ext, (extensionCount.get(ext) ?? 0) + 1);
  }

  const topDirs = Array.from(directoryCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([dir, count]) => `${dir} (${count})`);

  const topExt = Array.from(extensionCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([ext, count]) => `${ext} (${count})`);

  return [
    `Arquivos avaliados: ${files.length}`,
    topDirs.length ? `Principais diretórios: ${topDirs.join(', ')}` : 'Sem subdiretórios significativos.',
    rootFiles.length
      ? `Arquivos na raiz: ${rootFiles.slice(0, 5).join(', ')}${rootFiles.length > 5 ? '...' : ''}`
      : 'Sem arquivos na raiz capturados.',
    `Extensões: ${topExt.join(', ')}`,
  ].join('\n');
}

function buildMetrics(files) {
  const extensionUsage = new Map();
  const directoryUsage = new Map();

  for (const file of files) {
    const ext = path.extname(file.path) || 'sem_extensão';
    extensionUsage.set(ext, (extensionUsage.get(ext) ?? 0) + 1);

    const topDir = file.path.includes('/') ? file.path.split('/')[0] : 'raiz';
    directoryUsage.set(topDir, (directoryUsage.get(topDir) ?? 0) + 1);
  }

  const toChartArray = (map, limit = 8) =>
    Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([label, value]) => ({ label, value }));

  return {
    totalFiles: files.length,
    extensionUsage: toChartArray(extensionUsage),
    directoryUsage: toChartArray(directoryUsage),
  };
}
