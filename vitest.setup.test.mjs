import { createServer } from "node:http";
import { describe, expect, it } from "vitest";

const LOOPBACK = "127.0.0.1";
const PHONE_BODY = "answered on loopback";

describe("vitest.setup.mjs", () => {
  it("rejects a request to an address outside loopback", async () => {
    await expect(fetch("https://example.com/")).rejects.toThrow(
      "A unit test may not reach the network: https://example.com/",
    );
  });

  it("lets a request to loopback through", async () => {
    const server = createServer((_request, response) => {
      response.end(PHONE_BODY);
    });
    await new Promise((resolve) => {
      server.listen(0, LOOPBACK, resolve);
    });
    const address = server.address();
    const port = typeof address === "object" && address !== null ? address.port : 0;

    const response = await fetch(`http://${LOOPBACK}:${port}/`);
    await new Promise((resolve) => {
      server.close(resolve);
    });

    expect(await response.text()).toBe(PHONE_BODY);
  });

  it("reads the local time in UTC", () => {
    expect(new Date(0).getHours()).toBe(0);
  });
});
