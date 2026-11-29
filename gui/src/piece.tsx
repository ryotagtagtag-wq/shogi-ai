import { Piece } from "./shogi";

const PIECE_FILE: Record<string, string> = {
  bK: "0OU", wK: "1OU",
  bR: "0HI", wR: "1HI",
  bB: "0KA", wB: "1KA",
  bG: "0KI", wG: "1KI",
  bS: "0GI", wS: "1GI",
  bN: "0KE", wN: "1KE",
  bL: "0KY", wL: "1KY",
  bP: "0FU", wP: "1FU",
  "b+R": "0RY", "w+R": "1RY",
  "b+B": "0UM", "w+B": "1UM",
  "b+G": "0KI", "w+G": "1KI",
  "b+S": "0TO", "w+S": "1TO",
  "b+N": "0NK", "w+N": "1NK",
  "b+L": "0NY", "w+L": "1NY",
  "b+P": "0TO", "w+P": "1TO",
};

interface Props {
  piece: Piece | null;
  size: number;
  selected?: boolean;
  legal?: boolean;
  onClick?: () => void;
}

export default function PieceView({ piece, size, selected, legal, onClick }: Props) {
  if (!piece) return null;
  const file = PIECE_FILE[pieceKey(piece)];
  if (!file) return null;
  const src = `/pieces/minase/${file}.svg`;
  const isBlack = piece.c === "b";
  const bodyColor = selected ? "#ffe082" : legal ? "#b3e5fc" : "#f7f3e8";
  const borderColor = piece.p ? "#8d6e63" : isBlack ? "#5d4037" : "#5d4037";

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      onClick={onClick}
      style={{
        cursor: "pointer",
        userSelect: "none",
        display: "block",
        outline: selected ? "2px solid #ffa000" : "none",
      }}
    >
      <defs>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1" stdDeviation="1" flood-opacity="0.35" />
        </filter>
      </defs>
      <rect
        x="0"
        y="0"
        width={size}
        height={size}
        fill={bodyColor}
        stroke={borderColor}
        strokeWidth={size * 0.03}
        filter="url(#shadow)"
      />
      <image
        href={src}
        x={size * 0.06}
        y={size * 0.06}
        width={size * 0.88}
        height={size * 0.88}
        preserveAspectRatio="xMidYMid meet"
      />
      {piece.p && (
        <text
          x={size * 0.9}
          y={size * 0.14}
          textAnchor="end"
          fill={piece.c === "b" ? "#1a1a1a" : "#c00000"}
          fontSize={size * 0.16}
          fontWeight="700"
          fontFamily="sans-serif"
        >
          +成
        </text>
      )}
    </svg>
  );
}

function pieceKey(p: Piece): string {
  return (p.c === "b" ? "b" : "w") + (p.p ? "+" : "") + p.t;
}
