const { deepEqual, equal, rejects } = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

function loadTypeScriptModule(relativePath, mockedModules = {}) {
  const sourcePath = path.join(__dirname, relativePath);
  const source = readFileSync(sourcePath, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const loadedModule = new Module(sourcePath, module);
  const originalRequire = loadedModule.require.bind(loadedModule);

  loadedModule.filename = sourcePath;
  loadedModule.paths = Module._nodeModulePaths(path.dirname(sourcePath));
  loadedModule.require = (specifier) =>
    Object.prototype.hasOwnProperty.call(mockedModules, specifier)
      ? mockedModules[specifier]
      : originalRequire(specifier);
  loadedModule._compile(compiled, `${sourcePath}.js`);
  return loadedModule.exports;
}

test('passenger ride requests send only the listing ID with required auth', async () => {
  const calls = [];
  const { submitPassengerRideRequest } = loadTypeScriptModule(
    '../src/features/passengerRequests/passengerRequestsApi.ts',
    {
      '@/services/api': {
        apiRequest: (...args) => {
          calls.push(args);
          return Promise.resolve({});
        },
      },
    }
  );

  await submitPassengerRideRequest(42, 'firebase-id-token');

  deepEqual(calls, [
    [
      '/passenger/requests',
      {
        method: 'POST',
        body: { listing_id: 42 },
        authToken: 'firebase-id-token',
        requiresAuth: true,
      },
    ],
  ]);
});

test('protected API requests send a Firebase bearer token', async () => {
  const { apiRequest } = loadTypeScriptModule('../src/services/api.ts', {
    'react-native': { Platform: { OS: 'ios' } },
  });
  const originalFetch = global.fetch;
  let requestInit;

  global.fetch = async (_url, init) => {
    requestInit = init;
    return {
      ok: true,
      json: async () => ({ ok: true }),
    };
  };

  try {
    const result = await apiRequest('/passenger/favorites', {
      authToken: 'firebase-id-token',
      requiresAuth: true,
    });

    equal(requestInit.headers.Authorization, 'Bearer firebase-id-token');
    deepEqual(result, { ok: true });
  } finally {
    global.fetch = originalFetch;
  }
});

test('protected API requests fail before fetch when no token is supplied', async () => {
  const { ApiError, apiRequest } = loadTypeScriptModule(
    '../src/services/api.ts',
    {
      'react-native': { Platform: { OS: 'ios' } },
    }
  );
  const originalFetch = global.fetch;
  let fetchCalled = false;

  global.fetch = async () => {
    fetchCalled = true;
    return {
      ok: true,
      json: async () => ({ ok: true }),
    };
  };

  try {
    await rejects(
      apiRequest('/passenger/favorites', { requiresAuth: true }),
      (error) => error instanceof ApiError && error.status === 401
    );
    equal(fetchCalled, false);
  } finally {
    global.fetch = originalFetch;
  }
});
