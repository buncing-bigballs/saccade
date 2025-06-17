(function () {
    if (globalThis.__defiend) return;
    globalThis.__defiend = true;
    // 统一UA字符串
    // const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Safari/537.3';
    // navigator.__defineGetter__('userAgent', () => ua);
    // navigator.__defineGetter__('appVersion', () => ua);
    const { platform, brand, productName, version, mobile } = (function () {
        let platform = 'unknow', brand, productName = 'unknow', version = '0', mobile = false;
        const ua = navigator.userAgent || navigator.swuserAgent;

        const isTrident = ua.indexOf("Trident") > -1;
        const isOpera = ua.indexOf("Opera") > -1;
        const isMSIE = ua.indexOf("MSIE") > -1;
        const isChrome = ua.indexOf("Chrome") > -1;
        const isFirefox = ua.indexOf("Firefox") > -1;
        const isSafari = ua.indexOf("Safari") > -1;
        const isIPhone = ua.indexOf("iPhone") > -1;
        if (isOpera) {
            brand = productName = "Opera";
            version = ua.match(/Version\/([0-9\.]+)/)[1];
        } else if (isChrome) {
            brand = 'Google'
            productName = "Chrome";
            version = ua.match(/Chrome\/([0-9\.]+)/)[1];
        } else if (
            (ua.indexOf("compatible") > -1 && isMSIE && !isOpera) ||
            isTrident
        ) {
            brand = 'Microsoft';
            productName = "MSIE";
            version = isTrident
                ? ua.match(/rv:([0-9\.]+)\)/)[1]
                : ua.match(/MSIE ([0-9\.]+)/)[1];
        } else if (isFirefox) {
            brand = productName = "Firefox";
            version = ua.match(/Firefox\/([0-9\.]+)/)[1];
        } else if (isSafari) {
            brand = 'Apple';
            productName = "Safari";
            version = ua.match(/Version\/([0-9\.]+)/);
            if (version) version = version[1];
            else {
                if (screen.height == 812 && screen.width == 375) version = 9;
                else version = 7.8;
            }
        } else if (isIPhone) {
            brand = 'Apple';
            productName = "iPhone";
            version = ua.match(/OS ([0-9\._]+) like Mac/)[1].replace("_", ".");
        }
        version = parseFloat(version);
        if (ua.indexOf("Android") > -1) {
            platform = "Android";
            mobile = true;
        } else if (ua.indexOf("iPhone") > -1) {
            platform = "iPhone";
            mobile = true;
        } else if (ua.indexOf("Windows Phone") > -1) {
            platform = "WinPhone";
            mobile = true;
        } else if (ua.indexOf("Windows") > -1) {
            platform = "Windows";
        } else if (ua.indexOf("Mac") > -1) {
            platform = "Mac";
        }

        return {
            platform,
            brand,
            productName,
            version,
            mobile,
        }
    })();
    navigator.__defineGetter__('userAgentData', () => ({
        brands: [
            { 'brand': productName, version }
        ],
        mobile, platform
    }));

    // 
    // Object.defineProperty(navigator, 'deviceMemory', { value: Math.pow(2, Math.ceil(Math.random() * 8)) });
    // Object.defineProperty(navigator, 'hardwareConcurrency', { value: Math.pow(2, Math.ceil(Math.random() * 4))  })
    navigator.__defineGetter__('deviceMemory', () => Math.pow(2, Math.ceil(Math.random() * 8)));
    navigator.__defineGetter__('hardwareConcurrency', () => Math.pow(2, Math.ceil(Math.random() * 4)));
    navigator.__defineGetter__('product', () => '');
    navigator.__defineGetter__('productSub', () => '');


    const originalCanvasToDataUrl = HTMLCanvasElement.prototype.toDataURL;
    const originalGetContext = HTMLCanvasElement.prototype.getContext;

    const UNDEFINED = undefined;
    globalThis.__defineGetter__('sharedStorage', () => ({}));
    globalThis.sharedStorage = {};
    globalThis.WebGLShader = UNDEFINED;
    globalThis.WebGLShaderPrecisionFormat = UNDEFINED;
    globalThis.RTCPeerConnection = UNDEFINED;


    // 2. Canvas指纹干扰
    HTMLCanvasElement.prototype.toDataURL = function () {
        const canvas = this;
        const ctx = canvas.getContext('2d');
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        // 添加随机噪声
        for (let i = 0; i < imageData.data.length; i += 4) {
            const noise = config.canvasNoise;
            imageData.data[i] = Math.min(255, imageData.data[i] + noise * 255) // R
            imageData.data[i + 1] = Math.min(255, imageData.data[i + 1] + noise * 255) // G
            imageData.data[i + 2] = Math.min(255, imageData.data[i + 2] + noise * 255) // B
        }
        ctx.putImageData(imageData, 0, 0);
        return originalCanvasToDataUrl.apply(this, arguments);
    }

    // 3. WebGL指纹覆盖
    const webglContext = {
        getParameter: function (parameter) {
            if (parameter === 37445) return config.webgl.vendor; // VENDOR
            if (parameter === 37446) return config.webgl.renderer; // RENDERER
            return originalGetContext.apply(this, arguments).getParameter(parameter)
        }
    }

    HTMLCanvasElement.prototype.getContext = function (contextId) {
        if (contextId === 'webgl' || contextId === 'experimental-webgl') {
            const context = originalGetContext.apply(this, arguments);
            if (context) {
                return Object.assign(context, webglContext);
            }
        }
        return originalGetContext.apply(this, arguments);
    }
})()