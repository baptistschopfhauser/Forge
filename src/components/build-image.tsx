/** Bild einer Vorlage, vorab gerendert mit scripts/render-builds.mjs. */
export function BuildImage({ id }: { id: string }) {
  return (
    <span className="stage block overflow-hidden">
      <img src={`${import.meta.env.BASE_URL}hardware/builds/${id}.webp`} alt="" width={640} height={400} loading="lazy" className="aspect-[8/5] w-full object-contain transition-transform duration-200 group-hover:scale-[1.03]" />
    </span>
  );
}
