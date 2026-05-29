import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

export interface GitBlameInfo {
  author: string;
  email: string;
  date: string;
  commit: string;
  summary: string;
}

export interface GitBlameCache {
  [filePath: string]: { [line: number]: GitBlameInfo | null };
}

export function getGitBlame(
  filePath: string,
  lineNumber: number,
  cache?: GitBlameCache
): GitBlameInfo | null {
  if (cache && cache[filePath] && cache[filePath][lineNumber] !== undefined) {
    return cache[filePath][lineNumber];
  }

  const absolutePath = path.resolve(filePath);
  const fileDir = path.dirname(absolutePath);
  const fileName = path.basename(absolutePath);

  try {
    const result = execSync(
      `git blame --line-porcelain "${fileName}"`,
      {
        cwd: fileDir,
        encoding: 'utf-8',
        timeout: 10000,
        stdio: ['pipe', 'pipe', 'ignore'],
      }
    );

    const parsed = parseFullPorcelainOutput(result);

    if (cache) {
      cache[filePath] = parsed;
    }

    return parsed[lineNumber] || null;
  } catch (err) {
    if (cache) {
      cache[filePath] = cache[filePath] || {};
    }
    return null;
  }
}

function parseFullPorcelainOutput(output: string): { [line: number]: GitBlameInfo | null } {
  const result: { [line: number]: GitBlameInfo | null } = {};
  const blocks = output.split(/(?=^[a-f0-9]{40}\s)/m);

  for (const block of blocks) {
    if (!block.trim()) continue;

    const info: Partial<GitBlameInfo> = {};
    let lineNumber: number | null = null;

    const lines = block.split('\n');
    for (const line of lines) {
      if (line.startsWith('author ')) {
        info.author = line.slice('author '.length).trim();
      } else if (line.startsWith('author-mail ')) {
        info.email = line.slice('author-mail '.length).trim().replace(/[<>]/g, '');
      } else if (line.startsWith('author-time ')) {
        const timestamp = parseInt(line.slice('author-time '.length).trim(), 10);
        if (!isNaN(timestamp)) {
          info.date = new Date(timestamp * 1000).toLocaleString('zh-CN');
        }
      } else if (line.startsWith('summary ')) {
        info.summary = line.slice('summary '.length).trim();
      } else if (/^[a-f0-9]{40}\s+\d+\s+(\d+)/.test(line)) {
        const match = line.match(/^[a-f0-9]{40}\s+\d+\s+(\d+)/);
        if (match) {
          lineNumber = parseInt(match[1], 10);
          info.commit = line.split(/\s/)[0];
        }
      }
    }

    if (lineNumber !== null && info.author && info.date) {
      result[lineNumber] = info as GitBlameInfo;
    }
  }

  return result;
}

export function isGitRepository(filePath: string): boolean {
  try {
    const absolutePath = path.resolve(filePath);
    const stat = fs.statSync(absolutePath);
    const fileDir = stat.isDirectory() ? absolutePath : path.dirname(absolutePath);

    execSync('git rev-parse --is-inside-work-tree', {
      cwd: fileDir,
      encoding: 'utf-8',
      timeout: 2000,
      stdio: ['pipe', 'pipe', 'ignore'],
    });

    return true;
  } catch (err) {
    return false;
  }
}

export function formatBlameInfo(info: GitBlameInfo | null): string {
  if (!info) return 'N/A';
  return `${info.author} (${info.date})`;
}

export function formatBlameShort(info: GitBlameInfo | null): string {
  if (!info) return '-';
  return `${info.author} · ${info.date}`;
}
