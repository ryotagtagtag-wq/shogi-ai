import { Board, squareToUsi, Piece } from "./shogi";

const PIECE_CHAR: Record<string, string> = {
  bK: "王", wK: "玉",
  bR: "飛", wR: "飛",
  bB: "角", wB: "角",
  bG: "金", wG: "金",
  bS: "銀", wS: "銀",
  bN: "桂", wN: "桂",
  bL: "香", wL: "香",
  bP: "歩", wP: "歩",
  "b+R": "竜", "w+R": "竜",
  "b+B": "馬", "w+B": "馬",
  "b+G": "金", "w+G": "金",
  "b+S": "と", "w+S": "と",
  "b+N": "と", "w+N": "と",
  "b+L": "と", "w+L": "と",
  "b+P": "と", "w+P": "と",
};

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

const SQUARE = 48;

export default function BoardView({ board, selected, legal, onSquare }: Props) {
  const legalSet = new Set(legal.map((l) => `${l.tx},${l.ty}`));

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
              const key = pieceKey(p);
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
                    color: p ? (p.c === "b" ? "#1a1a1a" : "#888") : "transparent",
                    fontWeight: p ? (p.c === "b" ? 700 : 500) : 400,
                    fontSize: 24,
                    cursor: "pointer",
                    userSelect: "none",
                  }}
                  title={key ? `${key} ${squareToUsi(x, y)}` : squareToUsi(x, y)}
                >
                  {PIECE_CHAR[key] || ""}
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
