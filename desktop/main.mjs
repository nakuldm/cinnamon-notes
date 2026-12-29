import { app, BrowserWindow, Menu, shell, dialog } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(__dirname, '..');

let mainWindow = null;
let serverHandle = null;

// Single-instance lock so relaunching focuses the existing desktop window
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

function getWindowIconPath() {
  const candidates = [
    path.join(appRoot, 'build', 'icon.ico'),
    path.join(appRoot, 'build', 'icon.png'),
    path.join(process.resourcesPath ?? appRoot, 'icon.ico'),
  ];
  return candidates.find((p) => fs.existsSync(p));
}

async function bootEmbeddedServer() {
  const userDataDir = app.getPath('userData');
  const databasePath = path.join(userDataDir, 'data', 'cinnamon-notes.db');
  const aiConfigPath = path.join(userDataDir, 'ai-config.json');
  const staticClientDir = path.join(appRoot, 'client', 'dist');

  const embeddedModulePath = path.join(
    appRoot,
    'server',
    'dist',
    'server',
    'src',
    'embedded.js'
  );

  const { startEmbeddedServer } = await import(
    pathToFileURL(embeddedModulePath).href
  );

  return startEmbeddedServer({
    databasePath,
    aiConfigPath,
    staticClientDir,
    port: 0,
  });
}

async function createMainWindow(url) {
  mainWindow = new BrowserWindow({
    title: 'Cinnamon Notes',
    width: 1280,
    height: 840,
    minWidth: 920,
    minHeight: 620,
    backgroundColor: '#FAF7F2',
    show: false,
    autoHideMenuBar: true,
    icon: getWindowIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Hide default menu bar cleanly on Windows/Linux
  Menu.setApplicationMenu(null);

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // Open external links in the user's default browser
  mainWindow.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    if (/^https?:\/\//i.test(targetUrl) && !targetUrl.startsWith(url)) {
      void shell.openExternal(targetUrl);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  await mainWindow.loadURL(url);
}

app.whenReady().then(async () => {
  try {
    serverHandle = await bootEmbeddedServer();
    await createMainWindow(serverHandle.url);
  } catch (err) {
    const message = err instanceof Error ? err.stack || err.message : String(err);
    dialog.showErrorBox(
      'Cinnamon Notes — Startup Error',
      `Could not start Cinnamon Notes:\n\n${message}`
    );
    app.quit();
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0 && serverHandle) {
      void createMainWindow(serverHandle.url);
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

let isQuitting = false;
app.on('before-quit', (event) => {
  if (serverHandle && !isQuitting) {
    isQuitting = true;
    event.preventDefault();
    const handle = serverHandle;
    serverHandle = null;
    handle.close().finally(() => {
      app.quit();
    });
  }
});
