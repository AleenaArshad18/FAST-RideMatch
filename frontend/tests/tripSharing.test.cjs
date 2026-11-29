const {
  deepEqual,
  doesNotMatch,
  equal,
  match,
} = require('node:assert/strict');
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

const tripDetails = {
  listing_id: 42,
  start_area: 'FAST Islamabad',
  destination_area: 'F-10',
  departure_time: '2026-12-01T10:30:00+00:00',
  ride_status: 'active',
  booking_status: 'accepted',
};

test('trip sharing API requires authentication and uses the selected listing ID', async () => {
  const calls = [];
  const { getTripSharingDetails } = loadTypeScriptModule(
    '../src/features/tripSharing/tripSharingApi.ts',
    {
      '@/services/api': {
        apiRequest: (...args) => {
          calls.push(args);
          return Promise.resolve(tripDetails);
        },
      },
    }
  );

  await getTripSharingDetails(42, 'firebase-id-token');

  deepEqual(calls, [
    [
      '/passenger/trips/42/share',
      {
        authToken: 'firebase-id-token',
        requiresAuth: true,
      },
    ],
  ]);
});

test('share message contains trip details but omits IDs and booking identity', () => {
  const { formatTripShareMessage } = loadTypeScriptModule(
    '../src/features/tripSharing/tripSharing.ts',
    {
      'react-native': {
        Share: {
          share: async () => ({ action: 'sharedAction' }),
        },
      },
    }
  );
  const message = formatTripShareMessage(tripDetails);

  match(message, /From: FAST Islamabad/);
  match(message, /To: F-10/);
  match(message, /Ride status: active/);
  doesNotMatch(message, /listing_id|driver|passenger|accepted/);
});

test('trip sharing uses the platform share sheet with the generated message', async () => {
  const calls = [];
  const { shareTripDetails } = loadTypeScriptModule(
    '../src/features/tripSharing/tripSharing.ts',
    {
      'react-native': {
        Share: {
          share: async (content) => {
            calls.push(content);
            return { action: 'sharedAction' };
          },
        },
      },
    }
  );

  await shareTripDetails(tripDetails);

  equal(calls.length, 1);
  equal(calls[0].title, 'FAST RideMatch trip details');
  match(calls[0].message, /To: F-10/);
  match(calls[0].message, /Ride status: active/);
});
