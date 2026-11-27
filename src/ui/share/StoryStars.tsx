import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../theme';

const STAR = 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z';

export function StoryStars({ stars, size = 12 }: { stars: 1 | 2 | 3; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[0, 1, 2].map((i) => (
        <Svg key={i} width={size} height={size} viewBox="0 0 24 24" testID={i < stars ? 'star-on' : 'star-off'}>
          <Path d={STAR} fill={i < stars ? colors.blue : 'none'} stroke={colors.blue} strokeWidth={2} strokeLinejoin="round" />
        </Svg>
      ))}
    </View>
  );
}
