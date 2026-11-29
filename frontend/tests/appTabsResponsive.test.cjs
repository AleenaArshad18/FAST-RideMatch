const { equal, ok } = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

function loadWebTabs(width) {
  const sourcePath = path.join(
    __dirname,
    '../src/components/app-tabs.web.tsx'
  );
  const source = readFileSync(sourcePath, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const loadedModule = new Module(sourcePath, module);
  const originalRequire = loadedModule.require.bind(loadedModule);
  const mockedModules = {
    'expo-router/ui': {
      Tabs: () => null,
      TabList: () => null,
      TabTrigger: () => null,
      TabSlot: () => null,
    },
    'react-native': {
      Pressable: () => null,
      StyleSheet: { create: (styles) => styles },
      View: () => null,
      useColorScheme: () => 'light',
      useWindowDimensions: () => ({ width }),
    },
    '@/constants/theme': {
      BrandColors: { copper: '#BA3801' },
      Colors: {
        dark: { background: '#fff' },
        light: { background: '#fff' },
      },
      MaxContentWidth: 800,
      Spacing: { one: 4, two: 8, three: 16, five: 32 },
    },
    './themed-text': { ThemedText: () => null },
    './themed-view': { ThemedView: () => null },
  };

  loadedModule.filename = sourcePath;
  loadedModule.paths = Module._nodeModulePaths(path.dirname(sourcePath));
  loadedModule.require = (specifier) =>
    Object.prototype.hasOwnProperty.call(mockedModules, specifier)
      ? mockedModules[specifier]
      : originalRequire(specifier);
  loadedModule._compile(compiled, `${sourcePath}.js`);
  return loadedModule.exports;
}

test('web tabs use compact styles on mobile and retain desktop spacing', () => {
  const compact = loadWebTabs(390);
  const compactList = compact.CustomTabList({ children: 'tabs' });
  const compactButton = compact.TabButton({
    children: 'Explore',
    isFocused: false,
    ref: null,
  });

  ok(
    compactList.props.style.some(
      (style) => style && style.paddingHorizontal === 4
    )
  );
  ok(
    compactList.props.children.props.style.some(
      (style) => style && style.width === '100%' && style.flexShrink === 1
    )
  );
  ok(
    compactButton.props.children.props.style.some(
      (style) => style && style.paddingHorizontal === 4
    )
  );

  const desktop = loadWebTabs(1440);
  const desktopList = desktop.CustomTabList({ children: 'tabs' });
  equal(
    desktopList.props.style.some(
      (style) => style && style.flexShrink === 1
    ),
    false
  );
});
