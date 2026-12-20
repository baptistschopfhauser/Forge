import { useEffect, useState } from "react";
import { Copy, Download, Link2, Share2 } from "lucide-react";
import type { Verdict } from "@/lib/hardware/compatibility";
import { totalPrice } from "@/lib/hardware/estimate";
import { PRICE_DATE } from "@/lib/hardware/market";
import { SLOT_LABEL } from "@/lib/hardware/profiles";
import { copyLink, encodeBuild, linkTo } from "@/lib/hardware/share";
import { eur } from "@/lib/hardware/specs";
import type { Build } from "@/lib/hardware/types";
import { CATEGORY_SLOT, shoppingList } from "./shopping-panel";
import { Sheet, useCopy } from "./ui";

const TONE = { ok: "ok", info: "ok", warn: "warn", block: "bad", open: "open" } as const;
const FILE = "forge.png";

/** Build verschicken: als Bild mit Teileliste oder als Link, den der andere weiterbearbeiten kann. */
export function ShareSheet({ build, result, open, onClose }: { build: Build; result: Verdict; open: boolean; onClose: () => void }) {
  return <Sheet open={open} onClose={onClose} title="Teilen" kicker={build.name}>{open && <Share build={build} result={result} />}</Sheet>;
}

function Share({ build, result }: { build: Build; result: Verdict }) {
  const [card, setCard] = useState<{ file: File; url: string }>();
  const [failed, setFailed] = useState(false);
  const [message, copy] = useCopy();
  const query = `?b=${encodeBuild(build)}`;

  useEffect(() => {
    let off = false;
    let url = "";
    void import("@/lib/models/share-card").then(({ drawCard }) => drawCard(build, {
      title: build.name || "Forge",
      rows: shoppingList(build).map(({ part, count, owned }) => ({ label: SLOT_LABEL[CATEGORY_SLOT[part.category]], name: `${count > 1 ? `${count}× ` : ""}${part.brand} ${part.name}`, price: owned ? "vorhanden" : eur(part.price * count) })),
      verdict: { text: result.title, tone: TONE[result.severity] },
      total: eur(totalPrice(build)),
      note: `Richtpreise, Stand ${PRICE_DATE}`,
    })).then((blob) => {
      if (off) return;
      url = URL.createObjectURL(blob);
      setCard({ file: new File([blob], FILE, { type: "image/png" }), url });
    }).catch(() => { if (!off) setFailed(true); });
    return () => { off = true; if (url) URL.revokeObjectURL(url); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- der Dialog liegt über dem Build, er ändert sich solange nicht.
  }, []);

  const sendable = !!card && !!navigator.canShare?.({ files: [card.file] });
  return (
    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
      <div className="flex flex-wrap gap-2">
        {/* Bricht jemand das Teilen ab, ist das kein Fehler. */}
        {sendable && <button type="button" className="btn btn-primary flex-1" onClick={() => { navigator.share({ files: [card.file], title: build.name, text: linkTo("/bauen", query) }).catch(() => {}); }}><Share2 className="size-4" />Bild teilen</button>}
        {card && typeof ClipboardItem !== "undefined" && <button type="button" className="btn flex-1" onClick={() => void copy(() => navigator.clipboard.write([new ClipboardItem({ "image/png": card.file })]), "Bild kopiert. Mit Einfügen landet es im Chat.")}><Copy className="size-4" />Bild kopieren</button>}
        {card && <a href={card.url} download={FILE} className="btn flex-1"><Download className="size-4" />Bild speichern</a>}
        <button type="button" className="btn flex-1" onClick={() => void copy(() => copyLink("/bauen", query), "Link kopiert. Er enthält Teile, Budget und Einbauort.")}><Link2 className="size-4" />Link kopieren</button>
      </div>
      {message}
      {card
        ? <img src={card.url} alt={`${build.name}: 3D-Bild mit Teileliste und Summe`} className="mx-auto w-full max-w-md rounded-lg border border-line" />
        : <p role="status" className="stage grid aspect-[4/5] place-items-center rounded-lg text-sm text-muted">{failed ? "Dein Browser kann das Bild nicht erzeugen. Der Link funktioniert trotzdem." : "Bild entsteht"}</p>}
    </div>
  );
}
