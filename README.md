# 洛克王国世界 · 传火账本

[打开在线账本](https://norohime.github.io/rocom-battlepass-relay/)

一个车头，基础和高级两条传火线。按 A/B 物品需求交替排序，自动安排「包分配」成员，生成逐人转账单。名单仅保存在当前浏览器，不会提交到仓库。

## 源码与发布

- [src/index.html](src/index.html)：页面结构，可直接在浏览器打开调试。
- [src/style.css](src/style.css)：桌面、手机和打印样式。
- [src/app.js](src/app.js)：报名、排序、结算、本地保存、群公告。
- [build.mjs](build.mjs)：将样式与脚本内联到根目录的 [index.html](index.html)，单文件也能离线使用。

修改 src 后，在仓库根目录执行（Node.js 18+，无需安装依赖）：

```sh
node build.mjs
node build.mjs --check
```

将源码和生成的首页一起提交到 main。GitHub Pages 从 main 根目录发布，不会自动运行构建脚本。

## 核账示例

4 人基础、2 人高级（含车头）：按 40:80 分摊 48 元开车差额，基础每人 46 元，高级每人 92 元，合计 368 元。中间人支付下一张券，只转差额给车头；每条线的车尾把券款和差额合并转给车头。
