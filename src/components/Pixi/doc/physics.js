const { default: Pixi, usePhysics, useTick } = _Pixi;
const { Button, Flex, Segmented, Space, Typography } = antd;
const { useCallback, useEffect, useRef, useState } = React;

const { Text } = Typography;

const STAGE_WIDTH = 640;
const STAGE_HEIGHT = 360;
const COLORS = ['#38bdf8', '#fb7185', '#fbbf24', '#34d399', '#a78bfa', '#f472b6'];

// 初始场景：静态地面/左右墙 + 5 个从上方掉落的多边形
const createInitialEntities = () => {
  const statics = [
    {
      id: 'ground',
      shape: 'rectangle',
      x: STAGE_WIDTH / 2,
      y: STAGE_HEIGHT - 12,
      width: STAGE_WIDTH,
      height: 24,
      isStatic: true,
      color: '#334155'
    },
    { id: 'wall-left', shape: 'rectangle', x: 8, y: STAGE_HEIGHT / 2, width: 16, height: STAGE_HEIGHT, isStatic: true, color: '#334155' },
    {
      id: 'wall-right',
      shape: 'rectangle',
      x: STAGE_WIDTH - 8,
      y: STAGE_HEIGHT / 2,
      width: 16,
      height: STAGE_HEIGHT,
      isStatic: true,
      color: '#334155'
    }
  ];
  const dynamic = [0, 1, 2, 3, 4].map(index => {
    const size = 18 + (index % 3) * 6;
    return {
      id: `init-${index}`,
      shape: index % 2 === 0 ? 'rectangle' : 'circle',
      x: 150 + index * 85,
      y: 60 + (index % 2) * 55,
      width: size * 2,
      height: size * 2,
      radius: size,
      angle: (index - 2) * 0.18,
      color: COLORS[index % COLORS.length]
    };
  });
  return [...statics, ...dynamic];
};

