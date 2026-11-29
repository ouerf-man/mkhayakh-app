// StorySticker.tsx — the movable card of the «نهارك» story (D-068, spec §2.3). Transparent around the card.
import { Image, Text, View } from 'react-native';
import { copy } from '../../core/copy';
import type { StoryCard, StoryChip } from '../../core/share/card';
import { Mascot } from '../mascot/Mascot';
import { colors, fonts, moodColors } from '../theme';
import { StoryStars } from './StoryStars';

export const STICKER_WIDTH = 264;
const MASCOT = 168;
const OVERLAP = 92;

function Chip({ chip, fill }: { chip: StoryChip; fill: string }) {
  const bg = chip.kind === 'minutes' ? fill : chip.kind === 'streak' ? colors.sun : colors.blueSoft;
  const fg = chip.kind === 'puzzle' ? colors.blue : colors.ink;
  return (
    <View style={{ backgroundColor: bg, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 16, color: fg }}>{chip.text}</Text>
      {chip.kind === 'puzzle' && <StoryStars stars={chip.stars} size={11} />}
    </View>
  );
}

/** Darija writes waw (and) as its own word; a no-break space keeps it on the line of the word it joins. */
const WAW = String.fromCharCode(0x648);
const LONE_WAW = new RegExp(`(^|[\\s\u00AB])${WAW} `, 'g');
export function keepWawWithNext(text: string): string {
  return text.replace(LONE_WAW, `$1${WAW}\u00A0`);
}

export function StorySticker({ card, rtl }: { card: StoryCard; rtl: boolean }) {
  const mc = moodColors[card.mood];
  const dir = rtl ? 'rtl' : 'ltr';
  // Own layout direction: rows follow `dir` whatever I18nManager says (no 'row-reverse', which
  // flipped RTL twice because the darija app already runs RTL).
  return (
    <View testID="story-sticker" collapsable={false} style={{ direction: dir, width: STICKER_WIDTH, paddingTop: OVERLAP, backgroundColor: 'transparent' }}>
      <View style={{ backgroundColor: colors.bg, borderRadius: 28, paddingTop: MASCOT - OVERLAP + 8, paddingHorizontal: 18, paddingBottom: 12, alignItems: 'center' }}>
        {/* Centre-aligned: baseline alignment let the HP pill hang below the mood name. The name keeps Baloo's native line height (a set one clips the shadda on iOS). */}
        <View testID="story-head" style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 10, rowGap: 4 }}>
          <Text style={{ fontFamily: fonts.display, fontSize: 22, color: mc.stroke, writingDirection: dir }}>{card.moodName}</Text>
          {/* Baloo sits high in its line box: lift the pill 2pt (text stays put) so it centres on the glyphs. */}
          <View style={{ backgroundColor: mc.fill, borderRadius: 12, paddingHorizontal: 10, height: 32, justifyContent: 'center', transform: [{ translateY: -2 }] }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 32, color: colors.ink, transform: [{ translateY: 2 }] }}>{`${card.hp} HP`}</Text>
          </View>
        </View>
        {/* Balanced breaks so a long line doesn't leave one word alone on the last line. */}
        <Text lineBreakStrategyIOS="standard" textBreakStrategy="balanced" style={{ fontFamily: fonts.bodySemi, fontSize: 18, lineHeight: 28, color: colors.ink, textAlign: 'center', marginTop: 6, marginBottom: 12, writingDirection: dir }}>{keepWawWithNext(card.quotedLine)}</Text>
        {card.chips.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
            {card.chips.map((chip) => <Chip key={chip.kind} chip={chip} fill={mc.fill} />)}
          </View>
        )}
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, lineHeight: 20, color: colors.blue, marginTop: 10, writingDirection: dir }}>{card.ask}</Text>
        <View style={{ alignSelf: 'stretch', borderTopWidth: 1, borderTopColor: colors.border, marginTop: 10, paddingTop: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Image source={require('../../../store/logo/png/app-icon-128.png')} style={{ width: 26, height: 26, borderRadius: 7 }} />
          {/* lineHeight 26 (= icon height): 18 clipped Baloo's ascenders, so «h» and «k» read as «n». */}
          <Text style={{ fontFamily: fonts.display, fontSize: 16, lineHeight: 26, color: colors.blue }}>{copy.appName}</Text>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 11, lineHeight: 26, color: colors.ink2, writingDirection: dir }}>{card.stores}</Text>
        </View>
      </View>
      <View style={{ position: 'absolute', top: 0, alignSelf: 'center', zIndex: 1 }} pointerEvents="none">
        <Mascot mood={card.mood} size={MASCOT} accessibilityLabel="" still />
      </View>
    </View>
  );
}
