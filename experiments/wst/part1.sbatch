#!/bin/bash
# Part 1: one array task = one (task, model) pair; its 3 seeds run in parallel on one GPU.
#   cd ~/wst && mkdir -p slurm_logs && sbatch --array=0-11 --export=ALL,OUT=results/part1 part1.sbatch
#SBATCH --job-name=wst-p1
#SBATCH --output=slurm_logs/%x-%A_%a.out
#SBATCH --error=slurm_logs/%x-%A_%a.out
#SBATCH --account=acct-preempt
#SBATCH --partition=part-preempt-classC,part-preempt-classB
#SBATCH --qos=qos-spare
#SBATCH --exclude=ece-alecohen2,ece-danielsoudry3
#SBATCH --gres=gpu:1
#SBATCH --cpus-per-task=6
#SBATCH --mem=24G
#SBATCH --time=04:00:00
#SBATCH --requeue
source ~/miniforge3/etc/profile.d/conda.sh
conda activate adaptnn
set -uo pipefail
: "${OUT:?need OUT}"
unset ANTHROPIC_API_KEY
export OMP_NUM_THREADS=2
cd ~/wst
TASKS=(s5 mod10)
MODELS=(tf_L2 tf_L4 tf_L8 gru hyb_joint hyb_dat)
i=${SLURM_ARRAY_TASK_ID}
TASK=${TASKS[$((i / 6))]}
MODEL=${MODELS[$((i % 6))]}
echo "host=$(hostname) gpu=$(nvidia-smi --query-gpu=name --format=csv,noheader | tr '\n' ' ') date=$(date) job=${SLURM_JOB_ID} task=${TASK} model=${MODEL} extra=${EXTRA:-}"
python -c "import torch; assert torch.cuda.is_available(), 'no CUDA'" || exit 1
pids=()
for SEED in 0 1 2; do
  python -u part1.py --task "$TASK" --model "$MODEL" --seed "$SEED" --out "${OUT}" ${EXTRA:-} > "slurm_logs/p1_${TASK}_${MODEL}_s${SEED}.log" 2>&1 &
  pids+=($!)
done
rc=0
for p in "${pids[@]}"; do wait "$p" || rc=1; done
echo "done rc=$rc $(date)"
exit $rc
