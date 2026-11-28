# Shogi AI

将棋対局 AI。LLM (Qwen2.5-1.5B-Instruct GGUF) をファインチューニングし、llama.cpp で推論。USI プロトコル対応エンジン + Web GUI。

## 構成
- `engine/` — USI エンジン (Python + python-shogi)
- `train/` — 学習 (QLoRA Unsloth)
- `model/` — 学習済み GGUF 配置先
- `scripts/` — llama-server 起動スクリプト
- `gui/` — Vite + React + TypeScript Web GUI (`npm run dev`)

## 起動
```bash
# GUI
cd gui && npm install && npm run dev
# エンジン (別ターミナル)
./scripts/start_llama.sh
```

詳細は `PLAN.md` を参照。

Co-authored-by: kai <kai@ryopc.org>
