/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  // @noble/* 는 ESM-only 패키지이므로 ts-jest로 변환 (transpile-only)
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', { tsconfig: { allowJs: true } }],
  },
  transformIgnorePatterns: [
    '/node_modules/\\.pnpm/(?!@noble\\+)',
    '/node_modules/(?!@noble/|\\.pnpm/)',
  ],
};
