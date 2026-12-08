#!/bin/bash
#SBATCH --job-name=wst-prep
#SBATCH --output=slurm_logs/%x-%j.out
#SBATCH --account=acct-preempt
#SBATCH --partition=part-preempt-classC
#SBATCH --qos=qos-spare
#SBATCH --exclude=ece-danielsoudry3
#SBATCH --cpus-per-task=16
#SBATCH --mem=48G
#SBATCH --time=03:00:00
source ~/miniforge3/etc/profile.d/conda.sh
conda activate adaptnn
cd ~/wst
echo "host=$(hostname) date=$(date)"
python -u prep_data.py --procs 16
