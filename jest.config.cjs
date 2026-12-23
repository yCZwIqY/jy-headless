module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  transform: {
    '^.+\\.tsx?$': 'ts-jest',
  },
  // `src/`의 상대 경로 import는 `./TextInput.type.js`처럼 확장자를 달고 있다.
  // 발행되는 `.d.ts`가 그 경로를 그대로 쓰고, node16 ESM 해석에는 확장자가
  // 있어야 하기 때문이다. 디스크에는 `.ts`뿐이라 jest에게는 `.js`를 떼어
  // 넘긴다. 떼고 나면 moduleFileExtensions가 `.ts`와 `.js`를 차례로 찾는다.
  moduleNameMapper: {
    '^(\\.{1,2}/.+)\\.js$': '$1',
  },
  transformIgnorePatterns: ['/node_modules/(?!your-package-to-transform).+\\.js$'],
  extensionsToTreatAsEsm: ['.ts', '.tsx'],
  setupFilesAfterEnv: ['<rootDir>/setupTests.ts'],
};
