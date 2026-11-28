const { equal, rejects } = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const sourcePath = path.join(__dirname, '../src/features/auth/emailLogin.ts');
const source = readFileSync(sourcePath, 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;
const emailLoginModule = new Module(sourcePath, module);
emailLoginModule.filename = sourcePath;
emailLoginModule.paths = Module._nodeModulePaths(path.dirname(sourcePath));
emailLoginModule._compile(compiled, `${sourcePath}.js`);
const { signInWithVerifiedEmail } = emailLoginModule.exports;

test('verified email sign-in returns the credential without signing out', async () => {
  let signedOut = false;
  const credential = { user: { emailVerified: true } };

  const result = await signInWithVerifiedEmail(
    async () => credential,
    async () => {
      signedOut = true;
    }
  );

  equal(result, credential);
  equal(signedOut, false);
});

test('unverified email sign-in signs out and asks the user to verify', async () => {
  let signedOut = false;

  await rejects(
    signInWithVerifiedEmail(
      async () => ({ user: { emailVerified: false } }),
      async () => {
        signedOut = true;
      }
    ),
    /Please verify your email/
  );

  equal(signedOut, true);
});
