import { defineConfig, globalIgnores } from 'eslint/config';
import convexPlugin from '@convex-dev/eslint-plugin';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...convexPlugin.configs.recommended,
  globalIgnores(['.next/**', 'out/**', 'build/**', 'convex/_generated/**', 'next-env.d.ts']),
]);

export default eslintConfig;
