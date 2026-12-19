import { createServerFn } from "@tanstack/react-start";

export const searchHardware = createServerFn({ method: "POST" })
  .inputValidator((data: { q: string }) => ({ q: typeof data?.q === "string" ? data.q.slice(0, 80) : "" }))
  .handler(async ({ data }) => {
    const { rustSearch } = await import("./forge-query.server");
    return rustSearch(data.q);
  });
