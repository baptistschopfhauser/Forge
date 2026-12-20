// Entry for the standalone preview (scripts/build-preview.mjs): the real pages behind a hash router,
// so they work on a host that only serves files.
import { createRoot } from "react-dom/client";
import { createHashHistory, createRootRoute, createRouter, Outlet, RouterProvider } from "@tanstack/react-router";
import { Route as Home } from "@/routes/index";
import { Route as Catalog } from "@/routes/katalog";
import { Route as Builder } from "@/routes/bauen";
import { Route as Rack } from "@/routes/rack";
import { Route as Assembly } from "@/routes/aufbau";
import { Route as Guide } from "@/routes/schritte";
import "@/styles.css";

const root = createRootRoute({ component: Outlet });
const pages = Object.entries({ "/": Home, "/katalog": Catalog, "/bauen": Builder, "/rack": Rack, "/schritte": Guide, "/aufbau": Assembly }).map(([path, route]) =>
  route.update({ id: path, path, getParentRoute: () => root }),
);
const router = createRouter({ routeTree: root.addChildren(pages), history: createHashHistory() });

createRoot(document.getElementById("forge")).render(<RouterProvider router={router} />);
