import test from 'node:test';
import assert from 'node:assert/strict';
import { SlidingWindowRateLimiter } from './rateLimiter';

test('SlidingWindowRateLimiter allows up to maxRequests then blocks with retryAfterSeconds', () => {
  const limiter = new SlidingWindowRateLimiter(3, 60_000);
  assert.equal(limiter.check('ip-1', 1000).allowed, true);
  assert.equal(limiter.check('ip-1', 2000).allowed, true);
  assert.equal(limiter.check('ip-1', 3000).allowed, true);

  const blocked = limiter.check('ip-1', 4000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSeconds > 0);

  // Separate IP stays independent
  assert.equal(limiter.check('ip-2', 4000).allowed, true);

  // Once window expires, requests are allowed again
  const recovered = limiter.check('ip-1', 62_000);
  assert.equal(recovered.allowed, true);
});
