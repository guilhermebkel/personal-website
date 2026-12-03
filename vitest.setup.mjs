process.env.TZ = "UTC";

const LOOPBACK_PATTERN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/u;

const realFetch = globalThis.fetch;

// Why: a plain assignment, not vi.stubGlobal, because unstubGlobals in vitest.config.mjs would restore the real fetch after each test.
globalThis.fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (!LOOPBACK_PATTERN.test(url)) {
    throw new Error(`A unit test may not reach the network: ${url}`);
  }
  return realFetch(input, init);
};
