interface Props {
  engineUrl: string;
  setEngineUrl: (v: string) => void;
  thinking: boolean;
  engineMsg: string;
  onEngineMove: () => Promise<void>;
  disabled: boolean;
}

export default function EnginePanel({ engineUrl, setEngineUrl, thinking, engineMsg, onEngineMove, disabled }: Props) {
  return (
    <div style={{ padding: 12, border: "1px solid #ccc", borderRadius: 8, background: "#f7f7f7" }}>
      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8 }}>対局エンジン</div>
      <div style={{ display: "flex", gap: 6, marginBottom: 8, alignItems: "center" }}>
        <label style={{ fontSize: 12 }}>URL:</label>
        <input
          value={engineUrl}
          onChange={(e) => setEngineUrl(e.target.value)}
          disabled={disabled}
          style={{ flex: 1, padding: 4, fontSize: 12 }}
        />
      </div>
      <button
        onClick={onEngineMove}
        disabled={disabled || thinking}
        style={{
          width: "100%",
          padding: 8,
          background: thinking ? "#ccc" : "#1976d2",
          color: "#fff",
          border: "none",
          borderRadius: 4,
          cursor: (disabled || thinking) ? "not-allowed" : "pointer",
          fontWeight: 700,
        }}
      >
        {thinking ? "AI 思考中..." : "AI に指させる"}
      </button>
      {engineMsg && (
        <div style={{ marginTop: 8, fontSize: 12, color: "#666", fontStyle: "italic" }}>{engineMsg}</div>
      )}
    </div>
  );
}
