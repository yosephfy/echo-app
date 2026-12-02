process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret';
process.env.JWT_EXPIRES_IN = '1h';
process.env.STORAGE_DRIVER = 'memory';
delete process.env.RESEND_API_KEY;
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL || 'postgresql://echo@127.0.0.1:5433/echo_test';
