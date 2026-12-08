#!/bin/bash
# usage: IGUM=user@host watch.sh MINUTES  -> sleeps in 5-min steps, exits early if no wst jobs left; prints status
end=$(( $(date +%s) + $1 * 60 ))
while [ $(date +%s) -lt $end ]; do
  sleep 300
  q=$(ssh -o BatchMode=yes -o ConnectTimeout=20 "$IGUM" 'squeue -u $USER -h -n wst-sw | wc -l' 2>/dev/null)
  [ "$q" = "0" ] && break
done
ssh -o BatchMode=yes -o ConnectTimeout=20 "$IGUM" 'cd ~/wst; for d in sweep_p1 sweep_p2a part2b_v2; do echo "$d $(find results/$d -name result.json 2>/dev/null | wc -l)"; done; squeue -u $USER -h -o "%i %T %M %N" | head -30' 2>&1 || echo "ssh failed"
