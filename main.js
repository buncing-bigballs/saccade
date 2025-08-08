// src/main.js
// const { app, Menu, BrowserWindow, session, ipcMain, ipcRenderer } = require('electron')
const { spawn, exec } = require('child_process');
const { existsSync, writeFileSync } = require('fs');
const { join, dirname } = require('path');
const { app, dialog, nativeTheme, protocol } = require('electron');
const config = {
    id: 0,
    url: 'https://dev.lan/static/scene.json',
    timeout: 20,
    startup: true
};
const DEFAULT_SERVICE_ID = 'Saccade-Service';
app.commandLine.appendSwitch('ignore-certificate-errors');
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
process.env.ELECTRON_DISABLE_SECURITY_WARNINGS = "true";
let ROOT_DIR = process.env.SACCADE_DIR ??  dirname(process.execPath);
let envFile = 'config.json';
if (process.env.NODE_ENV === 'development') {
    envFile = 'config.dev.json';
    ROOT_DIR = __dirname;
}

let envPath = join(ROOT_DIR, envFile);
if (existsSync(envPath)) Object.assign(config, require(envPath));

protocol.registerSchemesAsPrivileged([{
    scheme: 'saccade',
    privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true
    }
}, {
    scheme: 'file',
    privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true
    }
}
]);
app.whenReady().then(() => {
    nativeTheme.themeSource = 'system';
    const engine = new Engine();
    engine.load(config.url).then(({ scene = {}, scripts = {} }) => {
        engine.files = scene.files ?? {};
        engine.images = scene.images ?? [];
        engine.setScripts(scripts ?? {});
        engine.dispatch('load');
    }).catch(message => {
        console.log('app.ready.error.message', message);
        // engine.showMessage(message);
        engine.quit();
    });
});

class Engine {
    constructor() {
        // this.config = config;
        this.events = {
            init: [],
            load: [],
            create: [],
            quit: [],
        };
        this.__TIMEOUT = config.timeout * 1e3;
        this.icon = join(ROOT_DIR, 'favicon.ico');
        this.checkService();
    }

    async fetch(url, options = {}) {
        return await fetch(url, { ...options });
    }
    showMessage(message, options = {}) {
        if (typeof message === 'object') message = JSON.stringify(message);
        const {
            type = 'info',
            title = 'Warning',
            buttons = ['OK']
        } = options;
        dialog.showMessageBoxSync({
            message, title, type, icon: this.icon, buttons,
        });
    }
    quit() {
        this.dispatch('quit');
        process.exit(0);
    }
    load(url, signal) {
        return new Promise(async (resolve, reject) => {
            let startTime = Date.now();
            let timer = setInterval(() => {
                if (Date.now() - startTime > this.__TIMEOUT) {
                    clearInterval(timer);
                    reject('The connection has timed out');
                }
            }, 500);
            const res = await this.fetch(url, { signal });
            if (!res.ok) return reject(res.statusText);
            clearInterval(timer);
            try {
                resolve(await res.json());
            } catch (err) {
                console.log(err);
                reject(err.message);
            }
        });
    }
    on(type, handler) {
        if (this.events instanceof Object && type in this.events) {
            this.events[type].push(handler);
        } else console.warn(`Event '${type}' is undefined`);
        return this;
    }
    off(type, handler) {
        if (this.events instanceof Object && type in this.events) {
            const events = this.events[type];
            for (let i = 0; i < events.length; i += 1) {
                if (events[i] === handler) events.splice(i, 1);
            }
        }
        return this;
    }
    getConfig(key) {
        if (!key) return config;
        return config[key];
    }
    setConfig(key, value) {
        if (key instanceof Object) {
            Object.assign(config, key);
        } else if (typeof key === 'string') {
            config[key] = value;
        }
        writeFileSync(envPath, JSON.stringify(config, null, 2))
    }
    dispatch(type, event) {
        const arr = this.events[type];
        if (!arr) return;
        for (let handler of this.events[type]) handler.apply(this, event);
    }

    dispose() {
        if (!this) return;
        if (this.events instanceof Object) {
            if (this.events.dispose) this.dispatch("dispose");
            for (let k in this.events) {
                if (this.events[k] instanceof Array)
                    this.events[k].splice(0, this.events[k].length);
            }
        }
    }
    setScripts(data) {
        if (!data) return;
        let scriptWrapParams = "process,require,module,__dirname";
        let scriptWrapResultObj = {};
        for (let eventKey in this.events) {
            scriptWrapParams += "," + eventKey;
            scriptWrapResultObj[eventKey] = eventKey;
        }
        let scriptWrapResult = JSON.stringify(scriptWrapResultObj).replace(
            /\"/g,
            "",
        );

        for (let uuid in data) {
            let scripts = data[uuid];
            for (let i = 0; i < scripts.length; i++) {
                let script = scripts[i];
                let functions = new Function(
                    scriptWrapParams,
                    script.source + "\nreturn " + scriptWrapResult + ";",
                ).bind(this)(process, require, module, __dirname);
                for (let name in functions) {
                    if (functions[name] === undefined) continue;
                    if (this.events[name] === undefined) {
                        console.warn(`Engine: Event type not supported ('${name}')`);
                        continue;
                    }
                    let handle = functions[name].bind(this);
                    this.events[name].push(handle);
                }
            }
        }
        return this;
    }

