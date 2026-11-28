"""自己対戦から USI 局面→最善手の jsonl 学習データを生成する。

出力レコード例:
  {"sfen": "...", "turn": "black", "legal_moves": ["7g7f", ...], "best_move": "7g7f", "ply": 1}

現時点ではランダム合法手で対戦（学習済みモデル未導入のため代替データ）。
公開棋譜（KIF/KI2）が入手でき次第、こちらに置き換える。
"""

from __future__ import annotations

import argparse
import json
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "engine"))

from board import Board  # noqa: E402


def play_game(max_ply: int = 200, seed: int | None = None) -> list[dict]:
    """1 局の自己対戦を行い、各局面の学習レコードを返す。"""
    rng = random.Random(seed)
    board = Board()
    records: list[dict] = []

    for ply in range(1, max_ply + 1):
        legal_moves = board.legal_usi_moves()
        if not legal_moves:
            break
        best_move = rng.choice(legal_moves)
        records.append({
            "sfen": board.sfen(),
            "turn": board.turn(),
            "legal_moves": legal_moves,
            "best_move": best_move,
            "ply": ply,
        })
        board.push_usi(best_move)
        if board.is_game_over():
            break

    return records


def main() -> None:
    parser = argparse.ArgumentParser(description="将棋AI 学習データ生成")
    parser.add_argument("--games", type=int, default=50, help="生成対局数")
    parser.add_argument("--max-ply", type=int, default=200, help="1局の最大手数")
    parser.add_argument("--out", default="train/data/train.jsonl", help="出力ファイル")
    parser.add_argument("--valid-ratio", type=float, default=0.1, help="検証データ割合")
    parser.add_argument("--seed", type=int, default=42, help="乱数シード")
    args = parser.parse_args()

    root = Path(__file__).resolve().parents[1]
    out_path = root / args.out
    out_path.parent.mkdir(parents=True, exist_ok=True)

    rng = random.Random(args.seed)
    all_records: list[dict] = []
    for g in range(args.games):
        all_records.extend(play_game(max_ply=args.max_ply, seed=args.seed + g))

    rng.shuffle(all_records)
    split = int(len(all_records) * (1.0 - args.valid_ratio))
    train_records = all_records[:split]
    valid_records = all_records[split:]

    def write_jsonl(path: Path, records: list[dict]) -> None:
        with path.open("w", encoding="utf-8") as f:
            for r in records:
                f.write(json.dumps(r, ensure_ascii=False) + "\n")

    write_jsonl(out_path, train_records)
    valid_path = out_path.parent / "valid.jsonl"
    write_jsonl(valid_path, valid_records)

    print(f"train: {len(train_records)} 件 -> {out_path}")
    print(f"valid: {len(valid_records)} 件 -> {valid_path}")


if __name__ == "__main__":
    main()
