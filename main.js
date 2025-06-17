// src/main.js
const { app, Menu, BrowserWindow, session, ipcMain } = require('electron');
const { readFileSync, existsSync, writeFileSync } = require('fs');
const { join, dirname } = require('path');
process.env.API_BASE = process.env.API_BASE ?? 'https://dev.lan/';
process.env.API_TOKEN = process.env.API_TOKEN ?? 'TEST';

let envFile = '.env';
if (process.env.NODE_ENV === 'development') envFile += '.development';

let envPath = join(dirname(process.execPath), envFile);
if (!existsSync(envPath)) envPath = join(__dirname, envFile);
if (!existsSync(envPath)) {
    writeFileSync(envPath, [
        `API_BASE = '${process.env.API_BASE}'`,
        `API_TOKEN = '${process.env.API_TOKEN}'`,
    ].join('\n'), 'utf-8');
}

require("dotenv").config({ path: envPath });


const icon = join(__dirname, 'favicon.ico');
// 禁用默认指纹特征
const webPreferences = {
    preload: join(__dirname, 'js/index.js'),
    nodeIntegration: true,
    contextIsolation: false,
    enableRemoteModule: true,
    allowRunningInsecureContent: true,
    experimentalFeatures: true,
    // nodeIntegration: false,
    // contextIsolation: true,

    sandbox: false,
    webSecurity: true,
    defaultEncoding: 'utf-8',
    // 禁用可识别的浏览器特性
    webgl: false,
    webaudio: false,
    webviewTag: true,
    enableWebSQL: false
}

// 指纹反制脚本示例
const fingerprintMitigations = readFileSync(join(__dirname, 'js', 'fingerprintMitigations.js'), 'utf-8');
const mainInject = [
    '(supported=>{',
    '   if (!supported)return;',
    `   const { ipcRenderer } = require('electron');`,
    `   ipcRenderer.send('setSize',screen.availWidth,screen.availHeight);`,
    `   window.onkeyup = e => {`,
    `       if(e.key === 'F12'){`,
    `           ipcRenderer.send('devtools');`,
    `           e.preventDefault();`,
    `           return false`,
    `       }`,
    `   }`,
    `})(typeof require === 'function');`

].join('\n');



app.on('web-contents-created', (event, contents) => {
    contents.on('did-frame-finish-load', (event, isMainFrame) => {
        contents.executeJavaScript(fingerprintMitigations);
    });
});
process.env.ELECTRON_DISABLE_SECURITY_WARNINGS = "true";
app.whenReady().then(() => {

    createWindow()
    createWindow()

});

function createWindow() {
    const win = new BrowserWindow({
        minWidth: 800,
        minHeight: 600,
        webPreferences,
        autoHideMenuBar: true,
        menuBarVisible: false,
        icon
    });
    const { webContents } = win;
    ipcMain.on('setSize', (event, width, height) => {
        win.setPosition(0, 0);
        win.setSize(width, height)
    });

    ipcMain.on('devtools', () => {
        if (process.env.NODE_ENV !== 'development') return;
        if (webContents.isDevToolsOpened()) webContents.closeDevTools();
        else webContents.openDevTools();
    });
    Menu.setApplicationMenu(null);
    // 注入反制脚本

    webContents.on('did-finish-load', () => {
        webContents.executeJavaScript(mainInject)
    })


    // session.setAllowNTLMCredentialsForInsecureDomains(false);
    // session.setUseNodeEnvironment(false);

    // 清理会暴露指纹的缓存
    session.defaultSession.on('will-download', (event, item) => {
        item.setSavePath(app.getPath('temp')) // 使用临时录
    })
    // win.maximize();
    win.loadFile('./index.html');

} 