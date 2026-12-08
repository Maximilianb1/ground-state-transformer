#!/bin/bash
# usage: IGUM=user@host refresh_dashboard.sh
# Pull results from IGUM (no weights) and rebuild dashboard_data/all.json + sweep summary.
cd "$(dirname "$0")"
ssh -o BatchMode=yes -o ConnectTimeout=20 "$IGUM" 'cd ~/wst && tar czf - --exclude="*.pt" --exclude="*.tmp" results' | tar xzf - 2>/dev/null
python make_dashboard_data.py
PYTHONIOENCODING=utf-8 python analyze_sweep.py results figures/sweep_summary.md > /dev/null
date -Iminutes