const PhysicsScene = ({ onCountChange }) => {
  const physics = usePhysics();
  const [entities, setEntities] = useState(createInitialEntities);
  const entitiesRef = useRef(entities);
  entitiesRef.current = entities;
  const bodiesRef = useRef(new Map());
  const spritesRef = useRef(new Map());
  const nextIdRef = useRef(1);

  // 挂载时把所有实体加入物理世界，卸载时移除（切换引擎或重置场景都会触发）
  useEffect(() => {
    if (!physics) {
      return undefined;
    }
    const bodies = new Map();
    entitiesRef.current.forEach(entity => {
      const body = physics.addBody({
        shape: entity.shape,
        x: entity.x,
        y: entity.y,
        width: entity.width,
        height: entity.height,
        radius: entity.radius,
        angle: entity.angle,
        isStatic: entity.isStatic,
        restitution: 0.55,
        friction: 0.4
      });
      if (body) {
        bodies.set(entity.id, body);
      }
    });
    bodiesRef.current = bodies;
    onCountChange?.(bodies.size);
    return () => {
      bodies.forEach(body => physics.removeBody(body));
      bodiesRef.current = new Map();
    };
  }, [physics, onCountChange]);

  // 每帧把刚体位姿同步到 Pixi 显示对象（组件内部已按固定步长自动推进物理世界）
  const tickRef = useRef(null);
  tickRef.current = () => {
    bodiesRef.current.forEach((body, id) => {
      const sprite = spritesRef.current.get(id);
      if (!sprite) {
        return;
      }
      const state = physics.getBodyState(body);
      sprite.position.set(state.x, state.y);
      sprite.rotation = state.angle;
    });
  };
  const onTick = useCallback(() => {
    tickRef.current?.();
  }, []);
  useTick(onTick);

  const spawnAt = (x, y) => {
    if (!physics) {
      return;
    }
    const sequence = nextIdRef.current + 1;
    const id = `spawn-${sequence}`;
    const shape = sequence % 2 === 0 ? 'circle' : 'rectangle';
    const size = 16 + Math.random() * 14;
    const spawnX = Math.min(Math.max(x, 40), STAGE_WIDTH - 40);
    const spawnY = Math.min(Math.max(y, 40), STAGE_HEIGHT - 60);
    // 新刚体若与现有刚体重叠（包括快速连续点击同一点），Rapier 的软接触解算会长时间保持穿插状态，
    // 因此投放前按刚体当前位姿做一次重叠检测，重叠时直接忽略本次点击
    const clearance = shape === 'circle' ? size : Math.hypot(size, size);
    const entityMap = new Map(entitiesRef.current.map(item => [item.id, item]));
    let blocked = false;
    bodiesRef.current.forEach((body, bodyId) => {
      if (blocked) {
        return;
      }
      const entity = entityMap.get(bodyId);
      if (!entity) {
        return;
      }
      const state = physics.getBodyState(body);
      const dx = spawnX - state.x;
      const dy = spawnY - state.y;
      const cos = Math.cos(-state.angle);
      const sin = Math.sin(-state.angle);
      const localX = dx * cos - dy * sin;
      const localY = dx * sin + dy * cos;
      const margin = 4;
      if (entity.shape === 'circle') {
        blocked = Math.hypot(localX, localY) < entity.radius + clearance + margin;
      } else {
        blocked = Math.abs(localX) < entity.width / 2 + clearance + margin && Math.abs(localY) < entity.height / 2 + clearance + margin;
      }
    });
    if (blocked) {
      return;
    }
    nextIdRef.current = sequence;
    const entity = {
      id,
      shape,
      x: spawnX,
      y: spawnY,
      width: size * 2,
      height: size * 2,
      radius: size,
      color: COLORS[sequence % COLORS.length]
    };
    const body = physics.addBody({
      shape,
      x: entity.x,
      y: entity.y,
      width: entity.width,
      height: entity.height,
      radius: entity.radius,
      restitution: 0.55,
      friction: 0.4
    });
    if (!body) {
      return;
    }
    bodiesRef.current.set(id, body);
    setEntities(prev => [...prev, entity]);
    onCountChange?.(bodiesRef.current.size);
  };

  return (
    <pixiContainer>
      {/* 背景层：点击空白处按坐标投放新的箱子或小球 */}
      <pixiGraphics
        draw={graphics => {
          graphics.clear();
          graphics.rect(0, 0, STAGE_WIDTH, STAGE_HEIGHT).fill('#111c33');
        }}
        eventMode="static"
        onPointerDown={event => spawnAt(event.global.x, event.global.y)}
      />
      {entities.map(entity => (
        <pixiGraphics
          key={entity.id}
          ref={element => {
            if (element) {
              spritesRef.current.set(entity.id, element);
            } else {
              spritesRef.current.delete(entity.id);
            }
          }}
          draw={graphics => {
            graphics.clear();
            if (entity.shape === 'circle') {
              graphics.circle(0, 0, entity.radius).fill(entity.color);
            } else {
              graphics.roundRect(-entity.width / 2, -entity.height / 2, entity.width, entity.height, 4).fill(entity.color);
            }
          }}
          x={entity.x}
          y={entity.y}
          eventMode="static"
          onPointerDown={event => event.stopPropagation()}
        />
      ))}
    </pixiContainer>
  );
};

const PhysicsExample = () => {
  const [engine, setEngine] = useState('matter');
  const [resetKey, setResetKey] = useState(0);
  const [status, setStatus] = useState('loading');
  const [count, setCount] = useState(0);

  const statusText =
    status === 'loading'
      ? `正在按需懒加载 ${engine} 物理引擎…`
      : status === 'error'
        ? '物理引擎加载失败，请点击重试'
        : `当前引擎：${engine} · 刚体数：${count} · 点击画布空白处可投放新物体`;

  return (
    <Flex vertical gap={12}>
      <Space wrap>
        <Segmented
          value={engine}
          onChange={value => {
            setStatus('loading');
            setCount(0);
            setEngine(value);
          }}
          options={[
            { label: 'Matter.js（纯 JS）', value: 'matter' },
            { label: 'Rapier（Rust + WASM）', value: 'rapier' }
          ]}
        />
        <Button onClick={() => setResetKey(value => value + 1)}>重置场景</Button>
        <Text type="secondary">{statusText}</Text>
      </Space>
      <Pixi
        physics={engine}
        physicsOptions={{ gravity: { x: 0, y: 980 }, fixedStep: 1 / 60, maxSubSteps: 4 }}
        options={{ background: '#0f172a', antialias: true }}
        width={STAGE_WIDTH}
        height={STAGE_HEIGHT}
        onPhysicsReady={() => setStatus('ready')}
        onPhysicsError={() => setStatus('error')}
      >
        <PhysicsScene key={`${engine}-${resetKey}`} onCountChange={setCount} />
      </Pixi>
    </Flex>
  );
};

render(<PhysicsExample />);
