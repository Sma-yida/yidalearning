#!/usr/bin/env python3
"""Import Arena's published snapshots; never infer a score or join effort settings.

Uses curl (honours HTTPS_PROXY). --input accepts previously downloaded raw rows.
Only writes model-atlas-history.json; current evaluations are reviewed separately.
"""
import argparse
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
import hashlib
import json
from pathlib import Path
import subprocess
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'src/data/model-atlas-history.json'
DATASET = 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset'
API = 'https://datasets-server.huggingface.co/rows?dataset=lmarena-ai%2Fleaderboard-dataset&config=agent_capability&split=full&length=100&offset='
# An exact mapping is deliberate: Neon High and xHigh are different observations.
NAMES = {
    'Claude Fable 5.2 (Max)': ('fable-52', 'Max'),
    'Claude Opus 5.5 (Max)': ('opus-55', 'Max'),
    'Claude Sonnet 5.5 (Max)': ('sonnet-55', 'Max'),
    'Claude Haiku 5.5 (High)': ('haiku-55', 'High'),
    'Gemini 4 Neon (xHigh)': ('gemini-neon', 'xHigh'),
    'Gemini 4 Carbon (High)': ('gemini-carbon', 'High'),
    'Gemini 4 Hydrogen (xHigh)': ('gemini-hydrogen', 'xHigh'),
    'GPT-6.2 Astra (Max)': ('gpt-62-astra', 'Max'),
    'GPT-6.2 Sol (Max)': ('gpt-62-sol', 'Max'),
    'GPT-6.1 Terra (Max)': ('gpt-61-terra', 'Max'),
    'GPT-6 Luna (Max)': ('gpt-6-luna', 'Max'),
    'MiniMax-M4': ('minimax-m4', '官方默认'),
    'Muse Wonder Full (Max)': ('muse-wonder', 'Max'),
    'Hy4': ('hy4', '官方默认'),
    'Qwen4-Max (xHigh)': ('qwen4-max', 'xHigh'),
    'Kimi K3.1 Pro (Max)': ('kimi-k31', 'Max'),
    'Grok 4.7 (xHigh)': ('grok47', 'xHigh'),
    'MiMo-V2.6-Pro': ('mimo26', '榜单未细分权重'),
    'GLM-5.4 (Max)': ('glm54', 'Max'),
    'DeepSeek-V4.1-Flash-20261017 (Max)': ('deepseek-flash', 'Max'),
    'Ergo': ('ergo', '官方默认'),
    'Mistral Large 4': ('mistral-large4', '榜单未注明推理档位'),
}


def fetch(offset):
    result = subprocess.run(['curl', '-fLsS', '--retry', '2', '--connect-timeout', '10',
                             '--max-time', '40', API + str(offset)], check=True, capture_output=True)
    page = json.loads(result.stdout)
    if page.get('partial') or any(r.get('truncated_cells') for r in page['rows']):
        raise ValueError('Incomplete dataset response; keeping the existing history')
    return page


def build(rows, checked_at):
    buckets = defaultdict(list)
    totals = defaultdict(int)
    seen = set()
    for row in rows:
        if row['category'] != 'overall':
            continue
        date = row['leaderboard_publish_date']
        if not '2026-11-18' <= date <= checked_at:
            continue
        key = (date, row['model_name'])
        if key in seen:
            raise ValueError(f'Duplicate source row: {key}')
        seen.add(key)
        totals[date] += 1
        if row['model_name'] not in NAMES:
            continue
        model_id, configuration = NAMES[row['model_name']]
        buckets[date].append(dict(modelId=model_id, configuration=configuration,
                                 score=round(row['index_score'], 2), rank=row['rank'],
                                 lower=round(row['index_score_ci_lower'], 2),
                                 upper=round(row['index_score_ci_upper'], 2),
                                 sessions=row['session_count']))
    if not buckets:
        raise ValueError('No comparable overall observations')
    snapshots = [dict(date=date, totalEntries=totals[date],
                      entries=sorted(entries, key=lambda e: e['rank']))
                 for date, entries in sorted(buckets.items())]
    return dict(id='arena', label='Agent Arena Index', sourceId='arena-dataset',
                sourceUrl=DATASET, license='CC-BY-4.0', category='overall',
                method='2026-11-18 锚定指数；不同推理档位不拼接',
                checkedAt=checked_at,
                rawSha256=hashlib.sha256(json.dumps(rows, sort_keys=True).encode()).hexdigest(),
                snapshots=snapshots)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input', type=Path)
    parser.add_argument('--as-of', default=datetime.now(ZoneInfo('Asia/Shanghai')).date().isoformat())
    args = parser.parse_args()
    if args.input:
        rows = json.loads(args.input.read_text())
    else:
        first = fetch(0)
        with ThreadPoolExecutor(max_workers=4) as pool:
            pages = [first] + list(pool.map(fetch, range(100, first['num_rows_total'], 100)))
        rows = [row['row'] for page in pages for row in page['rows']]
        if len(rows) != first['num_rows_total'] or any(p['num_rows_total'] != len(rows) for p in pages):
            raise ValueError('Dataset changed during pagination; retry before replacing history')
    arena = build(rows, args.as_of)
    history = json.loads(OUT.read_text()) if OUT.exists() else {'schemaVersion': 1, 'boards': []}
    previous = next((b for b in history['boards'] if b['id'] == 'arena'), None)
    if previous and arena['snapshots'][-1]['date'] < previous['snapshots'][-1]['date']:
        raise ValueError('Upstream snapshot is older; keeping local history')
    # Preserve older published snapshots if the upstream full split is later pruned.
    if previous:
        merged = {s['date']: s for s in previous['snapshots']}
        merged.update({s['date']: s for s in arena['snapshots']})
        arena['snapshots'] = [s for _, s in sorted(merged.items())]
    history['boards'] = [b for b in history['boards'] if b['id'] != 'arena'] + [arena]
    OUT.write_text(json.dumps(history, ensure_ascii=False, indent=2) + '\n')
    print(f"Imported {len(arena['snapshots'])} Arena snapshots through {arena['snapshots'][-1]['date']}")


if __name__ == '__main__':
    main()
