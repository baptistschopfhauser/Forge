// Entry for the live page (scripts/build-preview.mjs): the same pages as the app, without a server behind them.
import { createRoot } from "react-dom/client";
import { createRootRoute, createRouter, Outlet, RouterProvider } from "@tanstack/react-router";
import { Route as Home } from "@/routes/index";
import { Route as Catalog } from "@/routes/katalog";
import { Route as Part } from "@/routes/katalog.$teil";
import { Route as Builder } from "@/routes/bauen";
import { Route as Template } from "@/routes/bauen.$vorlage";
import { Route as MyPc } from "@/routes/mein-pc";
import { Route as Rack } from "@/routes/rack";
import { Route as Assembly } from "@/routes/aufbau";
import { Route as Guide } from "@/routes/schritte";
import { AppErrorComponent, NotFound } from "@/lib/error-component";
import "@/styles.css";

const HOME = import.meta.env.VITE_HOME;
// Shared builds and links from before version 1.10 look like /Forge/#/bauen?b=…
const unhash = () => (location.hash.startsWith("#/") ? HOME + location.hash.slice(2) : undefined);
const old = unhash();
if (old) history.replaceState(null, "", old);

const root = createRootRoute({ component: Outlet });
const under = (parent, path, route) => route.update({ id: path, path, getParentRoute: () => parent });
const routeTree = root.addChildren([
  under(root, "/", Home),
  under(root, "/katalog", Catalog).addChildren([under(Catalog, "/$teil", Part)]),
  under(root, "/bauen", Builder).addChildren([under(Builder, "/$vorlage", Template)]),
  under(root, "/mein-pc", MyPc),
  under(root, "/rack", Rack),
  under(root, "/schritte", Guide),
  under(root, "/aufbau", Assembly),
]);
const router = createRouter({ routeTree, basepath: HOME, defaultErrorComponent: AppErrorComponent, defaultNotFoundComponent: NotFound });
addEventListener("hashchange", () => { const path = unhash(); if (path) router.history.replace(path); });

createRoot(document.getElementById("forge")).render(<RouterProvider router={router} />);
