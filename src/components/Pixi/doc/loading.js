const { default: Pixi, Assets, ExtensionType, ImageSource, Texture, extensions, useAssets } = _Pixi;
const { Button, Flex, Space, Typography } = antd;
const { useEffect, useMemo, useState } = React;

const { Text } = Typography;

const STAGE_WIDTH = 640;
const STAGE_HEIGHT = 320;
const COLUMNS = 4;
const TILE_WIDTH = 140;
const TILE_HEIGHT = 110;
const GAP = 16;
const PHOTO_COUNT = 8;
const PHOTO_COLORS = [
  ['#38bdf8', '#6366f1'],
  ['#fb7185', '#f97316'],
  ['#34d399', '#0ea5e9'],
  ['#fbbf24', '#f43f5e'],
  ['#a78bfa', '#ec4899'],
  ['#22d3ee', '#2563eb'],
  ['#f472b6', '#8b5cf6'],
  ['#4ade80', '#14b8a6']
];

const createPhotoSvg = index => {
  const [from, to] = PHOTO_COLORS[index % PHOTO_COLORS.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 220" width="280" height="220">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${from}"/>
      <stop offset="1" stop-color="${to}"/>
    </linearGradient>
  </defs>
  <rect width="280" height="220" fill="url(#g)"/>
  <circle cx="212" cy="58" r="34" fill="rgba(255,255,255,0.35)"/>
  <circle cx="170" cy="96" r="18" fill="rgba(255,255,255,0.22)"/>
  <text x="24" y="196" font-family="Arial, Helvetica, sans-serif" font-size="64" font-weight="700" fill="rgba(255,255,255,0.92)">${index + 1}</text>
</svg>`;
};

const loadImage = src =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

// 自定义 LoadParser：slow:// 资源按 delay 延迟返回一张生成的图片，用来模拟慢速网络，
// 方便观察默认加载进度条动画；实际项目中这里换成真实图片 URL 即可，无需此段
const SLOW_PARSER_NAME = 'pixi-demo-slow';
const slowParser = {
  name: SLOW_PARSER_NAME,
  extension: { type: ExtensionType.LoadParser, priority: 1, name: SLOW_PARSER_NAME },
  test(url) {
    return typeof url === 'string' && url.startsWith('slow://');
  },
  async load(url) {
    const params = new URL(url).searchParams;
    const index = Number(params.get('i')) || 0;
    const delay = Number(params.get('delay')) || 400;
    await new Promise(resolve => setTimeout(resolve, delay));
    const image = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(createPhotoSvg(index))}`);
    return new Texture({ source: new ImageSource({ resource: image }) });
  },
  unload(texture) {
    texture.destroy(true);
  }
};

if (!Assets.loader.parsers.some(parser => parser.name === SLOW_PARSER_NAME)) {
  extensions.add(slowParser);
}

const PhotoGrid = ({ reloadKey }) => {
  const assets = useAssets();
  // 重新加载或卸载时销毁上一批纹理，避免反复加载累积 GPU 资源
  useEffect(() => {
    const textures = assets ? Object.values(assets) : [];
    return () => {
      textures.forEach(texture => texture?.destroy?.(true));
    };
  }, [assets]);
  return (
    <pixiContainer>
      {Array.from({ length: PHOTO_COUNT }, (_, index) => {
        const column = index % COLUMNS;
        const row = Math.floor(index / COLUMNS);
        return (
          <pixiSprite
            key={index}
            texture={assets[`photo-${reloadKey}-${index}`]}
            x={16 + column * (TILE_WIDTH + GAP)}
            y={42 + row * (TILE_HEIGHT + GAP)}
            width={TILE_WIDTH}
            height={TILE_HEIGHT}
          />
        );
      })}
    </pixiContainer>
  );
};

const LoadingExample = () => {
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState('loading');

  // 每次重新加载都换一批 alias 与 URL，绕开 Assets 缓存，让进度条重新走一遍
  const assets = useMemo(
    () =>
      Array.from({ length: PHOTO_COUNT }, (_, index) => ({
        alias: `photo-${reloadKey}-${index}`,
        src: `slow://photo?i=${index}&delay=${350 + index * 350}&v=${reloadKey}`
      })),
    [reloadKey]
  );

  const statusText =
    status === 'loading'
      ? '模拟慢速资源加载中：画布中央显示默认进度条与百分比…'
      : status === 'error'
        ? '资源加载失败'
        : '8 张图片加载完成，加载层自动隐藏；点击「重新加载」可再次查看进度动画';

  return (
    <Flex vertical gap={12}>
      <Space wrap>
        <Button
          type="primary"
          onClick={() => {
            setStatus('loading');
            setReloadKey(value => value + 1);
          }}
        >
          重新加载
        </Button>
        <Text type="secondary">{statusText}</Text>
      </Space>
      <Pixi
        assets={assets}
        options={{ background: '#0f172a', antialias: true }}
        width={STAGE_WIDTH}
        height={STAGE_HEIGHT}
        onAssetsLoaded={() => setStatus('loaded')}
        onAssetsError={() => setStatus('error')}
      >
        <PhotoGrid reloadKey={reloadKey} />
      </Pixi>
    </Flex>
  );
};

render(<LoadingExample />);
