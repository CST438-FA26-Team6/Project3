import { useMemo, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { LibraryStatus } from '../types/library';
import type { TitleSearchResult } from '../types/title';

interface Props {
  title: TitleSearchResult;
  onBack: () => void;
  onAdd: (status: LibraryStatus) => Promise<void>;
}

const animeStatuses: Array<{
  label: string;
  value: LibraryStatus;
}> = [
  { label: 'Watching', value: 'WATCHING' },
  { label: 'Plan to Watch', value: 'PLAN_TO_WATCH' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'On Hold', value: 'ON_HOLD' },
  { label: 'Dropped', value: 'DROPPED' },
];

const mangaStatuses: Array<{
  label: string;
  value: LibraryStatus;
}> = [
  { label: 'Reading', value: 'READING' },
  { label: 'Plan to Read', value: 'PLAN_TO_READ' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'On Hold', value: 'ON_HOLD' },
  { label: 'Dropped', value: 'DROPPED' },
];

function addErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.includes('409')) {
    return 'This title is already in your library.';
  }

  if (error instanceof Error && error.message.includes('401')) {
    return 'Your session expired. Sign in again and retry.';
  }

  return 'Unable to add this title. Please try again.';
}

export default function TitleDetailsScreen({
  title,
  onBack,
  onAdd,
}: Props) {
  const statuses = useMemo(
    () =>
      title.mediaType === 'ANIME' ? animeStatuses : mangaStatuses,
    [title.mediaType]
  );
  const [selectedStatus, setSelectedStatus] =
    useState<LibraryStatus>(statuses[0].value);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function addToLibrary() {
    setLoading(true);
    setError(null);

    try {
      await onAdd(selectedStatus);
    } catch (requestError) {
      setError(addErrorMessage(requestError));
      setLoading(false);
    }
  }

  const mediaLabel = title.mediaType === 'ANIME' ? 'Anime' : 'Manga';
  const unitLabel = title.mediaType === 'ANIME' ? 'episodes' : 'chapters';

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <Text style={styles.appName}>Anime & Manga Tracker</Text>
        <Text style={styles.subtitle}>Title Details</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          accessibilityRole="button"
          onPress={onBack}
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.pressedButton,
          ]}
        >
          <Text style={styles.backButtonText}>Back to Search</Text>
        </Pressable>

        <View style={styles.card}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{mediaLabel}</Text>
          </View>

          <Text accessibilityRole="header" style={styles.title}>
            {title.title}
          </Text>
          <Text style={styles.total}>
            {title.total === null
              ? `Total ${unitLabel} unknown`
              : `${title.total} ${unitLabel}`}
          </Text>

          <Text style={styles.sectionHeading}>Tracking status</Text>
          <Text style={styles.description}>
            Choose how you want this title to appear in My Library.
          </Text>

          <View
            accessibilityLabel="Tracking status"
            accessibilityRole="radiogroup"
            style={styles.statusList}
          >
            {statuses.map((status) => {
              const selected = selectedStatus === status.value;

              return (
                <Pressable
                  aria-checked={selected}
                  accessibilityRole="radio"
                  accessibilityLabel={`Set status to ${status.label}`}
                  accessibilityState={{ checked: selected }}
                  key={status.value}
                  onPress={() => setSelectedStatus(status.value)}
                  style={({ pressed }) => [
                    styles.statusButton,
                    selected && styles.selectedStatusButton,
                    pressed && styles.pressedButton,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusButtonText,
                      selected && styles.selectedStatusButtonText,
                    ]}
                  >
                    {status.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {error ? (
            <Text accessibilityRole="alert" style={styles.errorText}>
              {error}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            disabled={loading}
            onPress={addToLibrary}
            style={({ pressed }) => [
              styles.addButton,
              pressed && styles.pressedButton,
              loading && styles.disabledButton,
            ]}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.addButtonText}>Add to My Library</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f5f6fa',
    flex: 1,
  },
  header: {
    alignItems: 'center',
    backgroundColor: '#292445',
    paddingBottom: 26,
    paddingHorizontal: 24,
    paddingTop: 42,
  },
  appName: {
    color: '#ffffff',
    fontSize: 25,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  subtitle: {
    color: '#d6d1ee',
    fontSize: 14,
    marginTop: 8,
  },
  content: {
    alignItems: 'center',
    flexGrow: 1,
    padding: 24,
  },
  backButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#e9e5f7',
    borderRadius: 10,
    marginBottom: 20,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  backButtonText: {
    color: '#51427e',
    fontSize: 15,
    fontWeight: 'bold',
  },
  card: {
    backgroundColor: '#ffffff',
    borderColor: '#e1deeb',
    borderRadius: 16,
    borderWidth: 1,
    maxWidth: 620,
    padding: 24,
    width: '100%',
  },
  badge: {
    alignSelf: 'flex-start',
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
  title: {
    color: '#242038',
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 16,
  },
  total: {
    color: '#666477',
    fontSize: 15,
    marginTop: 8,
  },
  sectionHeading: {
    color: '#242038',
    fontSize: 19,
    fontWeight: 'bold',
    marginTop: 28,
  },
  description: {
    color: '#666477',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  statusList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 16,
  },
  statusButton: {
    backgroundColor: '#ffffff',
    borderColor: '#d9d6e4',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  selectedStatusButton: {
    backgroundColor: '#51427e',
    borderColor: '#51427e',
  },
  statusButtonText: {
    color: '#514d5d',
    fontSize: 14,
    fontWeight: 'bold',
  },
  selectedStatusButtonText: {
    color: '#ffffff',
  },
  errorText: {
    color: '#b42318',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 18,
  },
  addButton: {
    alignItems: 'center',
    backgroundColor: '#51427e',
    borderRadius: 12,
    marginTop: 24,
    minHeight: 50,
    padding: 14,
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  disabledButton: {
    opacity: 0.55,
  },
  pressedButton: {
    opacity: 0.75,
  },
});