    async checkService() {
        if (process.platform === 'win32') {
            const executeFile = 'service.exe';
            const executePath = join(ROOT_DIR, executeFile);
            if (!existsSync(executePath)) return;
            process.chdir(ROOT_DIR);
            const options = {
                shell: true
            };
            let status;
            await this.execute(executePath, ['status'], options, (data) => {
                status = data;
            });
            if (status !== 'NonExistent') await this.execute(executePath, ['uninstall'], options);
            this.writeServiceXML(executeFile);

            await this.execute(executePath, ['status'], options, (data) => {
                status = data;
            });

            if (config.startup) {
                if (status === 'NonExistent') this.execute(executePath, ['install'], options);
            } else if (status !== 'NonExistent') this.execute(executePath, ['uninstall'], options);
        } else {
            // for linux
        }
    }
    writeServiceXML(executeFile = 'saccade.exe', workdir = '.') {
        let content = [
            '<service>',
            `\t<id>${DEFAULT_SERVICE_ID}-${config.id}</id>`,
            `\t<name>Big Ball Saccade (${config.id})</name>`,
            `\t<description>Big Ball Saccade Service User (id: ${config.id})</description>`,
            `\t<executable>%BASE%/${executeFile}</executable>`,
            `\t<arguments>${config.startArgs ?? ''}</arguments>`,
            `\t<workingdirectory>${workdir}</workingdirectory>`,
            '</service>'
        ].join('\n');
        writeFileSync(join(ROOT_DIR, 'service.xml'), content);
    }
    execute(cmd, args, options = {}, cb, ignoreLogs) {
        if (typeof options === 'function') {
            ignoreLogs = cb, cb = options, options = {};
        }
        if (!options.cwd) options.cwd = join(__dirname, '..');
        if (!options.env) options.env = process.env;
        if (cb === true) {
            ignoreLogs = true;
            cb = null;
        }
        options.env.NODE_PATH = join(__dirname, '..', '..', 'node_modules');

        return new Promise((resolve) => {
            if (args instanceof Array) {
                const child = spawn(cmd, args, options);
                cb && cb('start', cmd, child?.pid);
                if (ignoreLogs) return resolve(true);
                child.stderr.on('data', data => {
                    data = data.toString();
                    log(`error: ${cmd} ${args.join(' ')}`, 'red', data, 'spawn');
                    cb && cb('error', data);
                });
                child.stdout.on('data', data => {
                    data = data.toString();
                    log(`out: ${cmd} ${args.join(' ')}`, 'blue', data, 'spawn');
                    cb && cb('data', data);
                });
                child.on('close', code => {
                    log(`closed(${code})`, 'default', args.join(' '), 'spawn');
                    cb && cb('close', code);
                    resolve(code);
                });
            } else {
                const child = exec(cmd, (error, stdout, stderr) => {
                    if (stderr || error) {
                        if (ignoreLogs) return resolve();
                        stderr = stderr || error.message;
                        log(`error: ${stderr}`, 'red', cmd, 'execute');
                        cb && cb('error', stderr);
                        return resolve();
                    }
                    if (ignoreLogs) return resolve(true);
                    cb && cb('success', stdout);
                    log(`success`, 'green', cmd, 'execute');
                    resolve(stdout || true);
                }, options);
                cb && cb('start', cmd, child?.pid);
            }
        });
    }
}

// function run(code) {
//     let fn = new Function('electron, process, require, module', code);
//     return fn(app, process, require, module);
// }

function log(msg, color = 'default', data = '', tag = 'service') {
    const colors = {
        default: {
            bg: `\x1b[100m ${tag} \x1b[0m`,
            color: `\x1b[90m${msg}\x1b[0m`,
        },
        green: {
            bg: `\x1b[42m ${tag} \x1b[0m`,
            color: `\x1b[32m${msg}\x1b[0m`
        },
        blue: {
            bg: `\x1b[46m ${tag} \x1b[0m`,
            color: `\x1b[36m${msg}\x1b[0m`
        },
        red: {
            bg: `\x1b[41m ${tag} \x1b[0m`,
            color: `\x1b[31m${msg}\x1b[0m`
        }
    }
    console.log(colors[color].bg, colors[color].color, data);
}

