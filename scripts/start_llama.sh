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
PID_FILE="/tmp/shogi-ai-llama-server.pid"
LOG_FILE="/tmp/shogi-ai-llama-server.log"

if [ ! -f "$MODEL" ]; then
  echo "警告: モデルファイルが見つかりません: $MODEL" >&2
  echo "GUI は起動しますが、AI 推論は合法手からのランダムフォールバックになります。" >&2
  exit 0
fi

if ! command -v llama-server >/dev/null 2>&1; then
  echo "警告: llama-server が PATH に見つかりません。llama.cpp をインストールしてください。" >&2
  echo "GUI は起動しますが、AI 推論は合法手からのランダムフォールバックになります。" >&2
  exit 0
fi

# 既存の llama-server があれば停止
if [ -f "$PID_FILE" ]; then
  OLD_PID="$(cat "$PID_FILE")"
  if kill -0 "$OLD_PID" 2>/dev/null; then
    kill "$OLD_PID" 2>/dev/null || true
    sleep 1
  fi
  rm -f "$PID_FILE"
fi

# バックグラウンドで llama-server を起動し、PID を保存
llama-server \
  --model "$MODEL" \
  --host "$HOST" \
  --port "$PORT" \
  --ctx-size "$CTX" \
  --threads "$THREADS" \
  --verbose > "$LOG_FILE" 2>&1 &

echo $! > "$PID_FILE"
echo "llama-server started (PID: $(cat "$PID_FILE"))"
echo "  model : $MODEL"
echo "  host  : $HOST"
echo "  port  : $PORT"
echo "  log   : $LOG_FILE"
