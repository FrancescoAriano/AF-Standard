import { revalidateTag } from "next/cache";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/revalidate/route";

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));

const SECRET = "segreto-del-webhook";

function call(body: unknown, authorization: string | null = `Bearer ${SECRET}`): Promise<Response> {
  return POST(
    new Request("http://localhost/api/revalidate", {
      method: "POST",
      headers: { "content-type": "application/json", ...(authorization ? { authorization } : {}) },
      body: JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  vi.stubEnv("AF_CONSOLE_URL", "http://localhost:3001");
  vi.stubEnv("AF_CONSOLE_KEY", "afc_chiave");
  vi.stubEnv("AF_CONSOLE_WEBHOOK_SECRET", SECRET);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.mocked(revalidateTag).mockClear();
});

describe("POST /api/revalidate", () => {
  it("risponde 401 senza il segreto giusto", async () => {
    expect((await call({ tags: ["posts"] }, null)).status).toBe(401);
    expect((await call({ tags: ["posts"] }, "Bearer sbagliato")).status).toBe(401);
    expect((await call({ tags: ["posts"] }, `Bearer ${SECRET}x`)).status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("risponde 400 senza tag conosciuti", async () => {
    expect((await call({ tags: ["altro"] })).status).toBe(400);
    expect((await call({ tags: "posts" })).status).toBe(400);
    expect((await call(null)).status).toBe(400);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("scade subito i tag conosciuti, e ignora gli altri", async () => {
    const response = await call({ tags: ["posts", "altro", "media"] });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ revalidated: ["posts", "media"] });
    expect(vi.mocked(revalidateTag).mock.calls).toEqual([
      ["posts", { expire: 0 }],
      ["media", { expire: 0 }],
    ]);
  });

  it("risponde 404 senza CMS", async () => {
    vi.stubEnv("AF_CONSOLE_URL", "");
    expect((await call({ tags: ["posts"] })).status).toBe(404);
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});
