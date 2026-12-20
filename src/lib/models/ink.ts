import { decal, type Point, random, textWidthFont } from "./kit";

type Paint = string | CanvasGradient;

/** Zeichenfläche in Millimetern für Aufkleber und bedruckte Bleche: x nach rechts ab `ox` links der Null, y nach oben. */
export class Ink {
  constructor(readonly c: CanvasRenderingContext2D, readonly s: number, readonly h: number, readonly ox: number) {}
  private x(x: number) { return (x + this.ox) * this.s; }
  private y(y: number) { return (this.h - y) * this.s; }

  trace(points: Point[]) {
    this.c.beginPath();
    for (const [x, y] of points) this.c.lineTo(this.x(x), this.y(y));
  }
  fill(points: Point[], paint: Paint) {
    this.trace(points);
    this.c.fillStyle = paint;
    this.c.fill();
  }
  rect(x: number, y: number, w: number, h: number, paint: Paint) { this.fill([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], paint); }
  line(points: Point[], color: string, width: number) {
    this.trace(points);
    this.c.strokeStyle = color;
    this.c.lineWidth = width * this.s;
    this.c.stroke();
  }
  circle(x: number, y: number, r: number, paint: string, width = 0) {
    this.c.beginPath();
    this.c.arc(this.x(x), this.y(y), r * this.s, 0, Math.PI * 2);
    if (width) {
      this.c.strokeStyle = paint;
      this.c.lineWidth = width * this.s;
      this.c.stroke();
    } else {
      this.c.fillStyle = paint;
      this.c.fill();
    }
  }
  fade(from: Point, to: Point, ...colors: string[]) {
    const gradient = this.c.createLinearGradient(this.x(from[0]), this.y(from[1]), this.x(to[0]), this.y(to[1]));
    colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color));
    return gradient;
  }

  /** Schrift, senkrecht mittig auf y. Passt sie nicht in `width`, wird sie kleiner. */
  word(text: string, x: number, y: number, width: number, height: number, color: string, { align = "left", weight = 800, lean = 0, turn = 0 }: { align?: CanvasTextAlign; weight?: number; lean?: number; turn?: number } = {}) {
    const { c } = this;
    c.save();
    c.translate(this.x(x), this.y(y));
    c.rotate(-turn);
    c.transform(1, 0, -lean, 1, 0, 0);
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = "middle";
    // Versalien füllen rund 70 % der Schriftgröße.
    textWidthFont(c, text, width * this.s, (height / 0.7) * this.s, weight);
    c.fillText(text, 0, height * 0.06 * this.s);
    c.restore();
  }

  /** Dreiecksmuster oder Punktraster in einem Rechteck. */
  pattern(x: number, y: number, w: number, h: number, step: number, color: string, kind: "dot" | "triangle") {
    for (let row = 0; row * step * 0.87 < h; row++) for (let column = 0; column * step < w; column++) {
      const [px, py] = [x + (column + (row % 2) / 2) * step, y + row * step * 0.87];
      if (kind === "dot") this.circle(px, py, step * 0.22, color);
      else this.fill([[px, py], [px + step * 0.72, py], [px + step * 0.36, py + step * 0.62]], color);
    }
  }

  /** Strichcode, Datenfeld und Kleingedrucktes eines Typenschilds. */
  barcode(x: number, y: number, w: number, h: number, color = "#16191b") {
    const next = random(`${x}${w}`);
    for (let at = 0; at < w;) {
      const bar = 0.18 + next() * 0.4;
      this.rect(x + at, y, Math.min(bar, w - at), h, color);
      at += bar + 0.2 + next() * 0.4;
    }
  }
  code(x: number, y: number, size: number, color = "#16191b") {
    const next = random(`${x}${y}`);
    for (let a = 0; a < 14; a++) for (let b = 0; b < 14; b++) if (a === 0 || b === 0 || next() > 0.5) this.rect(x + (a * size) / 14, y + (b * size) / 14, size / 14, size / 14, color);
  }
  small(x: number, y: number, w: number, lines: number, color: string, step = 1.5) {
    const next = random(`${x}${lines}`);
    this.c.globalAlpha = 0.55;
    for (let line = 0; line < lines; line++) {
      let at = 0;
      const end = w * (0.5 + next() * 0.5);
      while (at < end) {
        const word = Math.min(1 + next() * 4, end - at);
        this.rect(x + at, y - line * step, word, step * 0.36, color);
        at += word + 0.7;
      }
    }
    this.c.globalAlpha = 1;
  }
}

/** Bild von w × h mm. `scale` sind Bildpunkte je Millimeter. */
export const inked = (key: string, w: number, h: number, draw: (ink: Ink) => void, { ox = 0, scale = 8 } = {}) =>
  decal(`ink${key}${w}x${h}`, Math.round(w * scale), Math.round(h * scale), (context) => draw(new Ink(context, scale, h, ox)));
