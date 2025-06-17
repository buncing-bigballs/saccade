
function generateUUID() {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(
        /[xy]/g,
        function (c) {
            const r = (Math.random() * 16) | 0,
                v = c == "x" ? r : (r & 0x3) | 0x8;
            return v.toString(16);
        },
    );
}

class BatchVisitor {
    constructor({
        tasks = [],
        webPreferences = [
            'allowRunningInsecureContent',
            'enableRemoteModule=true',
            'contextIsolation=true',
            'nodeIntegration=false',
            'webSecurity=true',
            'sandbox=true',
            'webgl=false',
            'webaudio=false',
            "webRTC='not-allowed'",
        ]
    }) {
        const count = tasks.length;
        if (!(tasks instanceof Array) || !count) throw new Error('Field (tasks) must be set.');
        this.domElement = document.createElement('div');
        this.domElement.className = 'views';
        if ( count == 1) this.domElement.setAttribute('size', 'one');
        else if (count < 5)this.domElement.style.setProperty('--column-count', 2 );
        else  this.domElement.style.setProperty('--column-count', Math.ceil( count  /( Math.pow(4,2) / 5 )));
     
        this.init = () => {
            this.webPreferences = webPreferences.join(',');
            tasks.forEach(task => this.createVisitor(task));
        }
    }

    createVisitor({
        url,
        plugins = null,
        preload = null,
        httpReferrer
    }) {
        const id = generateUUID();
        const view = document.createElement('webview');
        if (preload) view.setAttribute('preload', preload);
        if (plugins) view.setAttribute('plugins', plugins);
        if (httpReferrer) view.setAttribute('httpreferrer', httpReferrer);
        
        // if (process.env.NODE_ENV === 'development') {
        //     view.style.cssText = 'min-width:600px;min-height:480px';
        // }
        view.setAttribute('useragent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Safari/537.3'  );
        view.setAttribute('nodeintegration', false);
        view.setAttribute('nodeintegrationinsubframes', false);
        view.setAttribute('disablewebsecurity', false);
        view.setAttribute('webgl', false);
        view.setAttribute('partition', `persist:web-${id}`);
        view.setAttribute('webpreferences', this.webPreferences);
        view.setAttribute('src', url);
        
        this.domElement.appendChild(view);
    }

}

module.exports = {
    generateUUID,
    BatchVisitor
}