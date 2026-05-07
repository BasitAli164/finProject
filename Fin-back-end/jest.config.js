module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  verbose: true,
  globalSetup: './tests/test-setup.js',
  globalTeardown: './tests/test-teardown.js',
}; 