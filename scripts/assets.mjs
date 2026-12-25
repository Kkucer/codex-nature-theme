import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

// Keep ordinary relative URLs for the offline preview. The app receives one
// self-contained sheet so it doesn't need access to local files or remote hosts.
export async function loadSheet() {
  const source = await readFile(new URL('../nature.css',import.meta.url),'utf8');
  const images = new Map();
  for (const name of ['orchid.webp','oats.webp','meadow.webp','paper.png']) {
    const file = `assets/${name}`;
    const image = await readFile(new URL(`../${file}`, import.meta.url));
    const mime = name.split('.').pop();
    images.set(file, `url("data:image/${mime};base64,${image.toString('base64')}")`);
  }
  const css = source.replace(/url\(([^)]+)\)/g, (_,path) => {
    const url = images.get(path.replace(/["']/g,''));
    if (!url) throw Error(`Unexpected asset: ${path}`);
    return url;
  });
  return {css,sha:createHash('sha256').update(css).digest('hex')};
}
