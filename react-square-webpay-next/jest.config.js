/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: './tsconfig.test.json' }],
  },
  testMatch: ['**/__tests__/**/*.test.ts'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],
  // Coverage reporters: json-summary is read by istanbul-badges-readme to
  // auto-update README badges in CI; text gives the inline terminal table.
  coverageReporters: ['json-summary', 'text'],
  coveragePathIgnorePatterns: ['/node_modules/', '/.next/'],
};
