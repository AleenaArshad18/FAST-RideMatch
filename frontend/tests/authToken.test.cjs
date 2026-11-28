const { deepEqual, match, rejects } = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const sourcePath = path.join(__dirname, '../src/services/authToken.ts');
const source = readFileSync(sourcePath, 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;
const authTokenModule = new Module(sourcePath, module);
const originalRequire = authTokenModule.require.bind(authTokenModule);
authTokenModule.filename = sourcePath;
authTokenModule.paths = Module._nodeModulePaths(path.dirname(sourcePath));
authTokenModule.require = (specifier) =>
  specifier === '@/features/auth/studentEmail'
    ? {
        isFastIslamabadStudentEmail: (email) =>
          typeof email === 'string' &&
          email.toLowerCase().endsWith('@isb.nu.edu.pk'),
      }
    : originalRequire(specifier);
authTokenModule._compile(compiled, `${sourcePath}.js`);
const { requireVerifiedStudentToken } = authTokenModule.exports;

function createAuth(overrides = {}) {
  return {
    user: {
      uid: 'firebase-user',
      email: 'passenger@isb.nu.edu.pk',
    },
    isLoading: false,
    isConfigured: true,
    isEmailVerified: true,
    getIdToken: async () => 'firebase-id-token',
    ...overrides,
  };
}

test('verified signed-in users provide their Firebase ID token', async () => {
  const token = await requireVerifiedStudentToken(createAuth());
  deepEqual(token, 'firebase-id-token');
});

test('protected requests reject signed-out or unverified users', async () => {
  await rejects(
    requireVerifiedStudentToken(createAuth({ isConfigured: false })),
    /Sign-in is unavailable/
  );
  await rejects(
    requireVerifiedStudentToken(createAuth({ user: null })),
    /Sign in with your student account/
  );
  await rejects(
    requireVerifiedStudentToken(createAuth({ isEmailVerified: false })),
    /Verify your student email/
  );
});

test('protected requests wait for auth state and reject missing tokens', async () => {
  await rejects(
    requireVerifiedStudentToken(createAuth({ isLoading: true })),
    /Checking your sign-in status/
  );
  await rejects(
    requireVerifiedStudentToken(
      createAuth({ getIdToken: async () => null })
    ),
    /secure sign-in session/
  );
});
