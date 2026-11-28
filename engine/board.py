"""python-shogi ラッパー: 合法手生成・局面検証・USI 位置復元。"""

from __future__ import annotations

import shogi


class Board:
    """shogi.Board のラッパー。USI 形式の指し手を扱う。"""

    def __init__(self) -> None:
        self._board = shogi.Board()

    @classmethod
    def from_usi(cls, position_parts: list[str]) -> "Board":
        """USI `position` コマンドの引数リストから局面を復元する。

        形式:
          position startpos moves <move> ...
          position sfen <sfen> moves <move> ...
        """
        inst = cls()
        if not position_parts:
            return inst
        if position_parts[0] == "startpos":
            idx = 1
        elif position_parts[0] == "sfen":
            sfen = " ".join(position_parts[1:7])
            inst._board = shogi.Board(sfen=sfen)
            idx = 7
        else:
            inst._board = shogi.Board()
            idx = 0

        if idx < len(position_parts) and position_parts[idx] == "moves":
            for move in position_parts[idx + 1 :]:
                inst.push_usi(move)
        return inst

    def legal_usi_moves(self) -> list[str]:
        """合法手のリストを USI 形式文字列で返す。"""
        return [move.usi() for move in self._board.legal_moves]

    def is_legal_usi(self, move_usi: str) -> bool:
        """指し手が合法かを返す。"""
        try:
            move = shogi.Move.from_usi(move_usi)
        except (ValueError, AttributeError):
            return False
        return move in self._board.legal_moves

    def push_usi(self, move_usi: str) -> None:
        """USI 形式の指し手を指す。不正手なら ValueError。"""
        move = shogi.Move.from_usi(move_usi)
        self._board.push(move)

    def sfen(self) -> str:
        """現在の局面を SFEN 文字列で返す。"""
        return self._board.sfen()

    def turn(self) -> str:
        """手番を返す: 'black' か 'white'。"""
        return "black" if self._board.turn == shogi.BLACK else "white"

    def is_game_over(self) -> bool:
        return self._board.is_game_over()

    def copy(self) -> "Board":
        inst = Board()
        inst._board = shogi.Board(sfen=self._board.sfen())
        return inst

    def __repr__(self) -> str:
        return f"Board(sfen={self.sfen()!r}, turn={self.turn()})"
