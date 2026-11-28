"""USI プロトコル対応将棋エンジン。

python-shogi でルール処理、llama-server で指し手生成。不正手は合法手からフォールバック。
"""

from __future__ import annotations

import random
import sys
from typing import Optional

from board import Board
from llm_client import LlmClient


class UsiEngine:
    def __init__(self) -> None:
        self.board = Board()
        self.client = LlmClient()
        self.name = "shogi-ai-llm"
        self.author = "kai"

    def send(self, message: str) -> None:
        print(message, flush=True)

    def handle_usi(self) -> None:
        self.send("id name shogi-ai-llm")
        self.send(f"id author {self.author}")
        self.send("option name llm_base_url type string default http://localhost:8080")
        self.send("usiok")

    def handle_isready(self) -> None:
        self.send("readyok")

    def handle_ucinewgame(self) -> None:
        self.board = Board()

    def handle_position(self, parts: list[str]) -> None:
        self.board = Board.from_usi(parts)

    def handle_go(self) -> None:
        legal_moves = self.board.legal_usi_moves()
        if not legal_moves:
            self.send("bestmove resign")
            return

        move: Optional[str] = None
        try:
            move = self.client.generate_move(self.board, legal_moves)
        except Exception:
            move = None

        if not move or move not in legal_moves:
            move = random.choice(legal_moves)

        self.send(f"bestmove {move}")

    def handle_stop(self) -> None:
        pass

    def run(self) -> None:
        for line in sys.stdin:
            line = line.strip()
            if not line:
                continue
            parts = line.split()
            cmd = parts[0]
            args = parts[1:]

            if cmd == "quit":
                break
            elif cmd == "usi":
                self.handle_usi()
            elif cmd == "isready":
                self.handle_isready()
            elif cmd == "setoption":
                for i, a in enumerate(args):
                    if a == "value" and i > 0 and args[i - 1] == "llm_base_url":
                        self.client.base_url = args[i + 1] if i + 1 < len(args) else self.client.base_url
            elif cmd == "ucinewgame":
                self.handle_ucinewgame()
            elif cmd == "position":
                self.handle_position(args)
            elif cmd == "go":
                self.handle_go()
            elif cmd == "stop":
                self.handle_stop()


def main() -> None:
    UsiEngine().run()


if __name__ == "__main__":
    main()
