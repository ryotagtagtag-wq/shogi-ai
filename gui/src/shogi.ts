export type Color = "b" | "w";
export type PType = "K" | "R" | "B" | "G" | "S" | "N" | "L" | "P";

export interface Piece {
  c: Color;
  t: PType;
  p: boolean;
}

export type Cell = Piece | null;

export interface Move {
  fx: number;
  fy: number;
  tx: number;
  ty: number;
  promote: boolean;
  drop: boolean;
  piece?: Piece;
  captured?: PType;
  usi: string;
}

const PROMOTABLE: PType[] = ["R", "B", "S", "N", "L", "P"];

function dir(color: Color): number {
  return color === "b" ? -1 : 1;
}

export function squareToUsi(x: number, y: number): string {
  return String(x + 1) + String.fromCharCode(97 + y);
}

export function usiToSquare(s: string): { x: number; y: number } {
  return { x: Number.parseInt(s[0], 10) - 1, y: s.charCodeAt(1) - 97 };
}

export function usiToMove(usi: string): Move | null {
  const dropM = /^([KRBGSNLP])\*([1-9][a-i])$/.exec(usi);
  if (dropM) {
    const to = usiToSquare(dropM[2]);
    const piece: Piece = { c: "b", t: dropM[1] as PType, p: false };
    return {
      fx: -1,
      fy: -1,
      tx: to.x,
      ty: to.y,
      promote: false,
      drop: true,
      piece,
      usi,
    };
  }
  const m = /^([1-9][a-i])([1-9][a-i])(\+?)$/.exec(usi);
  if (!m) return null;
  const f = usiToSquare(m[1]);
  const t = usiToSquare(m[2]);
  return {
    fx: f.x,
    fy: f.y,
    tx: t.x,
    ty: t.y,
    promote: m[3] === "+",
    drop: false,
    usi,
  };
}

export function usiLabel(usi: string): string {
  const m = usi.match(/^([KRBGSNLP])\*([1-9][a-i])$/);
  if (m) {
    const name: Record<PType, string> = {
      K: "玉", R: "飛", B: "角", G: "金", S: "銀", N: "桂", L: "香", P: "歩",
    };
    return `☗${m[2]}打(${name[m[1] as PType]})`;
  }
  const mm = /^([1-9][a-i])([1-9][a-i])(\+?)$/.exec(usi);
  if (!mm) return usi;
  return `${mm[1]}${mm[2]}${mm[3] ? "成" : ""}`;
}

export class Board {
  cells: Cell[][] = Array.from({ length: 9 }, () => Array(9).fill(null));
  hand: Record<Color, PType[]> = { b: [], w: [] };
  turn: Color = "b";
  ply = 0;

  static initial(): Board {
    const b = new Board();
    const place = (x: number, y: number, c: Color, t: PType) => {
      b.cells[y][x] = { c, t, p: false };
    };
    const back = ["L", "N", "S", "G", "K", "G", "S", "N", "L"] as const;
    back.forEach((t, x) => place(x, 0, "w", t));
    place(8, 1, "w", "R");
    place(0, 1, "w", "B");
    for (let x = 0; x < 9; x++) place(x, 2, "w", "P");
    back.forEach((t, x) => place(x, 8, "b", t));
    place(0, 7, "b", "R");
    place(8, 7, "b", "B");
    for (let x = 0; x < 9; x++) place(x, 6, "b", "P");
    return b;
  }

