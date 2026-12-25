// Serialized into the renderer. Only touch the plain text runs of compact tool
// summaries; the expanding disclosure, live counters and transcript stay native.
export function installActivityLabels() {
  const headers = document.getElementsByClassName('group/activity-header');
  const edits = new Map();
  const action = /已(?:使用|读取|搜索|运行|编辑|创建|检查|执行|调用|查看|打开|修改)/u;
  const boundary = new RegExp(`(?<=[\\p{L}\\p{N}）)])(?=${action.source})`, 'gu');
  const separator = ' │ ';

  function restore(node, edit) {
    if (node.data === edit.display) node.data = edit.original;
    edits.delete(node);
  }

  function refresh() {
    if (document.hidden) return;
    const active = new Set();
    for (const header of headers) {
      const label = header.querySelector('[class*="summary-"] > span.truncate');
      if (!label) continue;
      let previousAction = false;
      for (const node of label.childNodes) {
        if (node.nodeType !== 3) { previousAction = false; continue; }
        active.add(node);
        const edit = edits.get(node);
        const original = edit && node.data === edit.display ? edit.original : node.data;
        const startsAction = original.search(action) === 0;
        const display = startsAction
          ? (previousAction ? separator : '') + original.replace(boundary, separator)
          : original;
        previousAction = startsAction;
        if (display === original) edits.delete(node);
        else edits.set(node, {original, display});
        if (node.data !== display) node.data = display;
      }
    }
    for (const [node, edit] of edits) if (!active.has(node)) restore(node, edit);
  }

  // A live collection avoids observing the streaming transcript. No layout reads.
  refresh();
  const timer = setInterval(refresh, 1200);
  return () => {
    clearInterval(timer);
    for (const [node, edit] of edits) restore(node, edit);
  };
}
