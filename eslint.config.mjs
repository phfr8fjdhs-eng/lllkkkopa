// Static check of src/ (`npm run lint`, also part of `node test/schnell.js`): only rules that find
// real mistakes, no style. Every src file is a function of its own around G, so a name that is
// not declared in it is a mistake (as `mag0` in thrustEstimate, 29.11. to 01.12.2026).
import globals from 'globals';
export default [{
  files: ['src/**/*.js'],
  languageOptions: {
    ecmaVersion: 2023,
    sourceType: 'script',
    globals: { ...globals.browser, ...globals.worker, ...globals.node, G: 'writable' }
  },
  rules: {
    'no-undef': 'error', 'no-redeclare': 'error', 'no-const-assign': 'error', 'no-func-assign': 'error',
    'no-dupe-keys': 'error', 'no-dupe-args': 'error', 'no-dupe-else-if': 'error', 'no-duplicate-case': 'error', 'no-dupe-class-members': 'error',
    'no-unreachable': 'error', 'no-unsafe-finally': 'error', 'no-self-assign': 'error', 'no-compare-neg-zero': 'error',
    'use-isnan': 'error', 'valid-typeof': 'error', 'no-unsafe-negation': 'error', 'no-loss-of-precision': 'error',
    'no-constant-binary-expression': 'error', 'no-sparse-arrays': 'error', 'no-empty-pattern': 'error',
    'no-use-before-define': ['error', { functions: false, classes: true, variables: false }],
    'getter-return': 'error', 'no-setter-return': 'error', 'no-import-assign': 'error'
  }
}];
