# 将棋AI プラン (Shogi AI Plan)

## 概要
macOS/Linux/Windows で動く将棋対局 AI。LLM (Qwen2.5-1.5B-Instruct GGUF) をファインチューニングし、llama.cpp で推論。USI プロトコル対応エンジン + Web GUI (`/gui` で `npm run dev` 起動)。

## ディレクトリ構成
```
projects/shogi-ai/
├── PLAN.md              # 本プラン (コピー)
├── engine/              # USI エンジン (Python + python-shogi)
│   ├── usi_engine.py
│   ├── board.py         # python-shogi ラッパー (合法手生成・検証)
│   └── llm_client.py    # llama-server HTTP クライアント
├── train/               # 学習
│   ├── data_gen.py      # 自己対戦/公開棋譜 → USI 形式 jsonl 生成
│   ├── train.py         # QLoRA (Unsloth) ファインチューニング
│   └── data/            # train.jsonl / valid.jsonl
├── model/               # 学習済みモデルアーティファクト
│   └── shogi-qwen-1.5b-q4_k_m.gguf
├── gui/                 # Web GUI (Vite + React + TypeScript)
│   ├── package.json     # npm run dev 起動
│   └── src/
└── scripts/             # 運用スクリプト (llama-server 起動等)
```

## 技術スタック
| 層 | 技術 | 理由 |
|----|------|------|
| ルールエンジン | python-shogi | クロスプラットフォーム、合法手生成・局面検証 |
| ベースモデル | Qwen2.5-1.5B-Instruct (GGUF) | 日本語対応・軽量・llama.cpp 対応 |
| 推論 | llama.cpp (llama-server / llama-cli) | macOS/Linux/Windows 対応、HTTP API |
| ファインチューニング | QLoRA (Unsloth) | VRAM 節約、効率的学習 |
| GUI | Vite + React + TypeScript | `npm run dev` で簡単起動 |
| 通信 | USI (CLI) / HTTP API (GUI↔llama-server) | 既存将棋 GUI との連携、Web 対応 |

## データフロー (対局)
1. GUI が局面 (USI `position` 形式) をエンジンに送信
2. エンジンが `python-shogi` で合法手を列挙、LLM に局面をプロンプト提示
3. LLM が指し手 (USI 形式, 例: `7g7f`) を生成
4. エンジンが合法手か検証。不正なら合法手からフォールバック
5. GUI に指し手を返し、盤面を更新

## 実装タスク (順序)
1. `projects/shogi-ai/` ディレクトリ作成・git init
2. `engine/` 実装: python-shogi ラッパー + USI 対応 + llama-client
3. `train/data_gen.py`: 自己対戦/公開棋譜から USI 局面→最善手 jsonl 生成
4. `train/train.py`: QLoRA ファインチューニング (Unsloth)
5. 学習済みモデルを `q4_k_m` 量子化して `model/` に配置
6. `scripts/`: llama-server 起動スクリプト (GGUF モデル指定)
7. `gui/`: Vite + React + TypeScript、盤面描画・指し手入力・エンジン連携、`npm run dev`
8. 動作検証: 対局 1 局完走、GUI 起動・指し手生成

## 検証・受け入れ基準
- `npm run dev` (gui/) でブラウザから盤面が表示され、指し手が入力できる
- エンジンが合法手のみを返す (不正手ゼロ)
- USI プロトコルで局面送信→指し手受信が 1 往復完了する
- GGUF モデルが llama-server で読み込み・推論できる

## リスク・対策
- LLM が不正な USI 手を出す: python-shogi で検証し、合法手リストから選ぶフォールバック
- 推論遅延: 1.5B パラメータ + q4_k_m で軽量化、温度 0.7 付近で決定的手を優先
- 日本語プロンプトと棋譜記号の混在: システムプロンプトで「USI 形式のみ出力」を明示

## 未解決・保留
- 公開棋譜データソース (KIF/KI2 形式の入手先): 自己対戦データで代替可能
- エンジン強さのベンチマーク指標: 対局 win rate で測定 (別途)
