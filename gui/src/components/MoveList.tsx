import { Move } from "../shogi";

interface Props {
  history: Move[];
  onSelect: (index: number) => void;
  currentIndex: number;
}

const PIECE_LABEL: Record<string, string> = {
  K: "玉", R: "飛", B: "角", G: "金", S: "銀", N: "桂", L: "香", P: "歩",
};

function usiJapanese(usi: string): string {
  const drop = usi.match(/^([KRBGSNLP])\*([1-9][a-i])$/);
  if (drop) return `${drop[2]}打(${PIECE_LABEL[drop[1]]})`;
  const mm = /^([1-9][a-i])([1-9][a-i])(\+?)$/.exec(usi);
  if (!mm) return usi;
  return `${mm[1]}${mm[2]}${mm[3] ? "成" : ""}`;
}

export default function MoveList({ history, onSelect, currentIndex }: Props) {
  const rows: { no: number; black: Move | null; white: Move | null }[] = [];
  for (let i = 0; i < history.length; i += 2) {
    rows.push({ no: i / 2 + 1, black: history[i] ?? null, white: history[i + 1] ?? null });
  }

  return (
    <div style={{ padding: 10, borderLeft: "1px solid #ccc", minWidth: 220 }}>
      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8, borderBottom: "1px solid #eee", paddingBottom: 4 }}>
        棋譜
      </div>
      <div style={{ maxHeight: 400, overflowY: "auto", fontSize: 13, lineHeight: 1.6 }}>
        {rows.map((row) => (
          <div
            key={row.no}
            style={{
              display: "flex",
              gap: 8,
              alignItems: "baseline",
              marginBottom: 6,
              cursor: "pointer",
              background: row.no <= currentIndex ? "#fff3e0" : "#fff",
              padding: 4,
              borderRadius: 4,
              border: row.no === currentIndex ? "1px solid #ffa000" : "transparent",
            }}
            onClick={() => onSelect(row.no - 1)}
          >
            <span style={{ fontWeight: 700, color: "#666", minWidth: 24 }}>{row.no}.</span>
            {row.black && (
              <span
                style={{ color: "#1a1a1a", fontWeight: 700, fontFamily: "serif" }}
                title={usiJapanese(row.black.usi)}
              >
                ▲{usiJapanese(row.black.usi)}
              </span>
            )}
            {row.white && (
              <span
                style={{ color: "#c00000", fontWeight: 700, marginLeft: 10, fontFamily: "serif" }}
                title={usiJapanese(row.white.usi)}
              >
                △{usiJapanese(row.white.usi)}
              </span>
            )}
          </div>
        ))}
        {history.length === 0 && <div style={{ color: "#999", fontSize: 12 }}>（棋譜なし）</div>}
      </div>
    </div>
  );
}
