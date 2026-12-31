import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import hooks from 'eslint-plugin-react-hooks'
import refresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'
import ts from 'typescript-eslint'

const unsafeHtml = '用户输入只能当文字显示，见 docs/05-privacy.md'

export default defineConfig(
  globalIgnores(['dist', 'playwright-report', 'test-results']),
  js.configs.recommended,
  ts.configs.strictTypeChecked,
  hooks.configs.flat.recommended,
  refresh.configs.vite,
  prettier,
  {
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      'no-console': 'error',
      'no-eval': 'error',
      'no-new-func': 'error',
      'no-restricted-syntax': [
        'error',
        { selector: 'JSXAttribute[name.name="dangerouslySetInnerHTML"]', message: unsafeHtml },
        { selector: 'MemberExpression[property.name=/^(inner|outer)HTML$/]', message: unsafeHtml },
        { selector: 'MemberExpression[property.name="insertAdjacentHTML"]', message: unsafeHtml },
      ],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },
  { files: ['*.js'], extends: [ts.configs.disableTypeChecked] },
  {
    files: ['src/pages/**', 'src/themes/**', 'src/records/**', 'src/settings/**', 'src/lib/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [{ name: 'react-aria-components', message: '用 src/components/ 里包好的组件' }],
        },
      ],
    },
  },
  {
    // 数据和计算不依赖界面，才能单独测试
    files: ['src/lib/**', 'src/records/**', 'src/settings/**'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: ['react', 'react-dom', '**/components/**'] }],
    },
  },
)
