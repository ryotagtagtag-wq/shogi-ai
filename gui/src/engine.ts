import { usiToMove, Board, type Move } from "./shogi";

export interface EngineMove {
  usi: string;
  source: "llm" | "fallback";
}

const DEFAULT_BASE_URL = "http://localhost:5173";

export class ShogiEngine {
  private baseUrl: string;

  constructor(baseUrl = DEFAULT_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  setBaseUrl(url: string) {
    this.baseUrl = url.replace(/\/+$/, "");
  }

  private buildPrompt(board: Board, legal: Move[]): string {
    const moves = legal.map((m) => m.usi).join(", ");
    return (
      "あなたは将棋AIです。以下の将棋局面で、合法手の中から最善手を1手 USI 形式で出力してください。\n" +
      "出力は USI 形式の指し手のみ（例: 7g7f、3c3d+、7h7i+）。余計な文字、日本語、解説は一切含めないでください。\n" +
      "局面 (SFEN): " + board.sfen() + "\n" +
      "手番: " + board.turn + "\n" +
      "合法手: " + moves + "\n" +
      "bestmove: "
    );
  }

  private async askLlm(prompt: string): Promise<string> {
    try {
      const res = await fetch(`${this.baseUrl}/api/completion`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          n_predict: 8,
          temperature: 0.7,
          top_p: 0.95,
          stop: ["\n", " ", ";"],
        }),
        signal: AbortSignal.timeout(30000),
      });
      if (!res.ok) return "";
      const json = await res.json();
      const content = typeof json === "object" && json ? String((json as { content?: unknown }).content ?? "") : "";
      const m = content.match(/\b([1-9][a-i][1-9][a-i]\+?)\b/);
      return m ? m[1] : "";
    } catch {
      return "";
    }
  }

  async bestMove(board: Board): Promise<EngineMove> {
    const legal = board.legalMoves();
    if (legal.length === 0) {
      return { usi: "resign", source: "fallback" };
    }
    let usi = await this.askLlm(this.buildPrompt(board, legal));
    const candidate = usiToMove(usi);
    if (!candidate) {
      const mv = legal[Math.floor(Math.random() * legal.length)];
      return { usi: mv.usi, source: "fallback" };
    }
    if (!legal.some((l) => l.usi === candidate.usi)) {
      const mv = legal[Math.floor(Math.random() * legal.length)];
      return { usi: mv.usi, source: "fallback" };
    }
    return { usi: candidate.usi, source: "llm" };
  }
}
