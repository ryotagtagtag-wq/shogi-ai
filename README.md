# Shogi AI

将棋対局 AI。LLM (Qwen2.5-1.5B-Instruct GGUF) をファインチューニングし、llama.cpp で推論。USI プロトコル対応エンジン + Web GUI。

## 構成
```
shogi-ai/
├── engine/        # USI エンジン (Python + python-shogi)
│   ├── usi_engine.py   # USI プロトコル対応エンジン
│   ├── board.py        # python-shogi ラッパー (合法手生成・検証・USI 復元)
│   └── llm_client.py   # llama-server HTTP クライアント
├── train/         # 学習 (QLoRA Unsloth)
│   ├── data_gen.py     # 自己対戦 → USI 局面→最善手 jsonl 生成
│   ├── train.py        # QLoRA ファインチューニング
│   └── data/           # train.jsonl / valid.jsonl
├── model/         # 学習済み GGUF 配置先 (shogi-qwen-1.5b-q4_k_m.gguf)
├── scripts/       # 運用スクリプト
│   └── start_llama.sh  # llama-server 起動スクリプト
└── gui/           # Web GUI (Vite + React + TypeScript)
    ├── package.json   # npm run dev 起動
    └── src/
        ├── App.tsx
        ├── Board.tsx
        ├── piece.tsx       # SVG 駒画像 (外部画像ファイルに依存しない)
        ├── engine.ts       # llama-server HTTP クライアント + 合法手フォールバック
        ├── shogi.ts        # TypeScript 将棋ロジック (合法手生成・USI 変換)
        └── components/     # 持ち駒・棋譜・手番・エンジンパネル
```

## 起動方法

```bash
# 1. 依存関係インストール (初回のみ)
cd gui
npm install

# 2. llama.cpp (llama-server) のインストール (初回のみ、macOS)
brew install llama.cpp

# 3. GUI と llama-server を同時起動
npm run dev
```

`npm run dev` では Vite 開発サーバー (ポート 5173) と `scripts/start_llama.sh` (llama-server, ポート 8080) が同時に起動します。ブラウザで http://localhost:5173 を開いてください。

エンジンURL は Vite の `/api` プロキシ経由で llama-server に転送されます。モデル未配置時でも GUI は動作し、AI 応答は合法手からのランダムフォールバックになります。

### 学習済みモデル (GGUF) の配置
モデルファイルは Git LFS で管理します。学習・量子化後の `shogi-qwen-1.5b-q4_k_m.gguf` を `model/` に配置してください。

```bash
# Git LFS のインストール (初回のみ)
brew install git-lfs
git lfs install

# リポジトリクローン後、LFS ファイルを取得
git lfs pull

# モデルを model/ に配置
cp shogi-qwen-1.5b-q4_k_m.gguf model/
```

その後 `npm run dev` を再実行すれば llama-server がモデルを読み込み、LLM 推論が有効になります。

## 操作方法
- 盤上の駒をクリック → 合法手マスが水色表示 → 移動先をクリックで指す
- 持ち駒パネルから駒を選択 → 空きマスをクリックで打つ
- 「USI 指し手入力」に `7g7f` などを入力して Enter または「指す」ボタン
- 「AI に指させる」で llama-server から着手を取得 (未起動時は合法手からランダム)
- 人が指すと、自動的に AI も指します
- 「対局リセット」で初局面に戻す

## 技術スタック
| 層 | 技術 |
|----|------|
| ルールエンジン | python-shogi |
| ベースモデル | Qwen2.5-1.5B-Instruct (GGUF) |
| 推論 | llama.cpp (llama-server, HTTP API) |
| ファインチューニング | QLoRA (Unsloth) |
| GUI | Vite + React + TypeScript |
| 通信 | USI (CLI) / HTTP API (GUI ↔ llama-server) |

## 検証・受け入れ基準
- `npm run dev` でブラウザから盤面が表示され、指し手が入力できる
- エンジンが合法手のみを返す (不正手ゼロ)
- USI プロトコルで局面送信→指し手受信が 1 往復完了する
- GGUF モデルが llama-server で読み込み・推論できる

## 画像素材ライセンス

将棋駒の SVG 画像は以下の素材を使用しています。

| 素材 | 作者 | ライセンス | 出典 |
|------|------|------------|------|
| 水無瀬 (minase) | LuffyKudo | CC BY-SA 4.0 | https://github.com/core-calmdust/aicoding/tree/main/shogi/pieces/minase (元: LuffyKudo/Shogi-Themes) |

改変内容: ファイル名を `0FU.svg` 等にリネーム、Inkscape メタデータ削除。元ファイルは変更なしで使用。

詳細は `PLAN.md` を参照。

Co-authored-by: kai <kai@ryopc.org>