  clone(): Board {
    const nb = new Board();
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 9; x++) {
        const src = this.cells[y][x];
        nb.cells[y][x] = src ? { c: src.c, t: src.t, p: src.p } : null;
      }
    }
    nb.hand = { b: [...this.hand.b], w: [...this.hand.w] };
    nb.turn = this.turn;
    nb.ply = this.ply;
    return nb;
  }

  get(x: number, y: number): Cell | null {
    if (x < 0 || x > 8 || y < 0 || y > 8) return null;
    return this.cells[y][x];
  }

  findKing(c: Color): { x: number; y: number } | null {
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 9; x++) {
        const p = this.cells[y][x];
        if (p && p.c === c && p.t === "K" && !p.p) return { x, y };
      }
    }
    return null;
  }

  isGameOver(): boolean {
    return this.legalMoves().length === 0;
  }

  isAttacked(tx: number, ty: number, by: Color): boolean {
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 9; x++) {
        const p = this.cells[y][x];
        if (!p || p.c !== by) continue;
        if (this.pieceAttacks(p, x, y, tx, ty)) return true;
      }
    }
    return false;
  }

  private pieceAttacks(p: Piece, x: number, y: number, tx: number, ty: number): boolean {
    const d = dir(p.c);
    const dx = tx - x;
    const dy = ty - y;
    const t = p.t;

    if (t === "K") return Math.abs(dx) <= 1 && Math.abs(dy) <= 1 && (dx !== 0 || dy !== 0);
    if (t === "P") return Math.abs(dx) === 1 && dy === d;
    if (t === "N") return Math.abs(dx) === 1 && Math.abs(dy) === 2 && dy === 2 * d;
    if (t === "L") return dx === 0 && dy * d > 0 && this.clearPath(x, y, tx, ty);
    if (t === "G") return goldDirs(d).some(([gx, gy]) => dx === gx && dy === gy);
    if (t === "S") return silverDirs(d).some(([gx, gy]) => dx === gx && dy === gy);
    if (t === "R") {
      if ((dx === 0 || dy === 0) && this.clearPath(x, y, tx, ty)) return true;
      if (p.p && Math.abs(dx) <= 1 && Math.abs(dy) <= 1 && (dx !== 0 || dy !== 0)) return true;
      return false;
    }
    if (t === "B") {
      if (Math.abs(dx) === Math.abs(dy) && dx !== 0 && this.clearPath(x, y, tx, ty)) return true;
      if (p.p && Math.abs(dx) <= 1 && Math.abs(dy) <= 1 && (dx !== 0 || dy !== 0)) return true;
      return false;
    }
    if (p.p) return goldDirs(d).some(([gx, gy]) => dx === gx && dy === gy);
    return false;
  }

  private clearPath(x: number, y: number, tx: number, ty: number): boolean {
    const sx = Math.sign(tx - x);
    const sy = Math.sign(ty - y);
    let cx = x + sx;
    let cy = y + sy;
    while (cx !== tx || cy !== ty) {
      if (this.get(cx, cy) !== null) return false;
      cx += sx;
      cy += sy;
    }
    return true;
  }

  generateCandidateMoves(): Move[] {
    const moves: Move[] = [];
    const c = this.turn;

    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 9; x++) {
        const p = this.cells[y][x];
        if (!p || p.c !== c) continue;
        for (const [dx, dy, slide] of this.moveOffsets(p)) {
          if (slide) {
            let cx = x + dx;
            let cy = y + dy;
            while (cx >= 0 && cx < 9 && cy >= 0 && cy < 9) {
              const target = this.get(cx, cy);
              if (target === null) {
                this.addMove(moves, p, x, y, cx, cy);
              } else if (target.c !== c) {
                this.addMove(moves, p, x, y, cx, cy, target.t);
                break;
              } else {
                break;
              }
              cx += dx;
              cy += dy;
            }
          } else {
            const cx = x + dx;
            const cy = y + dy;
            if (cx < 0 || cx > 8 || cy < 0 || cy > 8) continue;
            const target = this.get(cx, cy);
            if (target === null) {
              this.addMove(moves, p, x, y, cx, cy);
            } else if (target.c !== c) {
              this.addMove(moves, p, x, y, cx, cy, target.t);
            }
          }
        }
      }
    }

    for (const t of this.hand[c]) {
      for (let y = 0; y < 9; y++) {
        for (let x = 0; x < 9; x++) {
          if (this.get(x, y) !== null) continue;
          if (!this.canDrop(c, t, x, y)) continue;
          moves.push({
            fx: -1,
            fy: -1,
            tx: x,
            ty: y,
            promote: false,
            drop: true,
            piece: { c, t, p: false },
            usi: t + "*" + squareToUsi(x, y),
          });
        }
      }
    }
    return moves;
  }

  private moveOffsets(p: Piece): [number, number, boolean][] {
    const d = dir(p.c);
    const t = p.t;
    const out: [number, number, boolean][] = [];
    const step = (list: [number, number][]) => list.forEach(([dx, dy]) => out.push([dx, d * dy, false]));
    const slide = (list: [number, number][]) => list.forEach(([dx, dy]) => out.push([dx, d * dy, true]));

    if (t === "R") {
      slide([
        [0, -1], [-1, 0], [1, 0], [0, 1],
      ]);
      if (p.p) step(kingDirs());
    } else if (t === "B") {
      slide([[-1, -1], [1, -1], [-1, 1], [1, 1]]);
      if (p.p) step(kingDirs());
    } else if (t === "L") {
      slide([[0, 1]]);
    } else if (t === "P") {
      step([[0, 1]]);
    } else if (t === "N") {
      step([[-1, 2], [1, 2]]);
    } else if (t === "G") {
      step([[0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]]);
    } else if (t === "S") {
      step([[0, 1], [-1, 1], [1, 1], [-1, -1], [1, -1]]);
    } else if (t === "K") {
      step(kingDirs());
    }

    if (p.p && t !== "R" && t !== "B") {
      step([[0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]]);
    }
    return out;
  }

  private addMove(
    moves: Move[],
    p: Piece,
    fx: number,
    fy: number,
    tx: number,
    ty: number,
    captured?: PType,
  ) {
    const c = p.c;
    const t = p.t;
    const promotable = PROMOTABLE.includes(t) && !p.p;
    const inZone = c === "b" ? fy <= 2 || ty <= 2 : fy >= 6 || ty >= 6;
    const canPromote = promotable && inZone;
    let mustPromote = false;
    if (t === "P" && ((c === "b" && ty === 8) || (c === "w" && ty === 0))) mustPromote = true;
    if (t === "L" && ((c === "b" && ty === 8) || (c === "w" && ty === 0))) mustPromote = true;
    if (t === "N" && ((c === "b" && ty >= 7) || (c === "w" && ty <= 1))) mustPromote = true;

    const promoteOptions = mustPromote ? [true] : canPromote ? [false, true] : [false];
    for (const promote of promoteOptions) {
      moves.push({
        fx,
        fy,
        tx,
        ty,
        promote,
        drop: false,
        piece: p,
        captured,
        usi: squareToUsi(fx, fy) + squareToUsi(tx, ty) + (promote ? "+" : ""),
      });
    }
  }

  private canDrop(c: Color, t: PType, x: number, y: number): boolean {
    const lastRank = c === "b" ? 8 : 0;
    if ((t === "P" || t === "L") && y === lastRank) return false;
    if (t === "N" && (c === "b" ? y >= 7 : y <= 1)) return false;
    if (t === "P") {
      for (let yy = 0; yy < 9; yy++) {
        const pp = this.get(x, yy);
        if (pp && pp.c === c && pp.t === "P" && !pp.p) return false;
      }
    }
    return true;
  }

  apply(move: Move): Board {
    const nb = this.clone();
    const c = this.turn;
    if (move.drop && move.piece) {
      nb.cells[move.ty][move.tx] = move.piece;
      const idx = nb.hand[c].indexOf(move.piece.t);
      if (idx >= 0) nb.hand[c].splice(idx, 1);
    } else {
      const src = nb.cells[move.fy][move.fx];
      if (!src) return nb;
      nb.cells[move.ty][move.tx] = { c: src.c, t: src.t, p: move.promote };
      nb.cells[move.fy][move.fx] = null;
      if (move.captured) nb.hand[c].push(move.captured);
    }
    nb.turn = c === "b" ? "w" : "b";
    nb.ply = this.ply + 1;
    return nb;
  }

  legalMoves(): Move[] {
    const c = this.turn;
    const king = this.findKing(c);
    if (!king) return [];
    const legal: Move[] = [];
    for (const m of this.generateCandidateMoves()) {
      const nb = this.apply(m);
      const k2 = nb.findKing(c);
      if (!k2) continue;
      if (!nb.isAttacked(k2.x, k2.y, c === "b" ? "w" : "b")) legal.push(m);
    }
    return legal;
  }

  sfen(): string {
    let rows = "";
    for (let y = 0; y < 9; y++) {
      let empty = 0;
      const row: string[] = [];
      for (let x = 0; x < 9; x++) {
        const p = this.cells[y][x];
        if (p === null) { empty++; continue; }
        if (empty > 0) { row.push(String(empty)); empty = 0; }
        const base =
          p.t === "P" ? "p" : p.t === "L" ? "l" : p.t === "N" ? "n" : p.t === "S" ? "s"
          : p.t === "G" ? "g" : p.t === "B" ? "b" : p.t === "R" ? "r" : "k";
        const ch = p.c === "b" ? base.toUpperCase() : base;
        row.push(p.p ? "+" + ch : ch);
      }
      if (empty > 0) row.push(String(empty));
      rows += row.join("/");
    }
    return rows + " " + (this.turn === "b" ? "b" : "w") + " -";
  }
}

function kingDirs(): [number, number][] {
  return [
    [-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1],
  ];
}

function goldDirs(d: number): [number, number][] {
  return [
    [0, d], [-1, 0], [1, 0], [-1, -d], [1, -d],
  ];
}

function silverDirs(d: number): [number, number][] {
  return [
    [0, d], [-1, d], [1, d], [-1, -d], [1, -d],
  ];
}

export function initialBoard(): Board {
  return Board.initial();
}
