import preset, { getCKEditorPreset, resetCKEditorPreset, resolveCKEditorProps, FIELD_PRESET_KEYS } from './preset';

describe('CKEditor preset', () => {
  beforeEach(() => {
    resetCKEditorPreset();
  });

  test('stores defaults on globalThis and merges later calls', () => {
    const upload = () => 'preset-url';
    preset({
      uploadAdapter: { upload },
      config: { placeholder: 'preset' }
    });
    preset({
      config: { toolbar: { items: ['bold'] } }
    });

    const stored = getCKEditorPreset();
    expect(stored.uploadAdapter.upload).toBe(upload);
    expect(stored.config).toEqual({
      placeholder: 'preset',
      toolbar: { items: ['bold'] }
    });
    expect(globalThis.__KNE_COMPONENTS_THIRDPARTY_CKEDITOR_PRESET__).toBe(stored);
  });

  test('instance props override preset, nested objects merge', () => {
    const presetUpload = () => 'preset';
    const instanceUpload = () => 'instance';
    preset({
      locale: 'en-US',
      uploadAdapter: { upload: presetUpload, uploadUrl: '/preset' },
      config: { placeholder: 'preset', toolbar: { items: ['bold'] } }
    });

    const resolved = resolveCKEditorProps(
      {
        uploadAdapter: { upload: instanceUpload },
        config: { placeholder: 'instance' }
      },
      FIELD_PRESET_KEYS
    );

    expect(resolved.locale).toBe('en-US');
    expect(resolved.uploadAdapter.upload).toBe(instanceUpload);
    expect(resolved.uploadAdapter.uploadUrl).toBe('/preset');
    expect(resolved.config).toEqual({
      placeholder: 'instance',
      toolbar: { items: ['bold'] }
    });
  });

  test('explicit instance arrays replace preset arrays', () => {
    preset({ plugins: ['A'], config: { toolbar: { items: ['bold'] } } });
    const resolved = resolveCKEditorProps({ plugins: [], config: { toolbar: { items: ['italic'] } } }, FIELD_PRESET_KEYS);
    expect(resolved.plugins).toEqual([]);
    expect(resolved.config.toolbar.items).toEqual(['italic']);
  });
});
