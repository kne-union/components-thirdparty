import React from 'react';
import { createEmptyPackage } from './defaults';
import { parseLivePackage } from './parse';
import { mergeComponentProps } from './props';
import { validateLivePackage } from './validate';
import { encodeLiveStorage, packLiveZip, unpackLiveZip } from './zip';
import { packageFromLegacyConfig } from './legacy';
import { normalizePackagePath, relativeImport } from './path';
import { compileComponentStyles } from './styles';
import { describeLiveError } from './errors';
import { pathsToTree } from './fileTree';
import { declareSourceFile, removeDeclaredPaths, renameDeclaredPath } from './declareSource';
import {
  addStyleImports,
  findNewErrors,
  getLayer,
  injectPackageInfo,
  listLayers,
  toInfoValues,
  listStyleOwners,
  listUsableStyles,
  updateInfo,
  updateLayer,
  updateScss
} from './manifestForm';
import { propsToRows, rowsToProps, rowsToScope, scopeToRows } from './componentParams';
import { evaluateEntry, evaluateExpression } from './evaluate';
import { bytesToDataUrl, createAssets, rewriteAssetUrls } from './assets';

describe('LivePackage', () => {
  test('rejects illegal paths', () => {
    expect(normalizePackagePath('../secret.js')).toBeNull();
    expect(normalizePackagePath('/abs.js')).toBeNull();
    expect(normalizePackagePath('src/index.jsx')).toBe('src/index.jsx');
  });

  test('validates an empty package', () => {
    const pkg = createEmptyPackage();
    pkg.files[pkg.manifest.entry] = '<Antd.Empty description={props.title} />';
    pkg.manifest.props = {
      schema: { type: 'object', properties: { title: { type: 'string', default: 'Hi' } } },
      defaults: { title: 'Hi' }
    };
    expect(validateLivePackage(pkg).ok).toBe(true);
  });

  test('roundtrips zip files', async () => {
    const packed = packLiveZip({
      'manifest.json': '{"name":"Demo"}',
      'src/index.jsx': '<div />'
    });
    const files = await unpackLiveZip(packed);
    expect(files['manifest.json']).toContain('Demo');
    expect(files['src/index.jsx']).toBe('<div />');
  });

  test('parses packed live bytes', async () => {
    const pkg = createEmptyPackage();
    const parsed = await parseLivePackage(packLiveZip(pkg.files));
    expect(parsed.manifest.name).toBe('LiveComponent');
    expect(parsed.files['src/index.jsx']).toContain('Antd.Empty');
  });

  test('merges props by schema default, defaults, then incoming', () => {
    const merged = mergeComponentProps(
      {
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string', default: 'A' },
            count: { type: 'number', default: 1 }
          }
        },
        defaults: { title: 'B' }
      },
      { count: 3 }
    );
    expect(merged).toEqual({ title: 'B', count: 3 });
  });

  test('builds a package from legacy config', () => {
    const pkg = packageFromLegacyConfig(
      {
        content: '<div>{props.title}</div>',
        props: { title: { type: 'string', defaultValue: 'Hello' } },
        scope: { FormInfo: 'components-core:FormInfo' }
      },
      { lodash: {} }
    );
    expect(pkg.manifest.scope.FormInfo).toBe('components-core:FormInfo');
    expect(pkg.files['src/index.jsx']).toContain('props.title');
    expect(validateLivePackage(pkg).ok).toBe(true);
  });

  test('roundtrips LIVEPKG1 storage', async () => {
    const pkg = createEmptyPackage();
    const encoded = await encodeLiveStorage(pkg);
    expect(encoded.startsWith('LIVEPKG1:')).toBe(true);
    const parsed = await parseLivePackage(encoded);
    expect(parsed.manifest.name).toBe('LiveComponent');
    expect(parsed.files['src/index.jsx']).toContain('Antd.Empty');
  });

  test('evaluates dependency expressions and wraps entries with render', () => {
    const formatName = evaluateExpression("name => String(name || '').trim()", {});
    expect(formatName('  Ada  ')).toBe('Ada');
    const node = evaluateEntry('<div>{props.title}</div>', { React, props: { title: 'Hi' } });
    expect(node.type).toBe('div');
  });

  test('compiles in-package scss with partials', async () => {
    const css = await compileComponentStyles(
      {
        styles: ['styles/index.scss'],
        styleDependencies: ['styles/_variables.scss']
      },
      {
        'styles/index.scss': "@use './variables' as v;\n.card { color: v.$text; }\n",
        'styles/_variables.scss': '$text: #1677ff;\n'
      }
    );
    expect(css).toContain('.card');
    expect(css).toContain('#1677ff');
  });

  test('injects source markers when enableSourceLocate is on', () => {
    const node = evaluateEntry('<div>\n  <span />\n</div>', { React, props: {} }, { enableSourceLocate: true, file: 'src/index.jsx' });
    expect(node.props['data-live-file']).toBe('src/index.jsx');
    expect(node.props['data-live-line']).toBe('1');
    const child = [].concat(node.props.children).find(item => item?.props);
    expect(child.props['data-live-line']).toBe('2');
    const plain = evaluateEntry('<div />', { React, props: {} });
    expect(plain.props['data-live-line']).toBeUndefined();
  });

  test('evaluates object literal dependencies', () => {
    expect(evaluateExpression('{ a: 1 };', {})).toEqual({ a: 1 });
  });

  test('locates syntax errors by source line', () => {
    let error;
    try {
      evaluateEntry('<div>\n  <span>{props.}</span>\n</div>', { React, props: {} });
    } catch (e) {
      error = e;
    }
    const info = describeLiveError(error);
    expect(info.stage).toBe('compile');
    expect(info.frame.line).toBe(2);
    expect(info.summary).not.toMatch(/unknown:|\(\d+:\d+\)/);
  });

  test('locates scss errors in the partial that failed', async () => {
    const error = await compileComponentStyles(
      { styles: ['styles/index.scss'], styleDependencies: ['styles/_a.scss'] },
      { 'styles/index.scss': "@use './a';", 'styles/_a.scss': '.a {\n  color: $missing;\n}' }
    ).catch(e => e);
    const info = describeLiveError(error);
    expect(info).toMatchObject({ stage: 'style', file: 'styles/_a.scss', summary: 'Undefined variable.' });
    expect(info.frame.line).toBe(2);
  });

  test('declares new src files on the manifest', () => {
    const manifest = createEmptyPackage().manifest;
    const component = declareSourceFile(manifest, 'src/Header.jsx');
    expect(component.manifest.components.Header.entry).toBe('src/Header.jsx');
    expect(declareSourceFile(manifest, 'src/header.jsx').error).toBe('LiveFileComponentName');
    const util = declareSourceFile(component.manifest, 'src/utils/formatName.js');
    expect(util.manifest.dependencies.formatName).toBe('src/utils/formatName.js');
    const folder = declareSourceFile(manifest, 'src/Panel/index.jsx');
    const nested = declareSourceFile(folder.manifest, 'src/Panel/Badge.jsx');
    expect(nested.manifest.components.Panel.components.Badge.entry).toBe('src/Panel/Badge.jsx');
    expect(declareSourceFile(manifest, 'styles/a.scss').error).toBe('LiveFileSrcOnly');
    expect(declareSourceFile(manifest, 'src/index.scss').manifest.styles).toEqual(['src/index.scss']);
    expect(declareSourceFile(manifest, 'src/_vars.scss').manifest.styleDependencies).toEqual(['src/_vars.scss']);
    expect(declareSourceFile(folder.manifest, 'src/Panel/index.css').manifest.components.Panel.styles).toEqual(['src/Panel/index.css']);
    const sameName = declareSourceFile(component.manifest, 'src/Header.scss', null, 'src/index.jsx').manifest;
    expect(sameName.components.Header.styles).toEqual(['src/Header.scss']);
    expect(sameName.styles).toEqual([]);
    expect(declareSourceFile(component.manifest, 'src/theme.css', null, 'src/Header.jsx').manifest.components.Header.styles).toEqual([
      'src/theme.css'
    ]);
    expect(declareSourceFile(manifest, 'src/a b.css').error).toBe('LiveFileStyleName');
    expect(declareSourceFile(component.manifest, 'src/Header.js').error).toBe('LiveFileNameUsed');
  });

  test('keeps declarations in sync when files are renamed or removed', () => {
    let { manifest } = declareSourceFile(createEmptyPackage().manifest, 'src/Header.jsx');
    manifest = declareSourceFile(manifest, 'src/format.js').manifest;
    const renamed = renameDeclaredPath(manifest, 'src/Header.jsx', 'src/ui/Header.jsx');
    expect(renamed.components.Header.entry).toBe('src/ui/Header.jsx');
    expect(renamed.entry).toBe('src/index.jsx');
    const removed = removeDeclaredPaths(manifest, ['src/Header.jsx', 'src/format.js']);
    expect(removed.components).toEqual({});
    expect(removed.dependencies).toEqual({});
  });

  test('edits the manifest through form values', () => {
    const libs = { lodash: {} };
    const pkg = createEmptyPackage(libs);
    const { manifest } = declareSourceFile(pkg.manifest, 'src/Header.jsx', libs);
    expect(listLayers(manifest)).toEqual([[], ['Header']]);
    const files = Object.assign({}, pkg.files, { 'src/ui/a.scss': '', 'src/_vars.scss': '' });
    const base = updateLayer({ manifest, files }, ['Header'], { styles: ['src/ui/a.scss'] });
    expect(listStyleOwners(base.manifest, 'src/ui/a.scss')).toEqual([['Header']]);
    expect(listUsableStyles(base.files, 'src/ui/a.scss')).toEqual(['src/_vars.scss']);
    const next = addStyleImports(base, 'src/ui/a.scss', ['src/_vars.scss']);
    expect(next.files['src/ui/a.scss']).toBe("@use '../_vars.scss';\n");
    expect(getLayer(next.manifest, ['Header']).styleDependencies).toEqual(['src/_vars.scss']);
    expect(next.manifest.styleDependencies).toEqual([]);
    // 已引用的和会形成循环的不再列出
    expect(listUsableStyles(next.files, 'src/ui/a.scss')).toEqual([]);
    expect(listUsableStyles(next.files, 'src/_vars.scss')).toEqual([]);
    // 手写 @use 同样自动声明
    const typed = updateScss(base, 'src/ui/a.scss', "@use '../vars';");
    expect(getLayer(typed.manifest, ['Header']).styleDependencies).toEqual(['src/_vars.scss']);
    expect(relativeImport('src/ui/a.scss', 'src/_vars.scss')).toBe('../_vars.scss');
    expect(relativeImport('src/a.scss', 'src/_vars.scss')).toBe('./_vars.scss');
    expect(getLayer(next.manifest, ['Header']).styles).toEqual(['src/ui/a.scss']);
    // 工具库由环境注入：新建时自动声明，表单写回不影响
    expect(getLayer(next.manifest, ['Header']).libs).toEqual([{ name: 'lodash' }]);
    expect(next.manifest.libs).toEqual([{ name: 'lodash' }]);

    const bad = Object.assign({}, pkg.manifest, { name: 'bad name' });
    expect(findNewErrors(pkg, { manifest: bad, files: pkg.files })).toHaveLength(1);
  });

  test('compiles scss through generated relative imports', async () => {
    const css = await compileComponentStyles(
      { styles: ['src/ui/a.scss'], styleDependencies: ['src/_vars.scss'] },
      {
        'src/ui/a.scss': `@use '${relativeImport('src/ui/a.scss', 'src/_vars.scss')}';\n.a { color: vars.$c; }`,
        'src/_vars.scss': '$c: red;'
      }
    );
    expect(css).toContain('color: red');
  });

  test('converts component params without losing schema details', () => {
    const props = {
      schema: {
        type: 'object',
        required: ['size', 'gone'],
        properties: {
          size: { type: 'string', enum: ['s', 'm'], description: 'Size', default: 's' },
          gone: { type: 'integer' },
          list: { type: 'array', items: { type: 'number' } },
          onClick: { 'x-live-type': 'function' }
        }
      },
      defaults: { size: 'm', extra: '' }
    };
    const rows = propsToRows(props);
    expect(rowsToProps(rows, props)).toEqual(props);

    const edited = rows
      .filter(row => row.name !== 'gone')
      .map(row =>
        row.name === 'size' ? Object.assign({}, row, { name: 'scale' }) : row.name === 'list' ? Object.assign({}, row, { defaultValue: '[1]' }) : row
      );
    const next = rowsToProps(edited, props);
    expect(next.schema.required).toEqual(['scale']);
    expect(next.schema.properties.scale).toEqual(props.schema.properties.size);
    expect(next.schema.properties.list).toEqual({ type: 'array', items: { type: 'number' }, default: [1] });
    expect(next.defaults).toEqual({ scale: 'm', list: [1], extra: '' });

    const scope = { InfoPage: 'components-core:InfoPage' };
    expect(rowsToScope(scopeToRows(scope))).toEqual(scope);
  });

  test('injects host package info into the manifest', () => {
    const pkg = createEmptyPackage();
    expect(injectPackageInfo(pkg, undefined)).toBe(pkg);
    expect(updateInfo(pkg, toInfoValues(pkg.manifest)).manifest).toEqual(pkg.manifest);
    expect(updateInfo(pkg, { name: 'Card', version: ' 1.1.0 ' }).manifest).toMatchObject({ name: 'Card', version: '1.1.0', remotes: [] });
    const next = injectPackageInfo(pkg, { name: 'DemoCard', version: '2.0.0', entry: 'src/other.jsx' });
    expect(next.manifest).toMatchObject({ name: 'DemoCard', version: '2.0.0', displayName: pkg.manifest.displayName, entry: pkg.manifest.entry });
    expect(JSON.parse(next.files['manifest.json']).name).toBe('DemoCard');
    expect(injectPackageInfo(next, { name: 'DemoCard' })).toBe(next);
  });

  test('roundtrips binary assets through zip', async () => {
    const png = bytesToDataUrl(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 1]), 'image/png');
    const packed = packLiveZip({
      'manifest.json': '{"name":"Demo"}',
      'src/mark.png': png,
      'src/data.json': '{"ok":true}\n'
    });
    const files = await unpackLiveZip(packed);
    expect(files['src/mark.png']).toBe(png);
    expect(files['src/data.json']).toBe('{"ok":true}\n');
    const assets = createAssets(files);
    expect(assets.json('src/data.json')).toEqual({ ok: true });
    expect(assets.url('src/mark.png')).toBe(png);
    expect(assets.url('src/data.json')).toMatch(/^data:application\/json;base64,/);
  });

  test('rewrites package asset urls in css', async () => {
    const files = {
      'src/index.css': '.cover { background: url(./mark.svg); }\n',
      'src/mark.svg': '<svg xmlns="http://www.w3.org/2000/svg"></svg>'
    };
    expect(rewriteAssetUrls(files['src/index.css'], 'src/index.css', files)).toContain('data:image/svg+xml;base64,');
    const css = await compileComponentStyles({ styles: ['src/index.css'], styleDependencies: [] }, files);
    expect(css).toContain('data:image/svg+xml;base64,');
    expect(css).not.toContain('url(./mark.svg)');
  });

  test('builds a directory tree with folders first', () => {
    expect(pathsToTree(['manifest.json', 'src/index.jsx', 'src/utils/a.js'])).toEqual([
      {
        name: 'src',
        type: 'directory',
        children: [
          { name: 'utils', type: 'directory', children: [{ name: 'a.js', type: 'file' }] },
          { name: 'index.jsx', type: 'file' }
        ]
      },
      { name: 'manifest.json', type: 'file' }
    ]);
  });
});
