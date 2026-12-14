import { execFileSync } from 'node:child_process';
import type { Edition } from './briefs';

let cache: Edition[] | undefined;

export function publishedBriefs() {
  if (!cache) {
    const data = execFileSync('python3', ['-B', '../scripts/briefs.py', 'export'], {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    });
    cache = JSON.parse(data) as Edition[];
  }
  return cache;
}
