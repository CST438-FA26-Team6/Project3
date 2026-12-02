import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { TitleSearchResult } from '../types/title';

interface Props {
  title: TitleSearchResult;
  onPress?: (title: TitleSearchResult) => void;
}

export default function TitleResultCard({ title, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View details for ${title.title}`}
      onPress={() => onPress?.(title)}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.pressedCard,
      ]}
    >
      <Text style={styles.title}>{title.title}</Text>
      <View style={styles.details}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {title.mediaType === 'ANIME' ? 'Anime' : 'Manga'}
          </Text>
        </View>
        <Text style={styles.viewText}>View</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#e7e5ef',
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    padding: 18,
  },
  title: {
    color: '#242038',
    flex: 1,
    fontSize: 17,
    fontWeight: 'bold',
    marginRight: 12,
  },
  details: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  badge: {
    backgroundColor: '#e9e5f7',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  badgeText: {
    color: '#51427e',
    fontSize: 12,
    fontWeight: 'bold',
  },
  viewText: {
    color: '#51427e',
    fontSize: 14,
    fontWeight: 'bold',
  },
  pressedCard: {
    opacity: 0.75,
  },
});
