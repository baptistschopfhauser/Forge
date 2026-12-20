import type { Build } from "@/lib/hardware/types";
import { renderBuild } from "./thumbnail";

export type Card = { title: string; rows: { label: string; name: string; price: string }[]; verdict: { text: string; tone: "ok" | "warn" | "bad" | "open" }; total: string; note: string };

const W = 1080;
const PICTURE = 660;
const ROW = 58;
const PAD = 56;

/** Bild zum Verschicken: der Rechner in 3D, darunter Teile, Prüfung und Summe. Hochkant, weil es meist auf dem Handy ankommt. */
export async function drawCard(build: Build, { title, rows, verdict, total, note }: Card): Promise<Blob> {
  const theme = getComputedStyle(document.documentElement);
  const tone = (name: string) => theme.getPropertyValue(`--color-${name}`).trim();
  const [sans, mono] = ["Outfit", "IBM Plex Mono"];
  // Ohne das malt das erste Bild mit der Ersatzschrift.
  await Promise.all([`600 52px ${sans}`, `400 30px ${sans}`, `500 30px "${mono}"`].map((font) => document.fonts.load(font)));
  const list = PICTURE + 190;
  const height = list + rows.length * ROW + 190;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = height;
  const pen = canvas.getContext("2d")!;
  const write = (text: string, x: number, y: number, font: string, color: string, width = W, align: CanvasTextAlign = "left") => {
    pen.font = font;
    pen.fillStyle = tone(color);
    pen.textAlign = align;
    let shown = text;
    while (shown.length > 1 && pen.measureText(shown).width > width) shown = `${shown.replace(/…$/, "").slice(0, -1).trimEnd()}…`;
    pen.fillText(shown, x, y);
    return pen.measureText(shown).width;
  };

  pen.fillStyle = tone("canvas");
  pen.fillRect(0, 0, W, height);
  const glow = pen.createRadialGradient(W / 2, PICTURE * 0.45, 40, W / 2, PICTURE * 0.45, W * 0.62);
  glow.addColorStop(0, "#46535c");
  glow.addColorStop(1, tone("surface"));
  pen.fillStyle = glow;
  pen.fillRect(0, 0, W, PICTURE);
  const picture = renderBuild(build, W, PICTURE - 40);
  if (picture) pen.drawImage(picture, 0, 20);

  const price = write(total, W - PAD, PICTURE + 84, `500 52px "${mono}"`, "fg", W, "right");
  write(title, PAD, PICTURE + 84, `600 52px ${sans}`, "fg", W - PAD * 2 - price - 32);
  write(verdict.text, PAD, PICTURE + 134, `400 32px ${sans}`, verdict.tone, W - PAD * 2);
  pen.font = `400 26px ${sans}`;
  const names = PAD + 28 + Math.max(...rows.map(({ label }) => pen.measureText(label).width));
  rows.forEach((row, index) => {
    const y = list + index * ROW;
    pen.fillStyle = tone("line");
    pen.fillRect(PAD, y, W - PAD * 2, 1);
    const right = write(row.price, W - PAD, y + 39, `400 26px "${mono}"`, "muted", 260, "right");
    if (row.label !== rows[index - 1]?.label) write(row.label, PAD, y + 39, `400 26px ${sans}`, "muted");
    write(row.name, names, y + 39, `400 30px ${sans}`, "fg", W - PAD - names - right - 24);
  });
  const end = list + rows.length * ROW;
  pen.fillStyle = tone("line");
  pen.fillRect(PAD, end, W - PAD * 2, 1);
  pen.fillStyle = tone("accent");
  pen.fillRect(PAD, end + 62, 12, 56);
  write("Forge", PAD + 30, end + 104, `600 40px ${sans}`, "fg");
  write(note, W - PAD, end + 102, `400 26px ${sans}`, "muted", W - PAD * 2 - 200, "right");
  return new Promise((resolve, reject) => { canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("toBlob"))), "image/png"); });
}
