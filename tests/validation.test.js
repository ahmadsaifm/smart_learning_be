const test = require("node:test");
const assert = require("node:assert/strict");
const {
  isValidEmail,
  isStrongPassword,
  validateEmail,
  validatePassword,
} = require("../src/utils/validation");
const { createRateLimiter } = require("../src/middlewares/rateLimit.middleware");

test("validasi email", () => {
  assert.equal(isValidEmail("guru@smartschool.local"), true);
  assert.equal(isValidEmail("bukan-email"), false);
  assert.equal(isValidEmail("a@b"), false);
  assert.equal(isValidEmail(""), false);
  assert.throws(() => validateEmail("salah"), /Format email tidak valid/);
  assert.doesNotThrow(() => validateEmail("ok@example.com"));
});

test("validasi kekuatan password", () => {
  assert.equal(isStrongPassword("Demo123!"), true);
  assert.equal(isStrongPassword("12345678"), false);
  assert.equal(isStrongPassword("abcdefgh"), false);
  assert.equal(isStrongPassword("abc12"), false);
  assert.throws(() => validatePassword("abc"), /minimal 8 karakter/);
  assert.doesNotThrow(() => validatePassword("Password1"));
});

test("rate limiter mengembalikan 429 setelah batas", () => {
  const limiter = createRateLimiter({ windowMs: 60000, max: 2 });
  let nextCalls = 0;

  function call() {
    let statusCode = 200;
    let payload = null;
    const headers = {};
    const req = { ip: "10.0.0.1" };
    const res = {
      setHeader(key, value) {
        headers[key] = value;
      },
      status(code) {
        statusCode = code;
        return this;
      },
      json(body) {
        payload = body;
        return this;
      },
    };

    limiter(req, res, () => {
      nextCalls += 1;
    });

    return { statusCode, payload, headers };
  }

  assert.equal(call().statusCode, 200);
  assert.equal(call().statusCode, 200);
  const blocked = call();
  assert.equal(blocked.statusCode, 429);
  assert.equal(nextCalls, 2);
  assert.match(blocked.headers["Retry-After"], /^\d+$/);
});
