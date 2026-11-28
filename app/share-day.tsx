// share-day.tsx — «نهارك»: preview today's story, open Instagram Stories or the share sheet (D-068).
import { Asset } from 'expo-asset';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { PixelRatio, Platform, Switch, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { copy, getLanguage, isRtl } from '@/src/core/copy';
import { fill } from '@/src/core/copy/copy';
import { HOOD } from '@/src/core/games/hoodDaily';
import { dayNumber, type PuzzleProgress } from '@/src/core/games/puzzleDaily';
import { TEA } from '@/src/core/games/teaDaily';
import { streaks } from '@/src/core/insights/insights';
import { LINKS } from '@/src/core/links';
import { buildStoryCard } from '@/src/core/share/card';
import { getStoryShare } from '@/src/platform/StoryShare';
import { useApp } from '@/src/state/AppProvider';
import { Button } from '@/src/ui/components/Button';
import { CloseButton } from '@/src/ui/components/CloseButton';
import { Screen } from '@/src/ui/components/Screen';
import { SCENES } from '@/src/ui/share/scenes';
import { STORY_SIZE, StoryBackground } from '@/src/ui/share/StoryBackground';
import { STICKER_WIDTH, StorySticker } from '@/src/ui/share/StorySticker';
import { colors, type } from '@/src/ui/theme';

type ViewHandle = ComponentRef<typeof View>;
const PREVIEW_SCALE = 0.62;
const EVENING_HOUR = 21;

export default function ShareDay() {
  const app = useApp();
  const router = useRouter();
  const share = getStoryShare();
  const rtl = isRtl(getLanguage());
  const stickerRef = useRef<ViewHandle>(null);
  const flatRef = useRef<ViewHandle>(null);
  const [instagram, setInstagram] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false); // state lags a render behind, so a fast second tap needs a ref
  const [stickerHeight, setStickerHeight] = useState(0);

  useEffect(() => { void share.canShareToInstagram().then(setInstagram); }, [share]);

  const r = app.todayRecord;
  const card = useMemo(() => {
    if (!r) return null;
    // One chip: today's daily puzzle with more stars; a tie keeps «مخاخ الحومة» (the older game).
    const solved = (p: PuzzleProgress) => (p.day.date === app.today ? p.day.daily : null);
    const hood = solved(app.hood);
    const tea = solved(app.tea);
    const puzzle = tea && (!hood || tea.stars > hood.stars)
      ? { game: 'tea' as const, number: dayNumber(TEA, app.today), stars: tea.stars }
      : hood ? { game: 'hood' as const, number: dayNumber(HOOD, app.today), stars: hood.stars } : null;
    return buildStoryCard({
      date: app.today, hp: r.hp, minutes: r.usage.totalMinutes,
      streak: streaks(app.history, app.today)?.current ?? 0,
      puzzle, hideMinutes: app.settings.shareHideMinutes, roastOn: app.settings.roastOn,
    }, copy);
  }, [r, app.today, app.history, app.hood, app.tea, app.settings.shareHideMinutes, app.settings.roastOn]);

  // Android captures a data URI: view-shot's tmpfile can land in getExternalCacheDir(), which
  // react-native-share's FileProvider paths don't cover (image silently dropped). NativeStoryShare
  // passes useInternalStorage so the library writes it to getCacheDir()/Download, which they do.
  // width/height are output pixels. view-shot on iOS reads them as points and multiplies by the
  // screen scale (a 1080 request gave a 3240×5760, 20 MB PNG), so divide there; Android uses pixels.
  const capture = async (ref: RefObject<ViewHandle | null>, width: number, height?: number): Promise<string | null> => {
    const unit = Platform.OS === 'ios' ? PixelRatio.get() : 1;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await captureRef(ref, { format: 'png', result: Platform.OS === 'android' ? 'data-uri' : 'tmpfile', width: width / unit, ...(height ? { height: height / unit } : {}) });
      } catch { await new Promise((res) => setTimeout(res, 300)); }
    }
    return null;
  };

  const toStory = async () => {
    if (!card || busyRef.current) return;
    busyRef.current = true; setBusy(true); setFailed(false);
    try {
      // Height too: view-shot on Android ignores `width` alone, so the sticker came out at screen density.
      const sticker = await capture(stickerRef, STICKER_WIDTH * 3, stickerHeight ? stickerHeight * 3 : undefined);
      const scene = Asset.fromModule(SCENES[card.scene].image);
      await scene.downloadAsync();
      if (!sticker || !scene.localUri) { setFailed(true); return; }
      const ok = await share.shareToInstagramStory({ backgroundUri: scene.localUri, stickerUri: sticker, topColor: SCENES[card.scene].top, bottomColor: SCENES[card.scene].bottom });
      if (!ok) setFailed(true);
    } catch { setFailed(true); } finally { busyRef.current = false; setBusy(false); }
  };

  const send = async () => {
    if (!card || busyRef.current) return;
    busyRef.current = true; setBusy(true); setFailed(false);
    try {
      const flat = await capture(flatRef, 1080, 1920);
      if (!flat) { setFailed(true); return; }
      await share.shareImage({ uri: flat, message: fill(copy.share.shareText, { link: LINKS.site }) });
    } catch { setFailed(true); } finally { busyRef.current = false; setBusy(false); }
  };

  const title = app.now().getHours() >= EVENING_HOUR ? copy.share.title : copy.share.titleEarly;

  return (
    <View style={{ flex: 1 }}>
      {card && (
        <View testID="capture-wrapper" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', top: 0, left: -(STORY_SIZE.width + 100) }}>
          {/* Full-size capture views, laid out off to the side (view-shot needs them mounted and laid out, outside the scroll view). */}
          <View ref={flatRef} collapsable={false}><StoryBackground card={card}><StorySticker card={card} rtl={rtl} /></StoryBackground></View>
          <View ref={stickerRef} testID="sticker-capture" collapsable={false} style={{ alignSelf: 'flex-start' }}
            onLayout={(e) => setStickerHeight(e.nativeEvent.layout.height)}><StorySticker card={card} rtl={rtl} /></View>
        </View>
      )}
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8 }}>
        <Text style={[type.display, { color: colors.ink }]} accessibilityRole="header">{title}</Text>
        <CloseButton onPress={() => router.back()} />
      </View>
      {!card && (
        // Day rolled over or the sync failed: say why instead of an empty screen.
        <Text testID="share-no-card" style={[type.body, { color: colors.ink, paddingHorizontal: 20, paddingTop: 12 }]}>
          {app.syncError ? copy.recovery.sync : copy.stats.noData}
        </Text>
      )}
      {card && (
        <View style={{ gap: 16, paddingHorizontal: 20, paddingTop: 12 }}>
          <View accessible accessibilityLabel={fill(copy.share.previewA11y, { mood: card.moodName, hp: card.hp, line: card.line })}
            testID="story-preview"
            style={{ alignSelf: 'center', width: STORY_SIZE.width * PREVIEW_SCALE, height: STORY_SIZE.height * PREVIEW_SCALE, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
            {/* Centered and scaled around its center: a 'top left' origin shifts the story in RTL. */}
            <View testID="story-preview-scale" style={{ width: STORY_SIZE.width, height: STORY_SIZE.height, transform: [{ scale: PREVIEW_SCALE }] }}>
              <StoryBackground card={card}><StorySticker card={card} rtl={rtl} /></StoryBackground>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={[type.body, { color: colors.ink }]}>{copy.share.hideMinutes}</Text>
            <Switch accessibilityLabel={copy.share.hideMinutes} value={app.settings.shareHideMinutes}
              onValueChange={(v) => void app.updateSettings({ shareHideMinutes: v })} />
          </View>
          {failed && <Text style={[type.body, { color: colors.pinkDeep }]}>{copy.share.captureFailed}</Text>}
          {instagram && <Button label={copy.share.toStory} onPress={() => void toStory()} disabled={busy} />}
          <Button label={copy.share.send} variant={instagram ? 'ghost' : 'primary'} onPress={() => void send()} disabled={busy} />
        </View>
      )}
    </Screen>
    </View>
  );
}
