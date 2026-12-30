import { useLocalSearchParams, useRouter } from 'expo-router';
import { TopicIcon } from '@/components/TopicIcon';
import { Button, Card, Empty, Screen, Txt } from '@/components/ui';
import { MANUAL } from '@/constants/manual';
import { space } from '@/constants/theme';

export default function ManualTopic() {
  const { topic } = useLocalSearchParams<{ topic: string }>();
  const router = useRouter();
  const m = MANUAL.find((x) => x.id === topic);
  if (!m) return <Screen title="Manual"><Empty title="Página não encontrada" text="Volte ao manual e escolha outro assunto." /></Screen>;
  const open = () => {
    if (m.tab) router.dismissAll();
    router.navigate(m.href);
  };
  return (
    <Screen title={m.title} footer={<Button label={`Abrir ${m.title}`} onPress={open} style={{ flex: 1 }} />}>
      <Card>
        <TopicIcon id={m.id} size={28} />
        <Txt>{m.summary}</Txt>
      </Card>
      {m.howTo.map((h) => (
        <Card key={h.title} style={{ gap: space.xs }}>
          <Txt variant="strong">{h.title}</Txt>
          <Txt tone="muted">{h.text}</Txt>
        </Card>
      ))}
    </Screen>
  );
}
