import { PType } from "../shogi";

interface Props {
  color: "b" | "w";
  hand: PType[];
  onSelect: (t: PType) => void;
  selected: PType | null;
}

const PIECE_LABEL: Record<PType, string> = {
  K: "玉", R: "飛", B: "角", G: "金", S: "銀", N: "桂", L: "香", P: "歩",
};

const COLOR_NAME: Record<"b" | "w", string> = { b: "先手", w: "後手" };

export default function PieceStand({ color, hand, onSelect, selected }: Props) {
  const counts: Record<PType, number> = { K: 0, R: 0, B: 0, G: 0, S: 0, N: 0, L: 0, P: 0 };
  for (const t of hand) counts[t]++;

  const types: PType[] = ["P", "L", "N", "S", "G", "B", "R"];
  const total = hand.length;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, padding: 8 }}>
      <div style={{ fontWeight: 700, fontSize: 14, color: color === "b" ? "#1a1a1a" : "#c00000" }}>
        {COLOR_NAME[color]} 持ち駒 ({total})
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "justify" }}>
        {types.map((t) => {
          const n = counts[t];
          if (n === 0) return null;
          return (
            <button
              key={t}
              onClick={() => onSelect(t)}
              style={{
                width: 44,
                height: 44,
                border: `2px ${selected === t ? "solid #ffa000" : "solid #999"}`,
                borderRadius: 6,
                background: selected === t ? "#ffe082" : "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                fontWeight: 700,
                fontSize: 20,
                color: color === "b" ? "#1a1a1a" : "#c00000",
                fontFamily: "serif",
              }}
            >
              {PIECE_LABEL[t]} {n > 1 ? `×${n}` : ""}
            </button>
          );
        })}
      </div>
    </div>
  );
}
