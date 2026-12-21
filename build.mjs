import { readFile, writeFile } from 'node:fs/promises';

const path = name => new URL(name, import.meta.url);
const source = async name => (await readFile(path('src/' + name), 'utf8')).trimEnd();
const html = await source('index.html');
const css = await source('style.css');
const js = await source('app.js');
const style = '<link rel="stylesheet" href="style.css">';
const script = '<script src="app.js"></script>';
if (!html.includes(style) || !html.includes(script)) throw Error('未找到样式或脚本入口');
const page = html.replace(style, () => '<style>\n' + css + '\n</style>')
                 .replace(script, () => '<script>\n' + js + '\n</script>');
const output = path('index.html');
if (process.argv.includes('--check')) {
  const current = await readFile(output, 'utf8');
  if (current.trimEnd().replaceAll('\r\n', '\n') !== page.replaceAll('\r\n', '\n')) throw Error('请运行 node build.mjs 更新站点');
  console.log('源码与发布页一致');
} else {
  await writeFile(output, page);
}
