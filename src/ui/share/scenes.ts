// scenes.ts — story backgrounds per mood (D-062). top/bottom = Instagram's colors while the image loads.
import type { SceneName } from '../../core/share/card';

export const SCENES: Record<SceneName, { image: number; top: string; bottom: string }> = {
  day: { image: require('../../../assets/share/scene-day.png'), top: '#93CEFC', bottom: '#F6E7DE' },
  tired: { image: require('../../../assets/share/scene-tired.png'), top: '#909AC3', bottom: '#E0B19F' },
  night: { image: require('../../../assets/share/scene-night.png'), top: '#111E40', bottom: '#5B6B96' },
  yogurt: { image: require('../../../assets/share/scene-yogurt.png'), top: '#050C1B', bottom: '#4F618F' },
};
