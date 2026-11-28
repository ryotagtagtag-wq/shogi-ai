import { Board, squareToUsi, Piece } from "./shogi";
import PieceView from "./piece";

function pieceKey(p: Piece | null): string {
  if (!p) return "";
  return (p.c === "b" ? "b" : "w") + (p.p ? "+" : "") + p.t;
}

interface Props {
  board: Board;
  selected: { x: number; y: number } | null;
  legal: { tx: number; ty: number; usi: string }[];
  onSquare: (x: number, y: number) => void;
}

const SQUARE = 56;

export default function BoardView({ board, selected, legal, onSquare }: Props) {
  const legalSet = new Set(legal.map((l) => `${l.tx},${l.ty}`));
  const pieceSize = SQUARE * 0.78;

  return (
    <div>
      <div style={{ display: "flex", gap: 2, justifyContent: "center", marginBottom: 6 }}>
        {["9", "8", "7", "6", "5", "4", "3", "2", "1"].map((f) => (
          <div key={f} style={{ width: SQUARE, height: SQUARE, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: "#666", fontWeight: 600 }}>
            {f}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
        {["a", "b", "c", "d", "e", "f", "g", "h", "i"].map((rank, y) => (
          <div key={rank} style={{ display: "flex", gap: 0 }}>
            <div style={{ width: SQUARE, height: SQUARE, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: "#666", fontWeight: 600 }}>
              {rank}
            </div>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((_, x) => {
              const p = board.get(x, y);
              const isSelected = selected?.x === x && selected?.y === y;
              const isLegal = legalSet.has(`${x},${y}`);
              const isLight = (x + y) % 2 === 0;
              return (
                <div
                  key={x}
                  onMouseDown={() => onSquare(x, y)}
                  style={{
                    width: SQUARE,
                    height: SQUARE,
                    background: isLegal ? "#b3e5fc" : isSelected ? "#ffe082" : isLight ? "#f5f5f5" : "#e0e0e0",
                    border: "0.5px solid #999",
                    boxSizing: "border-box",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    userSelect: "none",
                  }}
                  title={p ? `${pieceKey(p)} ${squareToUsi(x, y)}` : squareToUsi(x, y)}
                >
                  {p && <PieceView piece={p} size={pieceSize} selected={isSelected} legal={isLegal} />}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 2, justifyContent: "center", marginTop: 6 }}>
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((f) => (
          <div key={f} style={{ width: SQUARE, height: SQUARE, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: "#666", fontWeight: 600 }}>
            {f}
          </div>
        ))}
      </div>
    </div>
  );
}
