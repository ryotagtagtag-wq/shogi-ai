"""llama-server HTTP クライアント: 局面から USI 指し手を生成する。"""

from __future__ import annotations

import json
import re
import urllib.request
from typing import Iterable

DEFAULT_BASE_URL = "http://localhost:8080"

_USI_MOVE_RE = re.compile(r"\b([1-9][a-i][1-9][a-i]\+?)\b")


class LlmClient:
    def __init__(self, base_url: str = DEFAULT_BASE_URL, timeout: float = 60.0) -> None:
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    def build_prompt(self, board, legal_moves: Iterable[str]) -> str:
        moves = ", ".join(legal_moves)
        return (
            "あなたは将棋AIです。以下の将棋局面で、合法手の中から最善手を1手 USI 形式で出力してください。\n"
            "出力は USI 形式の指し手のみ（例: 7g7f、3c3d+、7h7i+）。余計な文字、日本語、解説は一切含めないでください。\n"
            f"局面 (SFEN): {board.sfen()}\n"
            f"手番: {board.turn()}\n"
            f"合法手: {moves}\n"
            "bestmove: "
        )

    def generate_move(self, board, legal_moves: Iterable[str]) -> str:
        """LLM から USI 指し手を生成し、文字列を返す。失敗時は空文字列。"""
        legal_list = list(legal_moves)
        if not legal_list:
            return ""
        prompt = self.build_prompt(board, legal_list)
        payload = {
            "prompt": prompt,
            "n_predict": 8,
            "temperature": 0.7,
            "top_p": 0.95,
            "stop": ["\n", " ", ";"],
        }
        try:
            data = json.dumps(payload).encode("utf-8")
            req = urllib.request.Request(
                f"{self.base_url}/completion",
                data=data,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                body = resp.read().decode("utf-8")
        except Exception:
            return ""

        try:
            result = json.loads(body)
        except json.JSONDecodeError:
            result = {}
        content = result.get("content", "") if isinstance(result, dict) else str(body)

        # USI 手を抽出
        for m in _USI_MOVE_RE.finditer(content):
            return m.group(1)
        return ""
