// Exports the 5 mood faces of مخيّخ for the home-screen widgets (brain widget, D-059).
// The art is rendered from the app's own mascot component (src/ui/mascot/Mascot.tsx), never redrawn
// (D-027): the component is transpiled with TypeScript, react-native-svg is swapped for plain SVG
// tags, the markup is rendered with react-dom/server and rasterised with resvg (same as icons:shield).
// Run: npm run widget:art
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import Module, { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(join(root, 'package.json'));
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const moods = ['happy', 'ok', 'tired', 'rotting', 'yogurt'];
const iosPoints = 72; // image size in the systemSmall widget
const islandPoints = 32; // Live Activity face (D-064): never larger than the Dynamic Island presentation
const androidPx = 288; // drawable-nodpi, enough for a 2×2 cell on xxxhdpi
const iosAssets = join(root, 'targets/BrainWidget/Assets.xcassets');
const androidRes = join(root, 'modules/usage-android/android/src/main/res/drawable-nodpi');

// 1. Transpile the mascot and the theme it reads into node_modules/.cache (so `react` resolves).
const build = join(root, 'node_modules/.cache/widget-art');
rmSync(build, { recursive: true, force: true });
for (const file of ['src/ui/mascot/Mascot.tsx', 'src/ui/theme/index.ts']) {
  const out = ts.transpileModule(readFileSync(join(root, file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const dest = join(build, file.replace(/\.tsx?$/, '.js'));
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, out);
}

// 2. Stand-ins for the native modules: SVG components become SVG tags, views just pass children.
const tag = (name, extra = {}) => {
  const Tag = ({ children, ...props }) => React.createElement(name, { ...extra, ...props }, children);
  Tag.displayName = name;
  return Tag;
};
const passThrough = ({ children }) => React.createElement(React.Fragment, null, children);
const stubs = {
  'react-native-svg': {
    __esModule: true,
    default: tag('svg', { xmlns: 'http://www.w3.org/2000/svg' }),
    G: tag('g'), Circle: tag('circle'), Ellipse: tag('ellipse'), Path: tag('path'),
  },
  'react-native': { View: passThrough, Pressable: passThrough },
  'react-native-reanimated': {
    __esModule: true,
    default: { View: passThrough },
    Easing: { inOut: () => undefined, quad: undefined },
    useAnimatedStyle: () => ({}), useReducedMotion: () => true, useSharedValue: (value) => ({ value }),
    withRepeat: () => 0, withSequence: () => 0, withSpring: () => 0, withTiming: () => 0,
  },
};
const load = Module._load;
Module._load = function (request, parent, isMain) {
  if (stubs[request]) return stubs[request];
  if (request.endsWith('/core/copy')) return { getLanguage: () => 'ar', isRtl: () => true };
  return load.call(this, request, parent, isMain);
};
const { Mascot } = require(join(build, 'src/ui/mascot/Mascot.js'));
Module._load = load;

// 3. Render each mood and write the iOS asset catalog and the Android drawables.
const png = (svg, width) => new Resvg(svg, { fitTo: { mode: 'width', value: width }, background: 'rgba(0,0,0,0)' }).render().asPng();
mkdirSync(androidRes, { recursive: true });
writeFileSync(join(iosAssets, 'Contents.json'), `${JSON.stringify({ info: { author: 'xcode', version: 1 } }, null, 2)}\n`);
for (const mood of moods) {
  const markup = renderToStaticMarkup(React.createElement(Mascot, { mood, size: 128, accessibilityLabel: mood }));
  const svg = markup.match(/<svg[\s\S]*<\/svg>/)?.[0];
  if (!svg) throw new Error(`no <svg> for ${mood}`);
  const imageSet = (name, points) => {
    const set = join(iosAssets, `${name}.imageset`);
    mkdirSync(set, { recursive: true });
    const images = [];
    for (const scale of [1, 2, 3]) {
      const filename = `${name}@${scale}x.png`;
      writeFileSync(join(set, filename), png(svg, points * scale));
      images.push({ filename, idiom: 'universal', scale: `${scale}x` });
    }
    writeFileSync(join(set, 'Contents.json'), `${JSON.stringify({ images, info: { author: 'xcode', version: 1 } }, null, 2)}\n`);
    return set;
  };
  const set = imageSet(`mood-${mood}`, iosPoints);
  imageSet(`island-${mood}`, islandPoints);
  const drawable = join(androidRes, `mk_widget_${mood}.png`);
  writeFileSync(drawable, png(svg, androidPx));
  console.log(`${mood}: ${set.replace(root, '')} + ${drawable.replace(root, '')}`);
}
rmSync(build, { recursive: true, force: true });
