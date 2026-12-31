const { default: Pixi } = _Pixi;

const drawRect = graphics => {
  graphics.clear();
  graphics.setFillStyle({ color: 0xff6b6b });
  graphics.roundRect(0, 0, 120, 80, 12);
  graphics.fill();
};

const drawCircle = graphics => {
  graphics.clear();
  graphics.setFillStyle({ color: 0xffd93d });
  graphics.circle(0, 0, 40);
  graphics.fill();
};

const BaseExample = () => {
  // <pixi*> 标签由 @pixi/react 的 extend 注册，首字母小写、无需 import
  return (
    <Pixi options={{ background: '#1099bb' }} height={280}>
      <pixiContainer x={80} y={80}>
        <pixiGraphics draw={drawRect} />
        <pixiText text="PixiJS" x={12} y={28} style={{ fill: 0xffffff, fontSize: 20, fontWeight: 'bold' }} />
      </pixiContainer>
      <pixiContainer x={280} y={120}>
        <pixiGraphics draw={drawCircle} />
      </pixiContainer>
    </Pixi>
  );
};

render(<BaseExample />);
