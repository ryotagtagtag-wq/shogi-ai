interface Props {
  turn: "b" | "w";
  ply: number;
  gameOver: boolean;
  statusText: string;
}

const TURN_NAME: Record<"b" | "w", string> = { b: "先手（黒）", w: "後手（白）" };

export default function GameStatus({ turn, ply, gameOver, statusText }: Props) {
  return (
    <div style={{ padding: 12, border: "1px solid #ccc", borderRadius: 8, background: "#fafafa" }}>
      <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>
        {gameOver ? "対局終了" : `手番：${TURN_NAME[turn]}`}
      </div>
      <div style={{ fontSize: 13, color: "#555" }}>手数：{ply}</div>
      {statusText && <div style={{ marginTop: 6, fontSize: 12, color: "#666" }}>{statusText}</div>}
    </div>
  );
}
