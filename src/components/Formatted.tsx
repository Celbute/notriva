import { View } from 'react-native';
import { Txt } from './ui';

/** Formatação básica das notas: # título, - lista, **negrito** e _itálico_. */
export function Formatted({ text }: { text: string }) {
  return (
    <View style={{ gap: 6 }}>
      {text.split('\n').map((line, i) => {
        const heading = /^#{1,3}\s+(.*)/.exec(line);
        if (heading) return <Txt key={i} variant="title" accessibilityRole="header">{inline(heading[1])}</Txt>;
        const bullet = /^[-*]\s+(.*)/.exec(line);
        if (bullet) {
          return (
            <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
              <Txt tone="accent">•</Txt><Txt style={{ flex: 1 }}>{inline(bullet[1])}</Txt>
            </View>
          );
        }
        return <Txt key={i} selectable>{inline(line)}</Txt>;
      })}
    </View>
  );
}

function inline(text: string) {
  return text.split(/(\*\*[^*]+\*\*|\b_[^_]+_\b)/g).map((part, i) =>
    part.startsWith('**') && part.length > 4 ? <Txt key={i} style={{ fontWeight: '700' }}>{part.slice(2, -2)}</Txt>
    : /^_[^_]+_$/.test(part) ? <Txt key={i} style={{ fontStyle: 'italic' }}>{part.slice(1, -1)}</Txt>
    : part);
}
