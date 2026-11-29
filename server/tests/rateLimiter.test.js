const { checkRate, resetRateLimiter } = require('../src/middleware/rateLimiter');

// Override config to small values for testing
jest.mock('../src/config', () => ({
  port: 5000,
  jwtSecret: 'test-secret',
  corsOrigin: '*',
  rateLimit: {
    max: 5,
    windowMs: 1000, // 1 second for fast tests
  },
}));

beforeEach(() => {
  resetRateLimiter();
});

describe('checkRate (sliding window)', () => {
  it('allows requests within the limit', () => {
    for (let i = 0; i < 5; i++) {
      const result = checkRate('user-1');
      expect(result.allowed).toBe(true);
    }
  });

  it('blocks after exceeding the limit', () => {
    for (let i = 0; i < 5; i++) {
      checkRate('user-1');
    }

    const result = checkRate('user-1');
    expect(result.allowed).toBe(false);
    expect(result.retryAfterMs).toBeGreaterThan(0);
  });

  it('tracks users independently', () => {
    for (let i = 0; i < 5; i++) {
      checkRate('user-1');
    }

    // user-2 should still be allowed
    const result = checkRate('user-2');
    expect(result.allowed).toBe(true);
  });

  it('resets after the window expires', async () => {
    for (let i = 0; i < 5; i++) {
      checkRate('user-1');
    }

    // Wait for the 1-second window to expire
    await new Promise((resolve) => setTimeout(resolve, 1100));

    const result = checkRate('user-1');
    expect(result.allowed).toBe(true);
  });

  it('reports remaining count correctly', () => {
    const r1 = checkRate('user-1');
    expect(r1.remaining).toBe(4); // 5 max - 1 used

    const r2 = checkRate('user-1');
    expect(r2.remaining).toBe(3);
  });
});
