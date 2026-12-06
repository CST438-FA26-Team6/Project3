import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  deleteTitle,
  searchTitles,
  updateTitle,
  type TitleTypeFilter,
} from '../api/titles';
import { getUserProfile } from '../api/users';
import type { MediaType, TitleSearchResult } from '../types/title';

interface Props {
  onBack: () => void;
}

function permissionError(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.includes('403')) {
    return 'You do not have permission to manage titles.';
  }

  return fallback;
}

export default function AdminTitlesScreen({ onBack }: Props) {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [query, setQuery] = useState('');
  const [type, setType] = useState<TitleTypeFilter>('ALL');
  const [titles, setTitles] = useState<TitleSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [editing, setEditing] = useState<TitleSearchResult | null>(null);
  const [pendingDelete, setPendingDelete] =
    useState<TitleSearchResult | null>(null);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState<MediaType>('ANIME');
  const [editTotal, setEditTotal] = useState('');

  useEffect(() => {
    async function verifyAdmin() {
      try {
        const profile = await getUserProfile();
        setIsAdmin(profile.role === 'ADMIN');
      } catch {
        setError('Unable to verify administrator access.');
        setIsAdmin(false);
      }
    }

    verifyAdmin();
  }, []);

  async function handleSearch() {
    if (!query.trim()) {
      setError('Enter a title to search for.');
      return;
    }

    try {
      setSearching(true);
      setError(null);
      const results = await searchTitles(query, type);
      setTitles(results);
      setHasSearched(true);
    } catch (requestError) {
      setError(
        permissionError(requestError, 'Unable to search for titles.')
      );
    } finally {
      setSearching(false);
    }
  }

  function beginEdit(title: TitleSearchResult) {
    setEditing(title);
    setPendingDelete(null);
    setEditName(title.title);
    setEditType(title.mediaType);
    setEditTotal(title.total === null ? '' : String(title.total));
    setError(null);
  }

  async function handleSave() {
    if (!editing) {
      return;
    }

    const normalizedName = editName.trim();
    const normalizedTotal = editTotal.trim();
    const parsedTotal = normalizedTotal === '' ? null : Number(normalizedTotal);

    if (!normalizedName) {
      setError('Title name cannot be blank.');
      return;
    }

    if (
      parsedTotal !== null &&
      (!Number.isInteger(parsedTotal) || parsedTotal < 0)
    ) {
      setError('Total must be a whole number of 0 or greater.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      const savedTitle = await updateTitle(editing.id, {
        title: normalizedName,
        mediaType: editType,
        total: parsedTotal,
      });

      setTitles((currentTitles) =>
        currentTitles.map((currentTitle) =>
          currentTitle.id === savedTitle.id ? savedTitle : currentTitle
        )
      );
      setEditing(null);
    } catch (requestError) {
      setError(
        permissionError(requestError, 'Unable to update the title.')
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!pendingDelete) {
      return;
    }

    try {
      setDeleting(true);
      setError(null);
      await deleteTitle(pendingDelete.id);
      setTitles((currentTitles) =>
        currentTitles.filter(
          (currentTitle) => currentTitle.id !== pendingDelete.id
        )
      );
      setPendingDelete(null);
      if (editing?.id === pendingDelete.id) {
        setEditing(null);
      }
    } catch (requestError) {
      setError(
        permissionError(requestError, 'Unable to delete the title.')
      );
    } finally {
      setDeleting(false);
    }
  }

  if (isAdmin === null) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#b49cff" />
        </View>
      </SafeAreaView>
    );
  }

  if (!isAdmin) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Pressable
            accessibilityRole="button"
            onPress={onBack}
            style={styles.backButton}
          >
            <Text style={styles.backButtonText}>Back</Text>
          </Pressable>
          <Text accessibilityRole="header" style={styles.heading}>
            Admin access required
          </Text>
          <Text accessibilityRole="alert" style={styles.errorText}>
            {error ?? 'You do not have permission to manage titles.'}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          accessibilityRole="button"
          onPress={onBack}
          style={styles.backButton}
        >
          <Text style={styles.backButtonText}>Back</Text>
        </Pressable>

        <Text accessibilityRole="header" style={styles.heading}>
          Admin Title Management
        </Text>
        <Text style={styles.description}>
          Search, update, or remove catalog records.
        </Text>

        {error && (
          <Text accessibilityRole="alert" style={styles.errorText}>
            {error}
          </Text>
        )}

        <View style={styles.panel}>
          <Text style={styles.label}>Search titles</Text>
          <TextInput
            accessibilityLabel="Admin title search"
            value={query}
            onChangeText={setQuery}
            placeholder="Enter a title"
            placeholderTextColor="#8c8799"
            style={styles.input}
          />

          <View style={styles.optionRow}>
            {(['ALL', 'ANIME', 'MANGA'] as TitleTypeFilter[]).map(
              (option) => (
                <Pressable
                  key={option}
                  accessibilityRole="radio"
                  accessibilityLabel={`Filter titles by ${option}`}
                  accessibilityState={{ selected: type === option }}
                  onPress={() => setType(option)}
                  style={[
                    styles.optionButton,
                    type === option && styles.selectedOption,
                  ]}
                >
                  <Text style={styles.optionText}>{option}</Text>
                </Pressable>
              )
            )}
          </View>

          <Pressable
            accessibilityRole="button"
            disabled={searching}
            onPress={handleSearch}
            style={styles.primaryButton}
          >
            {searching ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.primaryButtonText}>Search</Text>
            )}
          </Pressable>
        </View>

        {editing && (
          <View style={styles.panel}>
            <Text style={styles.sectionTitle}>Edit title</Text>
            <TextInput
              accessibilityLabel="Title name"
              value={editName}
              onChangeText={setEditName}
              style={styles.input}
            />

            <View style={styles.optionRow}>
              {(['ANIME', 'MANGA'] as MediaType[]).map((option) => (
                <Pressable
                  key={option}
                  accessibilityRole="radio"
                  accessibilityLabel={`Set media type to ${option}`}
                  accessibilityState={{ selected: editType === option }}
                  onPress={() => setEditType(option)}
                  style={[
                    styles.optionButton,
                    editType === option && styles.selectedOption,
                  ]}
                >
                  <Text style={styles.optionText}>{option}</Text>
                </Pressable>
              ))}
            </View>

            <TextInput
              accessibilityLabel="Episode or chapter total"
              value={editTotal}
              onChangeText={setEditTotal}
              keyboardType="number-pad"
              placeholder="Unknown total"
              placeholderTextColor="#8c8799"
              style={styles.input}
            />

            <View style={styles.actionRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setEditing(null)}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={saving}
                onPress={handleSave}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>Save title</Text>
              </Pressable>
            </View>
          </View>
        )}

        {pendingDelete && (
          <View style={styles.dangerPanel}>
            <Text style={styles.sectionTitle}>Delete title?</Text>
            <Text style={styles.description}>
              Permanently remove {pendingDelete.title} from the catalog?
            </Text>
            <View style={styles.actionRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setPendingDelete(null)}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Confirm delete ${pendingDelete.title}`}
                disabled={deleting}
                onPress={handleDelete}
                style={styles.deleteButton}
              >
                <Text style={styles.primaryButtonText}>Delete title</Text>
              </Pressable>
            </View>
          </View>
        )}

        {hasSearched && titles.length === 0 && (
          <Text style={styles.emptyText}>No matching titles found.</Text>
        )}

        {titles.map((title) => (
          <View key={title.id} style={styles.titleCard}>
            <Text style={styles.titleName}>{title.title}</Text>
            <Text style={styles.titleMetadata}>
              {title.mediaType} · {title.total ?? 'Unknown'} total
            </Text>
            <View style={styles.actionRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Edit ${title.title}`}
                onPress={() => beginEdit(title)}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>Edit</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Delete ${title.title}`}
                onPress={() => {
                  setEditing(null);
                  setPendingDelete(title);
                  setError(null);
                }}
                style={styles.deleteButton}
              >
                <Text style={styles.primaryButtonText}>Delete</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d0b14',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    padding: 24,
    gap: 16,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  backButtonText: {
    color: '#cdbfff',
    fontSize: 16,
    fontWeight: '600',
  },
  heading: {
    color: '#ffffff',
    fontSize: 30,
    fontWeight: '700',
  },
  description: {
    color: '#b8b2c5',
    fontSize: 15,
    lineHeight: 22,
  },
  errorText: {
    color: '#ffb4b4',
    backgroundColor: '#3a171d',
    borderRadius: 10,
    padding: 12,
  },
  panel: {
    backgroundColor: '#1b1726',
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  dangerPanel: {
    backgroundColor: '#32171c',
    borderColor: '#8a3947',
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  label: {
    color: '#ffffff',
    fontWeight: '600',
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
  },
  input: {
    color: '#ffffff',
    backgroundColor: '#100d18',
    borderColor: '#514663',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionButton: {
    backgroundColor: '#2a2438',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  selectedOption: {
    backgroundColor: '#5d49a4',
  },
  optionText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  primaryButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6650b8',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  secondaryButton: {
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#302a3e',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  secondaryButtonText: {
    color: '#e7dfff',
    fontWeight: '700',
  },
  deleteButton: {
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#a33345',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  titleCard: {
    backgroundColor: '#1b1726',
    borderRadius: 14,
    padding: 16,
    gap: 10,
  },
  titleName: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: '700',
  },
  titleMetadata: {
    color: '#b8b2c5',
  },
  emptyText: {
    color: '#b8b2c5',
    textAlign: 'center',
    padding: 24,
  },
});
