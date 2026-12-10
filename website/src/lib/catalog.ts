import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import type { Library } from './library';

export const isPreview = process.env.YIDA_BUILD_MODE === 'preview';
let catalog: Library | undefined;

export function getCatalog(): Library {
  if (!catalog) {
    const script = resolve('..', 'scripts', 'website.py');
    const json = execFileSync('python3', ['-B', script, 'export', isPreview ? 'preview' : 'public'], {
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024,
    });
    catalog = JSON.parse(json) as Library;
  }
  return catalog;
}
