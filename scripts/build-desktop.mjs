import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const cacheDir = path.join(root, '.desktop-cache');
const distDir = path.join(root, 'desktop', 'dist');
const unpackedDir = path.join(distDir, 'win-unpacked');
const appDir = path.join(unpackedDir, 'resources', 'app');

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(unpackedDir, { recursive: true });

// 1. Extract official Electron 33.4.11 Windows x64 runtime
execFileSync(
  'unzip',
  ['-q', path.join(cacheDir, 'electron-v33.4.11-win32-x64.zip'), '-d', unpackedDir],
  { stdio: 'inherit' }
);
const defaultAsar = path.join(unpackedDir, 'resources', 'default_app.asar');
if (fs.existsSync(defaultAsar)) fs.unlinkSync(defaultAsar);

// 2. Rename and patch Cinnamon Notes.exe with Cinnamon icon and PE metadata
const origExe = path.join(unpackedDir, 'electron.exe');
const targetExe = path.join(unpackedDir, 'Cinnamon Notes.exe');
fs.renameSync(origExe, targetExe);
execFileSync(
  'node',
  [path.join(root, 'scripts', 'patch-win-exe.mjs'), targetExe, path.join(root, 'build', 'icon.ico')],
  { stdio: 'inherit' }
);
fs.copyFileSync(
  path.join(root, 'build', 'icon.ico'),
  path.join(unpackedDir, 'resources', 'icon.ico')
);

// 3. Assemble resources/app
for (const sub of ['desktop', 'build', 'client', 'server']) {
  fs.mkdirSync(path.join(appDir, sub), { recursive: true });
}

fs.writeFileSync(
  path.join(appDir, 'package.json'),
  JSON.stringify(
    {
      name: 'cinnamon-notes',
      productName: 'Cinnamon Notes',
      version: '1.1.0',
      private: true,
      type: 'module',
      main: 'desktop/main.mjs',
    },
    null,
    2
  ) + '\n',
  'utf8'
);

fs.copyFileSync(
  path.join(root, 'desktop', 'main.mjs'),
  path.join(appDir, 'desktop', 'main.mjs')
);
fs.copyFileSync(
  path.join(root, 'desktop', 'preload.cjs'),
  path.join(appDir, 'desktop', 'preload.cjs')
);
fs.copyFileSync(
  path.join(root, 'build', 'icon.ico'),
  path.join(appDir, 'build', 'icon.ico')
);
fs.copyFileSync(
  path.join(root, 'build', 'icon.png'),
  path.join(appDir, 'build', 'icon.png')
);
fs.cpSync(path.join(root, 'client', 'dist'), path.join(appDir, 'client', 'dist'), {
  recursive: true,
});
fs.cpSync(path.join(root, 'server', 'dist'), path.join(appDir, 'server', 'dist'), {
  recursive: true,
});
const serverPkg = JSON.parse(
  fs.readFileSync(path.join(root, 'server', 'package.json'), 'utf8')
);
fs.writeFileSync(
  path.join(appDir, 'server', 'package.json'),
  JSON.stringify(
    {
      name: serverPkg.name,
      version: serverPkg.version,
      private: true,
      type: 'module',
      dependencies: serverPkg.dependencies,
    },
    null,
    2
  ) + '\n',
  'utf8'
);

// 4. Install lean production-only server dependencies
execSync('npm install --ignore-scripts --no-audit --no-fund', {
  cwd: path.join(appDir, 'server'),
  stdio: 'inherit',
});

// 5. Extract official Windows x64 Electron ABI 130 better_sqlite3.node binary
execFileSync(
  'tar',
  [
    '-xzf',
    path.join(cacheDir, 'better-sqlite3-win32-x64.tar.gz'),
    '-C',
    path.join(appDir, 'server', 'node_modules', 'better-sqlite3'),
  ],
  { stdio: 'inherit' }
);

console.log('Assembled desktop/dist/win-unpacked successfully.');
