const path = require('path');
const fs = require('fs');

async function mkdirRecursive(dirPath) {
    const parentDir = path.dirname(dirPath);
    if (parentDir !== dirPath && parentDir !== ".") {
        await mkdirRecursive(parentDir);
    }
    try {
        await fs.mkdirSync(dirPath, { recursive: true, force: true });
    } catch (err) {
        if (err.code !== "EEXIST" && err.code !== "EPERM") console.log(err);
    }
}
const config = {
    productName: 'big-ball-saccade',
    authors: 'anonymous',
    description: 'Big Ball Saccade'
}
module.exports = {
    packagerConfig: {
        asar: true,
        overwrite: true,
        copyright: '©',
        productName: "saccade",
        appId: "big-ball-saccade",
        icon: 'favicon',
        nsis: {
            "oneClick": false,
            "perMachine": true,
            "allowToChangeInstallationDirectory": true
        },
        files: [
            "!**/*",
            "main.js"
        ],
    },

    hooks: {
        packageAfterExtract: async (config, buildPath) => {
            const staticFiles = [
                { from: './service.exe', to: 'service.exe' },
                { from: './service.xml', to: 'service.xml' },
                { from: './favicon.ico', to: 'favicon.ico' },
                { from: './icon.png', to: 'icon.png' }
            ];
            for (const file of staticFiles) {
                const dst = path.join(buildPath, file.to);
                const dir = path.dirname(dst);
                if (!fs.existsSync(dir)) await mkdirRecursive(dir);
                fs.copyFileSync(path.join(__dirname, file.from), dst);
            }
            console.log(buildPath);
        },
    },
    makers: [
        {
            name: '@electron-forge/maker-squirrel',
            config
        },
        {
            name: '@electron-forge/maker-deb',
            config,
        },
    ],
    plugins: [

    ],
};
