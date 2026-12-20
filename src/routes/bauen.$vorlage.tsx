import { createFileRoute } from "@tanstack/react-router";

/** Eigene Adresse je Vorlage. Der Konfigurator darüber öffnet sie. */
export const Route = createFileRoute("/bauen/$vorlage")({ component: () => null });
