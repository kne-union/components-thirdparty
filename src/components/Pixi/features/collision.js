// 非物理碰撞扩展：AABB / 圆形 / 像素碰撞、射线与空间分区（空间哈希、四叉树）
export const name = 'collision';

const normalizeBounds = bounds => {
  if (!bounds) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  if (typeof bounds.minX === 'number' && typeof bounds.maxX === 'number') {
    return { x: bounds.minX, y: bounds.minY, width: bounds.maxX - bounds.minX, height: bounds.maxY - bounds.minY };
  }
  if (typeof bounds.left === 'number' && typeof bounds.right === 'number') {
    return { x: bounds.left, y: bounds.top, width: bounds.right - bounds.left, height: bounds.bottom - bounds.top };
  }
  return { x: bounds.x ?? 0, y: bounds.y ?? 0, width: bounds.width ?? 0, height: bounds.height ?? 0 };
};

const rectRect = (a, b) => {
  const ra = normalizeBounds(a);
  const rb = normalizeBounds(b);
  return ra.x < rb.x + rb.width && ra.x + ra.width > rb.x && ra.y < rb.y + rb.height && ra.y + ra.height > rb.y;
};

const pointInRect = (point, rect) => {
  const r = normalizeBounds(rect);
  return point.x >= r.x && point.x <= r.x + r.width && point.y >= r.y && point.y <= r.y + r.height;
};

const pointInCircle = (point, circle) => Math.hypot(point.x - circle.x, point.y - circle.y) <= circle.radius;

const circleCircle = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) <= (a.radius || 0) + (b.radius || 0);

const circleRect = (circle, rect) => {
  const r = normalizeBounds(rect);
  const closestX = Math.min(Math.max(circle.x, r.x), r.x + r.width);
  const closestY = Math.min(Math.max(circle.y, r.y), r.y + r.height);
  return Math.hypot(circle.x - closestX, circle.y - closestY) <= (circle.radius || 0);
};

const rayAabb = (origin, direction, rect, maxDistance = Infinity) => {
  const r = normalizeBounds(rect);
  const dx = direction.x;
  const dy = direction.y;
  const length = Math.hypot(dx, dy);
  if (!length) {
    return null;
  }
  const ndx = dx / length;
  const ndy = dy / length;
  let tMin = -Infinity;
  let tMax = Infinity;
  let normalAxis = 0;
  let normalSign = 0;
  const axes = [
    { origin: origin.x, dir: ndx, min: r.x, max: r.x + r.width },
    { origin: origin.y, dir: ndy, min: r.y, max: r.y + r.height }
  ];
  for (let index = 0; index < axes.length; index += 1) {
    const axis = axes[index];
    if (Math.abs(axis.dir) < 1e-9) {
      if (axis.origin < axis.min || axis.origin > axis.max) {
        return null;
      }
      continue;
    }
    let t1 = (axis.min - axis.origin) / axis.dir;
    let t2 = (axis.max - axis.origin) / axis.dir;
    if (t1 > t2) {
      const temp = t1;
      t1 = t2;
      t2 = temp;
    }
    if (t1 > tMin) {
      tMin = t1;
      normalAxis = index;
      normalSign = axis.dir > 0 ? -1 : 1;
    }
    if (t2 < tMax) {
      tMax = t2;
    }
    if (tMin > tMax) {
      return null;
    }
  }
  if (tMax < 0 || tMin > maxDistance) {
    return null;
  }
  const distance = tMin < 0 ? 0 : tMin;
  const normal = normalAxis === 0 ? { x: normalSign, y: 0 } : { x: 0, y: normalSign };
  return {
    distance,
    point: { x: origin.x + ndx * distance, y: origin.y + ndy * distance },
    normal
  };
};

const maskCache = new WeakMap();

/** 从纹理生成像素透明度掩码；受浏览器跨域画布限制，失败返回 null */
const createPixelMask = (texture, options = {}) => {
  if (!texture || typeof document === 'undefined') {
    return null;
  }
  if (maskCache.has(texture)) {
    return maskCache.get(texture);
  }
  try {
    const source = texture.source?.resource || texture.baseTexture?.resource || texture.source;
    const image = source?.data || source?.image || source?.resource || source;
    const width = texture.source?.width || texture.baseTexture?.width || image?.naturalWidth || image?.width;
    const height = texture.source?.height || texture.baseTexture?.height || image?.naturalHeight || image?.height;
    if (!image || !width || !height) {
      maskCache.set(texture, null);
      return null;
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) {
      maskCache.set(texture, null);
      return null;
    }
    context.drawImage(image, 0, 0, width, height);
    const data = context.getImageData(0, 0, width, height).data;
    const frame = texture.frame || { x: 0, y: 0, width, height };
    const mask = {
      width,
      height,
      data,
      frame,
      threshold: Number.isFinite(options.alphaThreshold) ? options.alphaThreshold : 1
    };
    maskCache.set(texture, mask);
    return mask;
  } catch (error) {
    maskCache.set(texture, null);
    return null;
  }
};

