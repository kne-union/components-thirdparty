const { default: Pixi, Animate } = _Pixi;
const { Button, ColorPicker, Flex, Segmented, Space } = antd;
const { useRef, useState } = React;

const drawStar = graphics => {
  graphics.clear();
  graphics.setFillStyle({ color: 0xffd166 });
  graphics.moveTo(0, -50);
  graphics.lineTo(14, -14);
  graphics.lineTo(50, 0);
  graphics.lineTo(14, 14);
  graphics.lineTo(0, 50);
  graphics.lineTo(-14, 14);
  graphics.lineTo(-50, 0);
  graphics.lineTo(-14, -14);
  graphics.closePath();
  graphics.fill();
};

const drawCircle = graphics => {
  graphics.clear();
  graphics.setFillStyle({ color: 0x4cc9f0 });
  graphics.circle(0, 0, 36);
  graphics.fill();
};

const InteractiveExample = () => {
  const pixiRef = useRef(null);
  const animateRef = useRef(null);
  const [background, setBackground] = useState('#1e293b');
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(true);

  return (
    <Flex vertical gap={12}>
      <Space wrap>
        <Segmented
          value={background}
          onChange={setBackground}
          options={[
            { label: '深色', value: '#1e293b' },
            { label: '蓝色', value: '#1099bb' },
            { label: '暖色', value: '#f97316' }
          ]}
        />
        <ColorPicker value={background} onChange={color => setBackground(color.toHexString())} showText />
        <Segmented
          value={speed}
          onChange={setSpeed}
          options={[
            { label: '正常', value: 1 },
            { label: '加速', value: 3 }
          ]}
        />
        <Button
          onClick={() => {
            if (playing) {
              animateRef.current?.pause();
            } else {
              animateRef.current?.play();
            }
            setPlaying(prev => !prev);
          }}
        >
          {playing ? '暂停旋转' : '继续旋转'}
        </Button>
        <Button onClick={() => animateRef.current?.restart()}>重新旋转</Button>
        <Button
          onClick={() => {
            const app = pixiRef.current?.getApplication();
            if (app) {
              app.renderer.resize(360, 280);
            }
          }}
        >
          固定 360 × 280
        </Button>
      </Space>
      <Pixi ref={pixiRef} options={{ background, antialias: true }} className="pixi-demo">
        {/* 动画参数透传 animejs：对象值属性为补间配置，其余属性直接透传给 pixiContainer */}
        <Animate ref={animateRef} x={180} y={140} rotation={{ by: 360 }} duration={3000} ease="linear" loop speed={speed}>
          <pixiGraphics draw={drawStar} />
        </Animate>
        <Animate x={360} y={140} scale={{ to: 1.4 }} duration={900} ease="inOutQuad" loop alternate>
          <pixiGraphics draw={drawCircle} />
        </Animate>
      </Pixi>
    </Flex>
  );
};

render(<InteractiveExample />);
