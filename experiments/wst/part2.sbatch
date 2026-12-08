#!/bin/bash
# Part 2: one array task = one run.
#   PART=2a: --array=0-5  (tf, hyb_joint, hyb_dat) x seeds 0,1
#   PART=2b: --array=0-6  gpt2_base + (ft, hyb_joint, hyb_freeze) x seeds 0,1
#   cd ~/wst && sbatch --array=0-5 --export=ALL,PART=2a,OUT=results/part2a part2.sbatch
#SBATCH --job-name=wst-p2
#SBATCH --output=slurm_logs/%x-%A_%a.out
#SBATCH --error=slurm_logs/%x-%A_%a.out
#SBATCH --account=acct-preempt
#SBATCH --partition=part-preempt-classC,part-preempt-classB
#SBATCH --qos=qos-spare
#SBATCH --exclude=ece-danielsoudry3
#SBATCH --gres=gpu:1
#SBATCH --cpus-per-task=4
#SBATCH --mem=20G
#SBATCH --time=08:00:00
#SBATCH --requeue
source ~/miniforge3/etc/profile.d/conda.sh
conda activate adaptnn
set -uo pipefail
: "${OUT:?need OUT}" "${PART:?need PART}"
unset ANTHROPIC_API_KEY
export OMP_NUM_THREADS=4
cd ~/wst
i=${SLURM_ARRAY_TASK_ID}
if [ "$PART" = "2a" ]; then
  MODELS=(tf hyb_joint hyb_dat)
  MODEL=${MODELS[$((i / 2))]}; SEED=$((i % 2)); SCRIPT=part2a.py
else
  if [ "$i" = "0" ]; then MODEL=gpt2_base; SEED=0
  else MODELS=(ft hyb_joint hyb_freeze); MODEL=${MODELS[$(((i - 1) / 2))]}; SEED=$(((i - 1) % 2)); fi
  SCRIPT=part2b.py
fi
echo "host=$(hostname) gpu=$(nvidia-smi --query-gpu=name --format=csv,noheader | tr '\n' ' ') date=$(date) job=${SLURM_JOB_ID} part=${PART} model=${MODEL} seed=${SEED} extra=${EXTRA:-}"
python -c "import torch; assert torch.cuda.is_available(); torch.ones(1).cuda()" || exit 1
python -u "$SCRIPT" --model "$MODEL" --seed "$SEED" --out "$OUT" ${EXTRA:-}
echo "done rc=$? $(date)"