const sampleMask = (mask, u, v) => {
  if (!mask || u < 0 || v < 0 || u > 1 || v > 1) {
    return false;
  }
  const { frame, width, height, data, threshold } = mask;
  const px = Math.min(width - 1, Math.max(0, Math.floor(frame.x + u * frame.width)));
  const py = Math.min(height - 1, Math.max(0, Math.floor(frame.y + v * frame.height)));
  return data[(py * width + px) * 4 + 3] >= threshold;
};

const getLocalUV = (sprite, worldX, worldY) => {
  const transform = sprite.worldTransform;
  let localX = worldX;
  let localY = worldY;
  if (transform && typeof transform.applyInverse === 'function') {
    const local = transform.applyInverse({ x: worldX, y: worldY });
    localX = local.x;
    localY = local.y;
  }
  let bounds = null;
  if (typeof sprite.getLocalBounds === 'function') {
    bounds = normalizeBounds(sprite.getLocalBounds());
  } else {
    bounds = normalizeBounds({ x: 0, y: 0, width: sprite.width ?? 0, height: sprite.height ?? 0 });
  }
  if (!bounds.width || !bounds.height) {
    return null;
  }
  return {
    u: (localX - bounds.x) / bounds.width,
    v: (localY - bounds.y) / bounds.height
  };
};

/** 像素级碰撞检测：先做包围盒相交，再按步长采样双方纹理透明度；纹理不可读时退化为包围盒相交 */
const pixelHitTest = (spriteA, spriteB, options = {}) => {
  if (!spriteA || !spriteB) {
    return false;
  }
  const boundsA = normalizeBounds(spriteA.getBounds?.() || spriteA);
  const boundsB = normalizeBounds(spriteB.getBounds?.() || spriteB);
  const left = Math.max(boundsA.x, boundsB.x);
  const right = Math.min(boundsA.x + boundsA.width, boundsB.x + boundsB.width);
  const top = Math.max(boundsA.y, boundsB.y);
  const bottom = Math.min(boundsA.y + boundsA.height, boundsB.y + boundsB.height);
  if (left > right || top > bottom) {
    return false;
  }
  const maskA = createPixelMask(spriteA.texture, options);
  const maskB = createPixelMask(spriteB.texture, options);
  if (!maskA || !maskB) {
    return true;
  }
  const step = Number.isFinite(options.step) && options.step > 0 ? options.step : 2;
  for (let y = top; y <= bottom; y += step) {
    for (let x = left; x <= right; x += step) {
      const uvA = getLocalUV(spriteA, x, y);
      if (!uvA || !sampleMask(maskA, uvA.u, uvA.v)) {
        continue;
      }
      const uvB = getLocalUV(spriteB, x, y);
      if (!uvB || !sampleMask(maskB, uvB.u, uvB.v)) {
        continue;
      }
      return true;
    }
  }
  return false;
};

/** 空间哈希网格：适合大量尺寸接近的物体做邻近查询 */
const createSpatialHash = (options = {}) => {
  const cellSize = Number.isFinite(options.cellSize) && options.cellSize > 0 ? options.cellSize : 64;
  const itemBounds = new Map();
  const cells = new Map();
  const keyOf = (cx, cy) => `${cx},${cy}`;

  const getCellsForBounds = bounds => {
    const rect = normalizeBounds(bounds);
    const minX = Math.floor(rect.x / cellSize);
    const maxX = Math.floor((rect.x + rect.width) / cellSize);
    const minY = Math.floor(rect.y / cellSize);
    const maxY = Math.floor((rect.y + rect.height) / cellSize);
    const keys = [];
    for (let cx = minX; cx <= maxX; cx += 1) {
      for (let cy = minY; cy <= maxY; cy += 1) {
        keys.push(keyOf(cx, cy));
      }
    }
    return keys;
  };

  const removeFromCells = (item, bounds) => {
    const rect = normalizeBounds(bounds);
    getCellsForBounds(rect).forEach(key => {
      const bucket = cells.get(key);
      if (bucket) {
        bucket.delete(item);
        if (bucket.size === 0) {
          cells.delete(key);
        }
      }
    });
  };

  const addToCells = (item, bounds) => {
    const rect = normalizeBounds(bounds);
    getCellsForBounds(rect).forEach(key => {
      if (!cells.has(key)) {
        cells.set(key, new Set());
      }
      cells.get(key).add(item);
    });
  };

  const remove = item => {
    const existing = itemBounds.get(item);
    if (!existing) {
      return;
    }
    removeFromCells(item, existing);
    itemBounds.delete(item);
  };

  const insert = (item, bounds) => {
    remove(item);
    const rect = normalizeBounds(bounds);
    itemBounds.set(item, rect);
    addToCells(item, rect);
  };

  const update = (item, bounds) => insert(item, bounds);

  const query = (bounds, out = []) => {
    const rect = normalizeBounds(bounds);
    const seen = new Set();
    getCellsForBounds(rect).forEach(key => {
      const bucket = cells.get(key);
      if (!bucket) {
        return;
      }
      bucket.forEach(item => {
        if (seen.has(item)) {
          return;
        }
        seen.add(item);
        if (rectRect(itemBounds.get(item), rect)) {
          out.push(item);
        }
      });
    });
    return out;
  };

  const queryPoint = (x, y, out = []) => {
    const bucket = cells.get(keyOf(Math.floor(x / cellSize), Math.floor(y / cellSize)));
    if (!bucket) {
      return out;
    }
    bucket.forEach(item => {
      if (pointInRect({ x, y }, itemBounds.get(item))) {
        out.push(item);
      }
    });
    return out;
  };

  const queryRect = (x, y, width, height, out) => query({ x, y, width, height }, out);

  return {
    cellSize,
    insert,
    update,
    remove,
    query,
    queryPoint,
    queryRect,
    clear() {
      itemBounds.clear();
      cells.clear();
    },
    get size() {
      return itemBounds.size;
    }
  };
};

