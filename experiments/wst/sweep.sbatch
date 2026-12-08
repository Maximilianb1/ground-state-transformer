#!/bin/bash
# Generic sweep: array task i runs line i (0-based) of $CMDS; "|||" separates commands run in parallel on the GPU.
#   cd ~/wst && sbatch --array=0-$(($(wc -l < sweeps/r1_p1.txt) - 1)) --export=ALL,CMDS=sweeps/r1_p1.txt sweep.sbatch
#SBATCH --job-name=wst-sw
#SBATCH --output=slurm_logs/%x-%A_%a.out
#SBATCH --error=slurm_logs/%x-%A_%a.out
#SBATCH --account=acct-preempt
#SBATCH --partition=part-preempt-classC,part-preempt-classB
#SBATCH --qos=qos-spare
#SBATCH --exclude=ece-danielsoudry3
#SBATCH --gres=gpu:1
#SBATCH --cpus-per-task=3
#SBATCH --mem=16G
#SBATCH --time=08:00:00
#SBATCH --requeue
source ~/miniforge3/etc/profile.d/conda.sh
conda activate adaptnn
set -uo pipefail
: "${CMDS:?need CMDS}"
unset ANTHROPIC_API_KEY
export OMP_NUM_THREADS=1
cd ~/wst
i=${SLURM_ARRAY_TASK_ID}
LINE=$(sed -n "$((i + 1))p" "$CMDS")
echo "host=$(hostname) gpu=$(nvidia-smi --query-gpu=name --format=csv,noheader | tr '\n' ' ') date=$(date) job=${SLURM_JOB_ID} line=$LINE"
python -c "import torch; assert torch.cuda.is_available(); torch.ones(1).cuda()" || exit 1
pids=()
k=0
while IFS= read -r cmd; do
  cmd=$(echo "$cmd" | sed 's/^ *//; s/ *$//')
  [ -z "$cmd" ] && continue
  bash -c "$cmd" >> "slurm_logs/sw_${SLURM_ARRAY_JOB_ID}_${i}_${k}.log" 2>&1 &
  pids+=($!); k=$((k + 1))
done < <(echo "$LINE" | sed 's/|||/\n/g')
rc=0
for p in "${pids[@]}"; do wait "$p" || rc=1; done
echo "done rc=$rc $(date)"
exit $rc
