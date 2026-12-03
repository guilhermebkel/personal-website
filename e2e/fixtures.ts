import { expect, test as base } from "@playwright/test";

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
const WEB_PROTOCOLS = new Set(["http:", "https:"]);
// Why: the site loads the owner's tag manager loader before the page is interactive; the test answers it with an empty script, so the page runs the same with or without the network.
const TAG_MANAGER_LOADER = "https://static.guilherr.me/js/gbkel.js";
const EMPTY_SCRIPT_BODY = "";

export const test = base.extend<{ blockOutsideLoopback: undefined }>({
  // Why: the route is on the context, not the page, so popups and workers of the page are blocked too; any other address is aborted, so a request the site makes to a third party shows up as a failed request.
  blockOutsideLoopback: [
    async ({ context }, use) => {
      await context.route("**/*", (route) => {
        const url = new URL(route.request().url());
        if (!WEB_PROTOCOLS.has(url.protocol)) {
          return route.continue();
        }
        if (LOOPBACK_HOSTS.has(url.hostname)) {
          return route.continue();
        }
        if (url.href === TAG_MANAGER_LOADER) {
          return route.fulfill({ status: 200, contentType: "application/javascript", body: EMPTY_SCRIPT_BODY });
        }
        return route.abort();
      });
      await use(undefined);
    },
    { auto: true },
  ],
});

export { expect };