/** 四叉树：适合分布不均的大范围场景做区域查询 */
const createQuadtree = (options = {}) => {
  const rootBounds = {
    x: Number.isFinite(options.x) ? options.x : -1e6,
    y: Number.isFinite(options.y) ? options.y : -1e6,
    width: Number.isFinite(options.width) && options.width > 0 ? options.width : 2e6,
    height: Number.isFinite(options.height) && options.height > 0 ? options.height : 2e6
  };
  const maxObjects = Number.isFinite(options.maxObjects) ? options.maxObjects : 8;
  const maxDepth = Number.isFinite(options.maxDepth) ? options.maxDepth : 5;

  const createNode = (bounds, depth) => ({
    bounds,
    depth,
    items: [],
    children: null
  });

  const split = node => {
    const halfWidth = node.bounds.width / 2;
    const halfHeight = node.bounds.height / 2;
    const { x, y } = node.bounds;
    node.children = [
      createNode({ x, y, width: halfWidth, height: halfHeight }, node.depth + 1),
      createNode({ x: x + halfWidth, y, width: halfWidth, height: halfHeight }, node.depth + 1),
      createNode({ x, y: y + halfHeight, width: halfWidth, height: halfHeight }, node.depth + 1),
      createNode({ x: x + halfWidth, y: y + halfHeight, width: halfWidth, height: halfHeight }, node.depth + 1)
    ];
  };

  const getChildIndex = (node, itemBounds) => {
    const midX = node.bounds.x + node.bounds.width / 2;
    const midY = node.bounds.y + node.bounds.height / 2;
    const fitsTop = itemBounds.y + itemBounds.height <= midY;
    const fitsBottom = itemBounds.y >= midY;
    const fitsLeft = itemBounds.x + itemBounds.width <= midX;
    const fitsRight = itemBounds.x >= midX;
    if (fitsLeft && fitsTop) {
      return 0;
    }
    if (fitsRight && fitsTop) {
      return 1;
    }
    if (fitsLeft && fitsBottom) {
      return 2;
    }
    if (fitsRight && fitsBottom) {
      return 3;
    }
    return -1;
  };

  let root = createNode(rootBounds, 0);

  const insertNode = (node, item, itemBounds) => {
    if (node.children) {
      const index = getChildIndex(node, itemBounds);
      if (index >= 0) {
        insertNode(node.children[index], item, itemBounds);
        return;
      }
      node.items.push({ item, bounds: itemBounds });
      return;
    }
    node.items.push({ item, bounds: itemBounds });
    if (node.items.length > maxObjects && node.depth < maxDepth) {
      split(node);
      const remaining = [];
      node.items.forEach(entry => {
        const index = getChildIndex(node, entry.bounds);
        if (index >= 0) {
          insertNode(node.children[index], entry.item, entry.bounds);
        } else {
          remaining.push(entry);
        }
      });
      node.items = remaining;
    }
  };

  const queryNode = (node, rect, out, seen) => {
    if (!rectRect(node.bounds, rect)) {
      return;
    }
    node.items.forEach(entry => {
      if (seen.has(entry.item)) {
        return;
      }
      seen.add(entry.item);
      if (rectRect(entry.bounds, rect)) {
        out.push(entry.item);
      }
    });
    if (node.children) {
      node.children.forEach(child => queryNode(child, rect, out, seen));
    }
  };

  const insert = (item, bounds) => insertNode(root, item, normalizeBounds(bounds));

  const query = (bounds, out = []) => {
    const rect = normalizeBounds(bounds);
    queryNode(root, rect, out, new Set());
    return out;
  };

  return {
    insert,
    query,
    queryRect: (x, y, width, height, out) => query({ x, y, width, height }, out),
    clear() {
      root = createNode(rootBounds, 0);
    }
  };
};

export const create = () => ({
  normalizeBounds,
  rectRect,
  pointInRect,
  pointInCircle,
  circleCircle,
  circleRect,
  rayAabb,
  createPixelMask,
  pixelHitTest,
  createSpatialHash,
  createQuadtree,
  destroy() {}
});
