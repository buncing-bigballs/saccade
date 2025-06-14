const path = require('path');
const { app, Menu, BrowserWindow, session } = require('electron');
const webPreferences = {
    nodeIntegration: true,
    contextIsolation: false,
    enableRemoteModule: true,
    allowRunningInsecureContent: false,
    experimentalFeatures: true,
    sandbox: true
};

// const taskUrl = 'https://ua.demon-666.com/';
const taskUrl = 'https://test.lan/task?token=test';

// const proxyRules = "socks5://192.168.2.1:20170";
const proxyRules = null;

// const partition = 'cookiePartition';
const partition = null;

app.whenReady().then(async () => {
    const mainWindow = new BrowserWindow({
        width: 1440,
        height: 960,
        minWidth: 800,
        minHeight: 600,
        webPreferences,
        autoHideMenuBar: true,
        menuBarVisible: false,
    });

    mainWindow.maximize();
    Menu.setApplicationMenu(null);

    if (proxyRules) {
        console.log('proxyRules', proxyRules);
        await mainWindow.webContents.session.setProxy({ proxyRules });
        console.log('proxy success');
    }

    // await mainWindow.webContents.session.setProxy({
    //     pacScript: `file://${path.join(__dirname, 'test/pacfile.js')}`
    // });

    // 创建隔离的会话分区
    if (partition) {
        const ses = session.fromPartition(partition);
        console.log('session', ses);
        // 在渲染进程中设置 Cookie 分区
        mainWindow.webContents.session.setSpellCheckProvider(partition, {
            spellCheck: (text) => {
                // 自定义的 Cookie 分区逻辑
                // 可以根据自己的需求进行处理
                console.log('spellCheck', text);
                return true
            }
        });
    }

    console.log('load', taskUrl);
    // mainWindow.loadURL(taskUrl);
    mainWindow.loadURL('about:blank');
}) 