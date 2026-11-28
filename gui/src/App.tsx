import { useState, useEffect, useRef, useCallback } from "react";
import { Board, usiToMove, initialBoard, type Move } from "./shogi";
import { ShogiEngine } from "./engine";
import BoardView from "./Board";
import PieceStand from "./components/PieceStand";
import MoveList from "./components/MoveList";
import GameStatus from "./components/GameStatus";
import EnginePanel from "./components/EnginePanel";

export default function App() {
  const [board, setBoard] = useState<Board>(initialBoard());
  const [history, setHistory] = useState<Move[]>([]);
  const [selected, setSelected] = useState<{ x: number; y: number } | null>(null);
  const [dropPiece, setDropPiece] = useState<{ t: string; c: string } | null>(null);
  const [statusText, setStatusText] = useState("先手の番");
  const [engineUrl, setEngineUrl] = useState("http://localhost:8080");
  const [engineMsg, setEngineMsg] = useState("");
  const [thinking, setThinking] = useState(false);

  const engine = useRef(new ShogiEngine(engineUrl));
  useEffect(() => { engine.current.setBaseUrl(engineUrl); }, [engineUrl]);

  const legalMoves = useCallback(() => {
    if (dropPiece) return [];
    return board.legalMoves();
  }, [board, dropPiece]);

  const legalForSquare = useCallback((x: number, y: number) => {
    return board
      .legalMoves()
      .filter((m) => !m.drop && m.fx === x && m.fy === y)
      .map((m) => ({ tx: m.tx, ty: m.ty, usi: m.usi }));
  }, [board]);

  const applyMove = useCallback((m: { usi: string; fx: number; fy: number; tx: number; ty: number; promote: boolean; drop: boolean; piece?: { c: string; t: string; p: boolean }; captured?: string }) => {
    const mv = usiToMove(m.usi);
    if (!mv) return false;
    const all = board.legalMoves();
    const found = all.find((l) => {
      if (l.drop) return l.usi === m.usi;
      return l.fx === m.fx && l.fy === m.fy && l.tx === m.tx && l.ty === m.ty && l.promote === m.promote;
    });
    if (!found) return false;
    const nb = board.apply(found);
    setBoard(nb);
    setSelected(null);
    setDropPiece(null);
    setHistory((h) => [...h, found]);
    setStatusText(nb.turn === "b" ? "先手の番" : "後手の番");
    return true;
  }, [board]);

  const handleSquare = (x: number, y: number) => {
    const p = board.get(x, y);
    if (dropPiece) {
      // 持ち駒を置く
      const all = board.legalMoves();
      const found = all.find(
        (l) => l.drop && l.tx === x && l.ty === y && l.piece?.t === dropPiece.t && l.piece?.c === dropPiece.c
      );
      if (found) applyMove(found);
      setDropPiece(null);
      return;
    }
    if (selected) {
      const mv = legalMoves().find((l) => !l.drop && l.fx === selected.x && l.fy === selected.y && l.tx === x && l.ty === y);
      if (mv) {
        applyMove(mv);
        // 人が指したら自動的にAIも指す
        setTimeout(() => aiMove(), 300);
        return;
      }
      if (p && p.c === board.turn) {
        setSelected({ x, y });
      } else {
        setSelected(null);
      }
      return;
    }
    if (p && p.c === board.turn) {
      setSelected({ x, y });
    }
  };

  const aiMove = async () => {
    if (board.isGameOver()) return;
    setThinking(true);
    setEngineMsg("");
    try {
      const res = await engine.current.bestMove(board);
      setEngineMsg(res.source === "llm" ? "LLM 指し手" : "LLM 応答なし・フォールバック");
      if (res.usi === "resign") {
        setStatusText("対局終了（投了）");
        return;
      }
      const mv = usiToMove(res.usi);
      if (!mv) {
        setStatusText("AI 不正手");
        setThinking(false);
        return;
      }
      const all = board.legalMoves();
      const found = all.find((l) => l.usi === mv.usi);
      if (!found) {
        setStatusText("AI 不合法手");
        setThinking(false);
        return;
      }
      applyMove(found);
    } catch (e) {
      setStatusText("エンジンエラー");
      setEngineMsg(String(e));
    } finally {
      setThinking(false);
    }
  };

  const handleDropSelect = (t: string) => {
    const c = board.turn === "b" ? "b" : "w";
    setDropPiece({ t, c });
  };

  const handleReset = () => {
    setBoard(initialBoard());
    setHistory([]);
    setSelected(null);
    setDropPiece(null);
    setStatusText("先手の番");
    setEngineMsg("");
  };

  const gameOver = board.isGameOver();

  return (
    <div style={{ padding: 16, fontFamily: "system-ui, sans-serif", maxWidth: 960, margin: "0 auto", display: "flex", gap: 16, alignItems: "flex-start" }}>
      <div style={{ flex: 1, minWidth: 320 }}>
        <h1 style={{ marginBottom: 12, fontSize: 24 }}>将棋AI</h1>
        <GameStatus turn={board.turn} ply={board.ply} gameOver={gameOver} statusText={statusText} />
        <div style={{ display: "flex", gap: 16, marginTop: 12 }}>
          <div style={{ flex: 1 }}>
            <BoardView board={board} selected={selected} legal={selected && !dropPiece ? legalForSquare(selected.x, selected.y) : []} onSquare={handleSquare} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <PieceStand color={board.turn} hand={board.hand[board.turn]} onSelect={handleDropSelect} selected={(dropPiece?.t as import("./shogi").PType) ?? null} />
            <div style={{ paddingTop: 8 }}>
              <button onClick={handleReset} style={{ padding: "6px 12px", fontSize: 13 }}>対局リセット</button>
            </div>
          </div>
        </div>
        <div style={{ marginTop: 14, padding: 10, border: "1px solid #ddd", borderRadius: 6, background: "#fafafa" }}>
          <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6 }}>棋譜</div>
          <MoveList history={history} onSelect={() => {}} currentIndex={history.length} />
        </div>
      </div>
      <div style={{ width: 260 }}>
        <EnginePanel engineUrl={engineUrl} setEngineUrl={setEngineUrl} thinking={thinking} engineMsg={engineMsg} onEngineMove={aiMove} disabled={gameOver || thinking} />
      </div>
    </div>
  );
}
