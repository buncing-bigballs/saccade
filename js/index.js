const { join } = require('path');
// const { contextBridge } = require('electron');
const { BatchVisitor } = require('./BatchVisitor.js');

const urls = [
    'https://www.browserscan.net/zh/browser-checker',
    'https://www.browserscan.net/zh/canvas'
];
// let url = 'https://s.lan';
window.onload = () => {

    const httpReferrer = 'https://douyin.com';
    const tasks = [];
    const preload = join(__dirname, './preload.js');
    for (let i = 0; i < 4; i++) {
        url = urls[i % 2];
        
        tasks.push({
            url,
            preload,
            httpReferrer
        });
    }

    const visitors = new BatchVisitor({ tasks });
    document.body.appendChild(visitors.domElement);
    visitors.init();

}
