// @pixi/sound 按需懒加载，模块级缓存保证整个应用只加载一次；失败后清空缓存以便重试
let soundModulePromise = null;

export const loadSound = () => {
  if (!soundModulePromise) {
    soundModulePromise = import('@pixi/sound').catch(error => {
      soundModulePromise = null;
      throw error;
    });
  }
  return soundModulePromise;
};
