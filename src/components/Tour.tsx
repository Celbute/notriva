import { usePathname, useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { BackHandler, Image, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MANUAL } from '@/constants/manual';
import { radius, space, tabBar } from '@/constants/theme';
import { saveSetting } from '@/repositories/settings';
import { useApp } from '@/store/AppProvider';
import { setTourStep, useTourStep } from '@/store/tour';
import { TopicIcon } from './TopicIcon';
import { Button, Txt } from './ui';

/**
 * Convite do primeiro acesso e passeio guiado. O passeio navega pelas telas
 * reais, que ficam visíveis atrás do cartão mas sem responder a toques.
 */
export function TourHost({ children }: { children: ReactNode }) {
  const { settings, theme: t } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const step = useTourStep();
  const [answered, setAnswered] = useState(false);
  const inviting = step === null && !settings.tourSeen && !answered && pathname === '/';
  const active = inviting || step !== null;

  const answer = (next: number | null) => {
    setAnswered(true);
    setTourStep(next);
    void saveSetting('tourSeen', true).catch((e) => console.warn('Não foi possível guardar a escolha do passeio', e));
  };
  const go = (next: number | null) => {
    const from = step === null ? null : MANUAL[step];
    const to = next === null ? MANUAL[0] : MANUAL[next];
    setTourStep(next);
    if (from && !from.tab && !to.tab) return router.replace(to.href);
    if (router.canDismiss()) router.dismissAll();
    router.navigate(to.href);
  };

  useEffect(() => {
    if (!active) return;
    // No Android, voltar recua um passo; no convite, equivale a "Agora não".
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === null) answer(null); else go(step > 0 ? step - 1 : null);
      return true;
    });
    return () => sub.remove();
  });

  const topic = step === null ? null : MANUAL[step];
  const last = step === MANUAL.length - 1;
  const card = [s.card, { backgroundColor: t.surface, borderColor: t.line }];
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }} aria-hidden={active}>{children}</View>
      {inviting && (
        <View style={[StyleSheet.absoluteFill, s.center, { backgroundColor: '#000A' }]} accessibilityViewIsModal>
          <View style={[card, { alignItems: 'stretch' }]}>
            <Image source={require('../../assets/images/icon.png')} style={s.logo} accessibilityIgnoresInvertColors aria-hidden />
            <Txt variant="title" accessibilityRole="header" style={{ textAlign: 'center' }}>Quer conhecer o NOTRIVA?</Txt>
            <Txt tone="muted" style={{ textAlign: 'center' }}>
              Mostramos as principais telas em cerca de um minuto. Se preferir, veja depois em Mais, no Manual.
            </Txt>
            <Button label="Fazer o passeio" onPress={() => answer(0)} />
            <Button variant="plain" label="Agora não" onPress={() => answer(null)} />
          </View>
        </View>
      )}
      {topic && step !== null && (
        <View accessibilityViewIsModal
          style={[StyleSheet.absoluteFill, s.bottom, { backgroundColor: '#0004', paddingBottom: insets.bottom + tabBar.height + tabBar.gap * 2 }]}>
          <View style={card}>
            <View style={s.head}>
              <TopicIcon id={topic.id} />
              <Txt variant="title" accessibilityRole="header" accessibilityLiveRegion="polite" style={{ flex: 1 }}>{topic.title}</Txt>
              <Txt variant="small" tone="muted" accessibilityLabel={`Passo ${step + 1} de ${MANUAL.length}`}>{step + 1} de {MANUAL.length}</Txt>
            </View>
            <ScrollView style={{ maxHeight: 200, flexGrow: 0 }}><Txt>{topic.summary}</Txt></ScrollView>
            <View style={s.actions}>
              {!last && <Button variant="plain" label="Sair" onPress={() => go(null)} />}
              <View style={{ flex: 1 }} />
              {step > 0 && <Button variant="soft" label="Voltar" onPress={() => go(step - 1)} />}
              <Button label={last ? 'Concluir' : 'Próximo'} onPress={() => go(last ? null : step + 1)} />
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  center: { justifyContent: 'center', padding: space.lg },
  bottom: { justifyContent: 'flex-end', paddingHorizontal: space.lg },
  card: {
    width: '100%', maxWidth: 480, alignSelf: 'center', borderRadius: radius.lg, borderWidth: 1,
    padding: space.lg, gap: space.md, boxShadow: '0 6px 20px rgba(10, 20, 30, 0.25)',
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  logo: { width: 72, height: 72, borderRadius: 18, alignSelf: 'center' },
});
