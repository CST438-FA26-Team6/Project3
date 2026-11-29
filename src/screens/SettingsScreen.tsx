import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  deleteUserAccount,
  getUserProfile,
  updateUserProfile,
  type UserProfile,
} from '../api/users';

interface Props {onBack: () => void;onSignedOut: () => void;}

export default function SettingsScreen({onBack,onSignedOut,}: Props) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadProfile() {
      try {
        setLoading(true);
        setError(null);
        const loadedProfile = await getUserProfile();
        setProfile(loadedProfile);
        setUsername(loadedProfile.username);
      } catch {
        setError('Unable to load your profile.');
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  async function handleSave() {
    const normalizedUsername = username.trim();

    if (!normalizedUsername) {
      setError('Username cannot be blank.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      const updatedProfile = await updateUserProfile({username: normalizedUsername,});
      setProfile(updatedProfile);
      setUsername(updatedProfile.username);
    } catch {
      setError('Unable to update your profile.');
    } finally {
      setSaving(false);
    }
  }

  function confirmDeleteAccount() {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your account and library data.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete Account',
          style: 'destructive',
          onPress: handleDeleteAccount,
        },
      ]
    );
  }

  async function handleDeleteAccount() {
    try {
      setDeleting(true);
      setError(null);
      await deleteUserAccount();
      onSignedOut();
    } catch {
      setError('Unable to delete your account.');
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <ActivityIndicator
            size="large"
            color="#51427e"
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
      >
        <Pressable
          accessibilityRole="button"
          onPress={onBack}
          style={styles.backButton}
        >
          <Text style={styles.backButtonText}>
            Back
          </Text>
        </Pressable>

        <Text style={styles.heading}>
          Settings
        </Text>

        <Text style={styles.description}>
          Manage your profile and account.
        </Text>

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              {error}
            </Text>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Profile
          </Text>

          <Text style={styles.label}>
            Username
          </Text>

          <TextInput
            accessibilityLabel="Username"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            style={styles.input}
          />

          <Text style={styles.label}>
            Email
          </Text>

          <View style={styles.readOnlyField}>
            <Text style={styles.readOnlyText}>
              {profile?.email}
            </Text>
          </View>

          <Text style={styles.label}>
            Role
          </Text>

          <View style={styles.readOnlyField}>
            <Text style={styles.readOnlyText}>
              {profile?.role}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={handleSave}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.pressedButton,
              saving && styles.disabledButton,
            ]}
          >
            {saving ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.primaryButtonText}>
                Save Profile
              </Text>
            )}
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Account
          </Text>

          <Pressable
            accessibilityRole="button"
            onPress={onSignedOut}
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.pressedButton,
            ]}
          >
            <Text style={styles.secondaryButtonText}>
              Log Out
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            disabled={deleting}
            onPress={confirmDeleteAccount}
            style={({ pressed }) => [
              styles.deleteButton,
              pressed && styles.pressedButton,
              deleting && styles.disabledButton,
            ]}
          >
            {deleting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.deleteButtonText}>
                Delete Account
              </Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f6fa',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexGrow: 1,
    padding: 24,
  },
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 20,
  },
  backButtonText: {
    color: '#51427e',
    fontSize: 16,
    fontWeight: '600',
  },
  heading: {
    color: '#242038',
    fontSize: 28,
    fontWeight: 'bold',
  },
  description: {
    color: '#666477',
    fontSize: 15,
    marginTop: 8,
    marginBottom: 24,
  },
  section: {
    backgroundColor: '#ffffff',
    borderColor: '#e7e5ef',
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 20,
    padding: 20,
  },
  sectionTitle: {
    color: '#242038',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 18,
  },
  label: {
    color: '#3c394d',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 7,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#ffffff',
    borderColor: '#d8d3e6',
    borderRadius: 10,
    borderWidth: 1,
    color: '#242038',
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  readOnlyField: {
    backgroundColor: '#f3f2f7',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  readOnlyText: {
    color: '#666477',
    fontSize: 16,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#51427e',
    borderRadius: 10,
    marginTop: 24,
    paddingVertical: 14,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  secondaryButton: {
    alignItems: 'center',
    borderColor: '#51427e',
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 14,
  },
  secondaryButtonText: {
    color: '#51427e',
    fontSize: 16,
    fontWeight: 'bold',
  },
  deleteButton: {
    alignItems: 'center',
    backgroundColor: '#b42318',
    borderRadius: 10,
    marginTop: 14,
    paddingVertical: 14,
  },
  deleteButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  pressedButton: {
    opacity: 0.85,
  },
  disabledButton: {
    opacity: 0.6,
  },
  errorBox: {
    backgroundColor: '#fdecea',
    borderRadius: 10,
    marginBottom: 18,
    padding: 12,
  },
  errorText: {
    color: '#a61b1b',
    fontSize: 14,
  },
});