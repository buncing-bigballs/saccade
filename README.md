# Saccade

指纹浏览器，主要功能 ：IP代理、Cookie隔离、随机UserAgent、CSS/JS 注入，批量浏览任务下发，状态上报。

# Windows 11 环境

### 出装系统通常需要允许运行脚本：
```sh
set-executionpolicy remotesigned
```

## For development

### dependencies

- nodejs (global)
    - environmen: `npm`, `pm2`, `yarn`
    - development: `nexe`


### NPM & Yarn Mirror
for npm
```sh
npm config set registry https://registry.npmmirror.com
```
for yarn
```sh
yarn config set registry https://registry.npmmirror.com/
```