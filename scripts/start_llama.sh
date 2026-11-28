#!/usr/bin/env bash
# llama-server 起動スクリプト
# 将棋AI GGUF モデルを llama.cpp の HTTP API として公開する。
# 使用例: ./scripts/start_llama.sh
# 環境変数で上書き可能:
#   LLAMA_MODEL, LLAMA_PORT, LLAMA_CTX, LLAMA_THREADS, LLAMA_HOST

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

MODEL="${LLAMA_MODEL:-$PROJECT_ROOT/model/shogi-qwen-1.5b-q4_k_m.gguf}"
PORT="${LLAMA_PORT:-8080}"
HOST="${LLAMA_HOST:-127.0.0.1}"
CTX="${LLAMA_CTX:-2048}"
THREADS="${LLAMA_THREADS:-$(sysctl -n hw.ncpu 2>/dev/null || echo 4)}"

if [ ! -f "$MODEL" ]; then
  echo "警告: モデルファイルが見つかりません: $MODEL" >&2
  echo "GUI は起動しますが、AI 推論は合法手からのランダムフォールバックになります。" >&2
  echo "学習・量子化後、model/ に GGUF モデルを配置し、本スクリプトを再起動してください。" >&2
  # モデル未配置時はプロセスを維持し、concurrently 側の Vite が停止しないよう待機
  while true; do sleep 3600; done
fi

if ! command -v llama-server >/dev/null 2>&1; then
  echo "警告: llama-server が PATH に見つかりません。llama.cpp をビルドし PATH を通してください。" >&2
  echo "GUI は起動しますが、AI 推論は合法手からのランダムフォールバックになります。" >&2
  while true; do sleep 3600; done
fi

echo "Starting llama-server:"
echo "  model : $MODEL"
echo "  host  : $HOST"
echo "  port  : $PORT"
echo "  ctx   : $CTX"
echo "  threads: $THREADS"

exec llama-server \
  --model "$MODEL" \
  --host "$HOST" \
  --port "$PORT" \
  --ctx-size "$CTX" \
  --threads "$THREADS" \
  --verbose
