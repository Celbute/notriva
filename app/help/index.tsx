import { useRouter } from 'expo-router';
import { ChevronRight, Footprints } from 'lucide-react-native';
import { View } from 'react-native';
import { TopicIcon } from '@/components/TopicIcon';
import { Button, Card, Row, Screen, Section, Txt } from '@/components/ui';
import { MANUAL, QUESTIONS } from '@/constants/manual';
import { space } from '@/constants/theme';
import { useTheme } from '@/store/AppProvider';
import { setTourStep } from '@/store/tour';

export default function Manual() {
  const t = useTheme();
  const router = useRouter();
  const startTour = () => { router.dismissAll(); router.navigate(MANUAL[0].href); setTourStep(0); };
  return (
    <Screen title="Manual">
      <Card>
        <Txt variant="title">Passeio guiado</Txt>
        <Txt tone="muted">Conheça as principais telas, uma por vez. Dá para sair quando quiser.</Txt>
        <Button icon={Footprints} label="Fazer o passeio" onPress={startTour} />
      </Card>
      <Section title="Como usar">
        {MANUAL.map((m) => (
          <Row key={m.id} title={m.title} subtitle={m.howTo.map((h) => h.title).join(' · ')}
            onPress={() => router.push({ pathname: '/help/[topic]', params: { topic: m.id } })}
            left={<View style={{ padding: space.sm }}><TopicIcon id={m.id} /></View>} right={<ChevronRight size={20} color={t.muted} />} />
        ))}
      </Section>
      <Section title="Dúvidas comuns">
        {QUESTIONS.map((q) => (
          <Card key={q.title} style={{ gap: space.xs }}>
            <Txt variant="strong">{q.title}</Txt>
            <Txt tone="muted">{q.text}</Txt>
          </Card>
        ))}
      </Section>
    </Screen>
  );
}
