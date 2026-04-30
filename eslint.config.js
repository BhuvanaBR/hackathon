import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';
import tseslint from 'typescript-eslint';

export default [
  {
    ignores: ['dist/**/*']
  },
  ...tseslint.config(
    {
      files: ['**/*.rules'],
      plugins: {
        '@firebase/security-rules': firebaseRulesPlugin
      },
      languageOptions: {
        parser: firebaseRulesPlugin.parser,
      },
      rules: {
        ...firebaseRulesPlugin.configs['flat/recommended'].rules
      }
    }
  )
];
