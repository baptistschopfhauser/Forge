import { createFileRoute } from "@tanstack/react-router";

/** Eigene Adresse je Teil. Die Seite zeichnet der Katalog darüber, so bleiben Filter und Scrollstand beim Schließen. */
export const Route = createFileRoute("/katalog/$teil")({ component: () => null });
