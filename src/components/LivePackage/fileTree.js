const sortNodes = nodes =>
  nodes
    .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'directory' ? -1 : 1))
    .map(node => (node.children ? Object.assign({}, node, { children: sortNodes(node.children) }) : node));

/** 包内扁平路径 → FileSystemView 的目录树，文件夹在前 */
export const pathsToTree = paths => {
  const root = [];
  paths.forEach(path => {
    const segments = path.split('/');
    let siblings = root;
    segments.forEach((name, index) => {
      if (index === segments.length - 1) {
        siblings.push({ name, type: 'file' });
        return;
      }
      let directory = siblings.find(item => item.type === 'directory' && item.name === name);
      if (!directory) {
        directory = { name, type: 'directory', children: [] };
        siblings.push(directory);
      }
      siblings = directory.children;
    });
  });
  return sortNodes(root);
};
