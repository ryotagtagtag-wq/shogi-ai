import { useState, useEffect, useRef } from "react";
import { Board, usiToMove, initialBoard } from "./shogi";
import { ShogiEngine } from "./engine";
import BoardView from "./Board";

export default function App() {
  const [board, setBoard] = useState<Board>(initialBoard());
  const [selected, setSelected] = useState<{ x: number; y: number } | null>(null);
  const [legal, setLegal] = useState<{ tx: number; ty: number; usi: string }[]>([]);
  const [status, setStatus] = useState("黒の番");
  const [engineUrl, setEngineUrl] = useState("http://localhost:8080");
  const [engineMsg, setEngineMsg] = useState("");

  const engine = useRef(new ShogiEngine(engineUrl));

  useEffect(() => {
    engine.current.setBaseUrl(engineUrl);
  }, [engineUrl]);

  const legalForSquare = (x: number, y: number) => {
    const all = board.legalMoves();
    return all
      .filter((m) => !m.drop && m.fx === x && m.fy === y)
      .map((m) => ({ tx: m.tx, ty: m.ty, usi: m.usi }));
  };

  const handleSquare = (x: number, y: number) => {
    const p = board.get(x, y);
    if (selected) {
      const mv = legal.find((l) => l.tx === x && l.ty === y);
      if (mv) {
        applyUsi(mv.usi);
        setSelected(null);
        setLegal([]);
        return;
      }
      if (p && p.c === board.turn) {
        setSelected({ x, y });
        setLegal(legalForSquare(x, y));
      } else {
        setSelected(null);
        setLegal([]);
      }
      return;
    }
    if (p && p.c === board.turn) {
      setSelected({ x, y });
      setLegal(legalForSquare(x, y));
    }
  };

  const applyUsi = (usi: string) => {
    const m = usiToMove(usi);
    if (!m) { setStatus("不正な USI です"); return; }
    const all = board.legalMoves();
    const found = all.find((l) => {
      if (l.drop) return l.usi === usi;
      return l.fx === m.fx && l.fy === m.fy && l.tx === m.tx && l.ty === m.ty && l.promote === m.promote;
    });
    if (!found) { setStatus("不合法手です"); return; }
    const nb = board.apply(found);
    setBoard(nb);
    setSelected(null);
    setLegal([]);
    setStatus(nb.turn === "b" ? "黒の番" : "白の番");
    setEngineMsg("");
  };

  const handleBestMove = async () => {
    setStatus("AI 思考中...");
    setEngineMsg("");
    try {
      const res = await engine.current.bestMove(board);
      setEngineMsg(res.source === "llm" ? "LLM 指し手" : "LLM 応答なし・フォールバック");
      applyUsi(res.usi);
    } catch (e) {
      setStatus("エンジンエラー");
      setEngineMsg(String(e));
    }
  };

  const handleMoveInput = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter") return;
    const usi = moveText.trim();
    if (!usi) return;
    applyUsi(usi);
    setMoveText("");
  };

  const handleReset = () => {
    setBoard(initialBoard());
    setSelected(null);
    setLegal([]);
    setStatus("黒の番");
    setEngineMsg("");
  };

  const [moveText, setMoveText] = useState("");
  const turnLabel = board.turn === "b" ? "黒" : "白";

  return (
    <div style={{ padding: 20, fontFamily: "system-ui, sans-serif", maxWidth: 720, margin: "0 auto" }}>
      <h1>将棋AI</h1>
      <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
        <label>エンジンURL: </label>
        <input
          value={engineUrl}
          onChange={(e) => setEngineUrl(e.target.value)}
          style={{ width: 170 }}
        />
        <button onClick={handleBestMove} disabled={!engineUrl}>
          AI に指させる ({turnLabel})
        </button>
        <button onClick={handleReset}>対局リセット</button>
        <span style={{ marginLeft: 8, color: "#666", fontSize: 14 }}>{status}</span>
        {engineMsg && <span style={{ marginLeft: 8, color: "#666", fontSize: 12 }}>({engineMsg})</span>}
      </div>
      <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
        <div>
          <div style={{ marginBottom: 6, fontSize: 14, fontWeight: 600 }}>盤面</div>
          <BoardView board={board} selected={selected} legal={legal} onSquare={handleSquare} />
        </div>
        <div style={{ paddingTop: 10 }}>
          <div style={{ marginBottom: 6, fontSize: 14, fontWeight: 600 }}>USI 指し手入力</div>
          <input
            value={moveText}
            onChange={(e) => setMoveText(e.target.value)}
            onKeyDown={handleMoveInput}
            placeholder="例: 7g7f"
            style={{ width: 110, marginRight: 6 }}
          />
          <button onClick={() => { applyUsi(moveText); setMoveText(""); }}>指す</button>
          <div style={{ marginTop: 6, fontSize: 12, color: "#666" }}>
            合法手: {legal.map((l) => l.usi).join(" ")}
          </div>
        </div>
      </div>
    </div>
  );
}
