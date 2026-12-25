import { describeChange } from './historyLabel';
import { createLocalHistoryStore } from './historyStore';

const pkg = files => JSON.stringify({ manifest: {}, files: Object.assign({ 'manifest.json': '{}' }, files) });

describe('describeChange', () => {
  const base = pkg({ 'src/index.jsx': 'a' });

  test.each([
    ['HistoryModify', ['src/index.jsx'], pkg({ 'src/index.jsx': 'b' })],
    ['HistoryCreate', ['src/B.jsx'], pkg({ 'src/index.jsx': 'a', 'src/B.jsx': 'b' })],
    ['HistoryDelete', ['src/index.jsx'], pkg({})],
    ['HistoryRename', ['src/main.jsx'], pkg({ 'src/main.jsx': 'a' })],
    ['HistoryManifest', [], pkg({ 'src/index.jsx': 'a', 'manifest.json': '{"name":"A"}' })]
  ])('%s', async (labelId, paths, next) => {
    expect(await describeChange(base, next)).toMatchObject({ labelId, paths });
  });
});

test('在旧记录上继续编辑会截断后面的记录', async () => {
  localStorage.clear();
  const store = createLocalHistoryStore();
  const scope = { siteHost: 'draft', fileId: '1' };
  const first = await store.append(scope, { label: '1', content: '1' });
  await store.append(scope, { label: '2', content: '2', afterId: first.id });
  await store.append(scope, { label: '3', content: '3', afterId: first.id });
  expect((await store.list(scope)).entries.map(entry => entry.label)).toEqual(['1', '3']);
});
