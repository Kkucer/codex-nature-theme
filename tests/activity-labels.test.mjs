import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {applyExpression,removeExpression} from '../scripts/renderer.mjs';

test('Nature separates Chinese activity labels and releases them on switch or removal', () => {
  const text = data => ({nodeType:3, data});
  const first = text('已编辑 3 个文件已读取 2 个文件');
  const next = text('已使用浏览器');
  const counter = {nodeType:1};
  const english = text('Read 3 files');
  const headers = [{querySelector:()=>({childNodes:[first,next,counter,english]})}];
  const timers = new Set();
  let sheet;
  const document = {
    documentElement:{dataset:{}},
    getElementsByClassName:()=>headers,
    getElementById:()=>sheet,
    createElement:()=>({remove(){sheet=undefined;}}),
    head:{append(el){sheet=el;}},
    querySelectorAll:q=>q==='.codex-quota-ram'?[]:[{getBoundingClientRect:()=>({x:0,y:0,width:20,height:20})}]
  };
  const context = vm.createContext({window:{__codexQuotaRAM:{version:5}},document,
    setInterval(fn){timers.add(fn);return fn;},clearInterval(fn){timers.delete(fn);}});
  const run = expression => vm.runInContext(expression,context);
  const enable = () => run(applyExpression('nature','null','sha','nature'));
  enable(); enable();
  assert.equal(timers.size,1);
  assert.equal(first.data,'已编辑 3 个文件 │ 已读取 2 个文件');
  assert.equal(next.data,' │ 已使用浏览器');
  assert.equal(english.data,'Read 3 files');
  next.data='已搜索 2 次';
  for (const refresh of timers) refresh();
  assert.equal(next.data,' │ 已搜索 2 次');
  run(applyExpression('original','null','sha2'));
  assert.equal(timers.size,0);
  assert.equal(first.data,'已编辑 3 个文件已读取 2 个文件');
  assert.equal(next.data,'已搜索 2 次');
  enable();
  first.data='新状态';
  run(removeExpression);
  assert.equal(timers.size,0);
  assert.equal(first.data,'新状态');
  assert.equal(next.data,'已搜索 2 次');
});
