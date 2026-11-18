import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import type { Mood } from '../../core/types';
import { sceneArt, sceneForMood } from '../art';
import { colors, night, radius, terrace } from '../theme';
import { SpeechBubble } from './SpeechBubble';

type SceneName = keyof typeof sceneArt;
type SceneVariant = 'home' | 'welcome' | 'strip' | 'break' | 'result';
// The break is presented in an iOS page sheet below the system status area.
const breakInset = 64;
const frames = {
  home: { artHeight: 520, height: 506, crop: 0.66, mascotTop: 252, bubbleBottom: 236, ledge: 410 },
  welcome: { artHeight: 560, height: 536, crop: 0.12, mascotTop: 293, bubbleBottom: 258, ledge: 453 },
  strip: { artHeight: 214, height: 186, crop: 0.73, mascotTop: 80, bubbleBottom: 0, ledge: 176 },
  break: { artHeight: 500, height: 476 - breakInset, crop: 0.66, mascotTop: 266 - breakInset, bubbleBottom: 250 - breakInset, ledge: 400 - breakInset },
  result: { artHeight: 520, height: 506, crop: 0.66, mascotTop: 252, bubbleBottom: 236, ledge: 410 },
} as const;
const homeTop: Record<Mood, number> = { happy: 252, ok: 252, tired: 248, rotting: 246, yogurt: 212 };
const fade: Record<SceneName, string> = { day: terrace.dayFade, tired: terrace.duskFade, night: terrace.nightFade, yogurt: terrace.nightFade };

function Artwork({ name, height, crop, onLoad }: { name: SceneName; height: number; crop: number; onLoad(): void }) {
  const { width } = useWindowDimensions();
  const imageWidth = Math.max(width, height / 1.5);
  const imageHeight = imageWidth * 1.5;
  return (
    <>
      <Image source={sceneArt[name]} accessible={false} fadeDuration={0} onLoad={onLoad} resizeMode="cover"
        style={{ position: 'absolute', width: imageWidth, height: imageHeight, start: (width - imageWidth) / 2, top: (height - imageHeight) * crop }} />
      <Svg width="100%" height={170} style={styles.fade}>
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset={0} stopColor={fade[name]} stopOpacity={0.94} />
            <Stop offset={0.58} stopColor={fade[name]} stopOpacity={0.8} />
            <Stop offset={1} stopColor={fade[name]} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#sky)" />
      </Svg>
    </>
  );
}

function Backdrop({ name, height, crop, top }: { name: SceneName; height: number; crop: number; top: number }) {
  const reduced = useReducedMotion();
  const [base, setBase] = useState(name);
  const [loaded, setLoaded] = useState<SceneName | null>(null);
  const [alpha] = useState(() => new Animated.Value(0));
  const transitioning = name !== base && name === loaded;
  useEffect(() => {
    alpha.setValue(0);
    if (!transitioning) return;
    const animation = Animated.timing(alpha, {
      toValue: 1, duration: reduced ? 250 : 500,
      easing: reduced ? Easing.linear : Easing.out(Easing.cubic), useNativeDriver: true,
    });
    animation.start(({ finished }) => { if (finished) setBase(name); });
    return () => animation.stop();
  }, [alpha, name, reduced, transitioning]);

  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[styles.artwork, { height, top, backgroundColor: fade[base] }]}>
      {(name === base ? [base] : [base, name]).map((layer) => (
        <Animated.View key={layer} style={[StyleSheet.absoluteFill, {
          opacity: layer === base ? 1 : transitioning ? alpha : 0, backgroundColor: fade[layer],
        }]}>
          <Artwork name={layer} height={height} crop={crop} onLoad={() => setLoaded(layer)} />
        </Animated.View>
      ))}
    </View>
  );
}

export function Scene({ mood, variant = 'home', bubble, bubbleActions, header, footer, children }: {
  mood: Mood; variant?: SceneVariant; bubble?: string; bubbleActions?: ReactNode; header?: ReactNode; footer?: ReactNode; children?: ReactNode;
}) {
  const large = useWindowDimensions().fontScale > 1.3;
  const insets = useSafeAreaInsets();
  const frame = frames[variant];
  const asset = sceneForMood[mood];
  const mascotTop = variant === 'home' ? homeTop[mood] : frame.mascotTop;
  const dark = asset === 'night' || asset === 'yogurt';
  const flowBubble = large || !!bubbleActions;
  const headerView = header && <View style={{ paddingTop: insets.top + 2 }}>{header}</View>;

  return (
    <>
      {large && header && <View style={{ backgroundColor: fade[asset] }}>{headerView}</View>}
      <View style={{ minHeight: frame.height, backgroundColor: dark ? night.bg : colors.bg }}>
        <Backdrop name={asset} height={frame.artHeight} crop={frame.crop} top={variant === 'break' ? -breakInset : 0} />
        <View style={{ height: footer || (flowBubble && bubble) ? frame.ledge : frame.height }} pointerEvents="box-none">
          {!large && headerView}
          {variant !== 'strip' && children &&
            <View pointerEvents="none" style={[styles.mascotShadow, { top: frame.ledge - 12 }]} />}
          {children && <View style={[styles.mascot, { top: mascotTop }]}>{children}</View>}
          {!!bubble && !flowBubble && (
            <View style={[styles.bubble, {
              bottom: (footer ? frame.ledge : frame.height) - frame.bubbleBottom - (mascotTop - frame.mascotTop),
            }]}>
              <SpeechBubble text={bubble} />
            </View>
          )}
        </View>
        {!!bubble && flowBubble && (
          <View style={[styles.flowBubble, bubbleActions ? { marginTop: 22 } : undefined]}>
            <SpeechBubble text={bubble} tail={bubbleActions ? 'top' : false}>{bubbleActions}</SpeechBubble>
          </View>
        )}
        {footer}
      </View>
    </>
  );
}

export const sheetStyle = { borderTopStartRadius: radius.sheet, borderTopEndRadius: radius.sheet, backgroundColor: colors.bg } as const;

const styles = StyleSheet.create({
  artwork: { position: 'absolute', start: 0, end: 0, overflow: 'hidden' },
  fade: { position: 'absolute', top: 0, start: 0 },
  mascot: { position: 'absolute', alignSelf: 'center' },
  mascotShadow: { position: 'absolute', alignSelf: 'center', width: 138, height: 15, borderRadius: radius.pill, backgroundColor: terrace.shadow },
  bubble: { position: 'absolute', alignSelf: 'center', maxWidth: 220 },
  flowBubble: { alignSelf: 'center', maxWidth: '92%', marginTop: 10, marginBottom: 6 },
});
