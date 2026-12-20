/**
 * Druckt eine schlichte Kopie der Seite ohne 3D-Ansicht und Bedienelemente.
 * Beim direkten Druck bereitet Firefox auch die 3D-Ansicht auf und blieb dabei auf einem Testgerät hängen.
 */
export function printPage(title: string) {
  const page = document.documentElement.cloneNode(true) as HTMLElement;
  for (const node of page.querySelectorAll(".no-print, canvas, script, iframe, [role=dialog], [rel=modulepreload], [rel=manifest]")) node.remove();
  page.querySelector("title")!.textContent = title;
  // Ein offener Dialog sperrt die Seite und blendet sie aus, die Kopie erbt das nicht.
  page.querySelector("body")!.removeAttribute("style");
  const frame = document.createElement("iframe");
  frame.title = title;
  frame.tabIndex = -1;
  frame.setAttribute("aria-hidden", "true");
  // Mit display: none druckt Firefox eine leere Seite, darum nur ohne Ausdehnung.
  frame.style.cssText = "position:fixed;width:0;height:0;border:0";
  frame.srcdoc = `<!doctype html>${page.outerHTML}`;
  frame.onload = async () => {
    const view = frame.contentWindow!;
    await view.document.fonts.ready;
    view.addEventListener("afterprint", () => frame.remove());
    view.focus();
    view.print();
  };
  document.body.append(frame);
}
