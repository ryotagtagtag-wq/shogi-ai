import { Piece } from "./shogi";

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

interface Props {
  piece: Piece | null;
  size: number;
  selected?: boolean;
  legal?: boolean;
  onClick?: () => void;
}

export default function PieceView({ piece, size, selected, legal, onClick }: Props) {
  if (!piece) return null;
  const char = PIECE_CHAR[pieceKey(piece)] || "";
  const isBlack = piece.c === "b";
  const promoted = piece.p;
  const textColor = isBlack ? "#1a1a1a" : "#c00000";
  const bodyColor = selected ? "#ffe082" : legal ? "#b3e5fc" : "#f7f3e8";
  const borderColor = promoted ? "#8d6e63" : isBlack ? "#5d4037" : "#5d4037";

  const cx = size / 2;
  const top = size * 0.16;
  const side = size * 0.19;
  const bottom = size * 0.84;
  const midY = size * 0.36;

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
      <path
        d={`M ${cx - side},${top} L ${cx + side},${top} L ${cx + side * 1.35},${midY} L ${cx},${bottom} L ${cx - side * 1.35},${midY} Z`}
        fill={bodyColor}
        stroke={borderColor}
        strokeWidth={size * 0.045}
        filter="url(#shadow)"
      />
      <text
        x={cx}
        y={size * 0.58}
        textAnchor="middle"
        dominantBaseline="middle"
        fill={textColor}
        fontSize={size * 0.40}
        fontWeight={promoted ? "600" : "700"}
        fontFamily="serif, 'MS Minio', 'Hiragino Mincho ProN', serif"
      >
        {char}
      </text>
    </svg>
  );
}

function pieceKey(p: Piece): string {
  return (p.c === "b" ? "b" : "w") + (p.p ? "+" : "") + p.t;
}
