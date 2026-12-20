import { StyleSheet, Text, View, type TextStyle } from 'react-native';
import { Fonts } from '@/constants/theme';

type Props = {
  text: string;
  color: string;
  fontSize: number;
  lineHeight: number;
};

function inlineParts(value: string, fontSize: number) {
  return value
    .split(/(<sup>[^<]*<\/sup>|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|`[^`]+`)/gi)
    .filter(Boolean)
    .map((part, index) => {
      const bold = /^\*\*.*\*\*$|^__.*__$/.test(part);
      const italic = /^\*.*\*$|^_.*_$/.test(part);
      const code = /^`.*`$/.test(part);
      const sup = /^<sup>[\s\S]*<\/sup>$/i.test(part);
      const content = part
        .replace(/^(\*\*|__|\*|_|`)|(\*\*|__|\*|_|`)$/g, '')
        .replace(/^<sup>/i, '')
        .replace(/<\/sup>$/i, '');
      const children =
        sup && /(\*\*|__|\*|_|`|<sup>)/.test(content)
          ? inlineParts(content, fontSize)
          : content;
      const style = bold
        ? styles.bold
        : italic
          ? styles.italic
          : code
            ? styles.code
            : sup
              ? [
                  styles.sup,
                  {
                    fontSize: Math.max(9, Math.round(fontSize * 0.72)),
                    transform: [{ translateY: -Math.max(1, Math.round(fontSize * 0.18)) }],
                  },
                ]
              : undefined;
      return <Text key={`${part}-${index}`} style={style}>{children}</Text>;
    });
}

export default function MarkdownText({ text, color, fontSize, lineHeight }: Props) {
  const blocks = text.replace(/\r\n/g, '\n').split(/\n{2,}/);
  const bodyStyle: TextStyle = { color, fontSize, lineHeight };
  const isUrdu = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);
  if (isUrdu) bodyStyle.fontFamily = Fonts.urdu;

  return (
    <View style={styles.container}>
      {blocks.map((block, index) => {
        const lines = block.split('\n').filter((line) => line.trim());
        if (!lines.length) return null;
        const first = lines[0].trim();
        const heading = /^(#{1,6})\s+/.test(first);
        // The reader already renders the topic title above the body. The
        // exported Markdown commonly repeats that title as its first heading.
        if (index === 0 && heading) return null;
        const quote = first.startsWith('>');
        const list = lines.every((line) => /^[-*+]\s+/.test(line.trim()));
        const content = lines
          .map((line) => line.replace(/^#{1,6}\s+/, '').replace(/^>\s?/, '').replace(/^[-*+]\s+/, '• '))
          .join('\n');

        return (
          <Text
            key={`${index}-${block.slice(0, 20)}`}
            style={[bodyStyle, heading && styles.heading, quote && [styles.quote, { borderLeftColor: color }], list && styles.list]}>
            {inlineParts(content, fontSize)}
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  heading: { fontWeight: '700', marginTop: 4 },
  quote: { borderLeftWidth: 3, paddingLeft: 12, fontStyle: 'italic' },
  list: { paddingLeft: 4 },
  bold: { fontWeight: '700' },
  italic: { fontStyle: 'italic' },
  code: { fontFamily: 'monospace' },
  sup: { includeFontPadding: false },
});
