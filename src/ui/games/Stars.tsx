import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { copy } from '../../core/copy';
import { fill } from '../../core/copy/copy';
import { colors } from '../theme';

const STAR = 'M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21.1l1.4-7L2 9.3l7-.8z';

/** 1–3 «مخاخ الحومة» stars (D-048), read out as one label. */
export function Stars({ n, size = 40 }: { n: number; size?: number }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={fill(copy.hood.stars, { n })} style={{ flexDirection: 'row', justifyContent: 'center', gap: size / 8 }}>
      {[1, 2, 3].map((i) => (
        <Svg key={i} width={size} height={size} viewBox="0 0 24 24">
          <Path d={STAR} fill={i <= n ? colors.sun : colors.border} stroke={i <= n ? '#C98A10' : colors.border} strokeWidth={1.2} strokeLinejoin="round" />
        </Svg>
      ))}
    </View>
  );
}

/** Plain-text stars for the share message. */
export const starText = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);
