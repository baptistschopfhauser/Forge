import { Star } from "lucide-react";
import { useForge } from "@/lib/hardware/store";
import type { Part } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";

/** Stern zum Merken. */
export function FavoriteButton({ part, className }: { part: Part; className?: string }) {
  const on = useForge((state) => state.favorites.includes(part.id));
  const toggle = useForge((state) => state.toggleFavorite);
  return (
    <button type="button" aria-pressed={on} aria-label={`${part.name} merken`} title={on ? "Nicht mehr merken" : "Merken"} className={cn("mark", className)} onClick={() => toggle(part.id)}>
      <Star className={cn("size-5", on && "fill-accent text-accent")} />
    </button>
  );
}
