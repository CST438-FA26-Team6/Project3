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
  deleteUserAccount,
  getAdminUsers,
  getUserProfile,
  updateAdminUserRole,
  updateUserProfile,
  type AdminUser,
  type UserProfile,
} from '../api/users';

interface Props {
  onBack: () => void;
  onSignedOut: () => void;
  onManageTitles?: () => void;
}

type AccountAction = 'logout' | 'delete' | null;

export default function SettingsScreen({
  onBack,
  onSignedOut,
  onManageTitles,
}: Props) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [pendingRoleUser, setPendingRoleUser] =
    useState<AdminUser | null>(null);
  const [pendingAccountAction, setPendingAccountAction] =
    useState<AccountAction>(null);

  useEffect(() => {
    async function loadProfile() {
      try {
        setLoading(true);
        setError(null);

        const loadedProfile = await getUserProfile();

        setProfile(loadedProfile);
        setUsername(loadedProfile.username);

        if (loadedProfile.role === 'ADMIN') {
          setAdminLoading(true);

          try {
            const users = await getAdminUsers();
            setAdminUsers(users);
          } catch {
            setError('Unable to load users.');
          } finally {
            setAdminLoading(false);
          }
        }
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

      const updatedProfile = await updateUserProfile({
        username: normalizedUsername,
      });

      setProfile(updatedProfile);
      setUsername(updatedProfile.username);
    } catch {
      setError('Unable to update your profile.');
    } finally {
      setSaving(false);
    }
  }

  async function handleRoleChange(user: AdminUser) {
    const newRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN';

    try {
      setUpdatingUserId(user.id);
      setError(null);

      const updatedUser = await updateAdminUserRole(user.id, {
        role: newRole,
      });

      setAdminUsers((currentUsers) =>
        currentUsers.map((currentUser) =>
          currentUser.id === updatedUser.id ? updatedUser : currentUser
        )
      );

      setPendingRoleUser(null);
    } catch {
      setError('Unable to update user role.');
    } finally {
      setUpdatingUserId(null);
    }
  }

  async function handleDeleteAccount() {
    try {
      setDeleting(true);
      setError(null);

      await deleteUserAccount();

      setPendingAccountAction(null);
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

          <View style={styles.sectionContent}>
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
        </View>

        {profile?.role === 'ADMIN' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Admin Settings
            </Text>

            <View style={styles.sectionContent}>
              <Text style={styles.adminDescription}>
                Manage administrator access.
              </Text>

              {onManageTitles && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Manage title records"
                  onPress={onManageTitles}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed && styles.pressedButton,
                  ]}
                >
                  <Text style={styles.primaryButtonText}>
                    Manage Titles
                  </Text>
                </Pressable>
              )}

              {pendingRoleUser && (
                <View style={styles.confirmationBox}>
                  <Text style={styles.confirmationTitle}>
                    {pendingRoleUser.role === 'ADMIN'
                      ? 'Revoke Admin Access'
                      : 'Grant Admin Access'}
                  </Text>

                  <Text style={styles.confirmationText}>
                    {pendingRoleUser.role === 'ADMIN'
                      ? `Revoke administrator access from ${pendingRoleUser.username}?`
                      : `Grant administrator access to ${pendingRoleUser.username}?`}
                  </Text>

                  <View style={styles.confirmationActions}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setPendingRoleUser(null)}
                      style={({ pressed }) => [
                        styles.cancelButton,
                        pressed && styles.pressedButton,
                      ]}
                    >
                      <Text style={styles.cancelButtonText}>
                        Cancel
                      </Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        pendingRoleUser.role === 'ADMIN'
                          ? `Confirm revoke admin from ${pendingRoleUser.username}`
                          : `Confirm grant admin to ${pendingRoleUser.username}`
                      }
                      disabled={updatingUserId === pendingRoleUser.id}
                      onPress={() => handleRoleChange(pendingRoleUser)}
                      style={({ pressed }) => [
                        pendingRoleUser.role === 'ADMIN'
                          ? styles.revokeButton
                          : styles.grantButton,
                        pressed && styles.pressedButton,
                        updatingUserId === pendingRoleUser.id &&
                          styles.disabledButton,
                      ]}
                    >
                      {updatingUserId === pendingRoleUser.id ? (
                        <ActivityIndicator color="#ffffff" />
                      ) : (
                        <Text style={styles.roleButtonText}>
                          {pendingRoleUser.role === 'ADMIN'
                            ? 'Revoke Admin'
                            : 'Grant Admin'}
                        </Text>
                      )}
                    </Pressable>
                  </View>
                </View>
              )}

              {adminLoading ? (
                <ActivityIndicator color="#51427e" />
              ) : (
                <ScrollView
                  nestedScrollEnabled
                  style={
                    adminUsers.length > 5
                      ? styles.userListScrollable
                      : styles.userList
                  }
                  contentContainerStyle={styles.userListContent}
                >
                  {adminUsers.map((user) => {
                    const updating = updatingUserId === user.id;

                    return (
                      <View
                        key={user.id}
                        style={styles.userRow}
                      >
                        <View style={styles.userInfo}>
                          <Text style={styles.userName}>
                            {user.username}
                          </Text>

                          <Text style={styles.userEmail}>
                            {user.email}
                          </Text>

                          <Text style={styles.userRole}>
                            Role: {user.role}
                          </Text>
                        </View>

                        {user.id === profile?.id ? (
                          <View style={styles.currentAccount}>
                            <Text style={styles.currentAccountText}>
                              Current account
                            </Text>
                          </View>
                        ) : (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={
                              user.role === 'ADMIN'
                                ? `Revoke admin from ${user.username}`
                                : `Grant admin to ${user.username}`
                            }
                            disabled={updating}
                            onPress={() => setPendingRoleUser(user)}
                            style={({ pressed }) => [
                              user.role === 'ADMIN'
                                ? styles.revokeButton
                                : styles.grantButton,
                              pressed && styles.pressedButton,
                              updating && styles.disabledButton,
                            ]}
                          >
                            {updating ? (
                              <ActivityIndicator color="#ffffff" />
                            ) : (
                              <Text style={styles.roleButtonText}>
                                {user.role === 'ADMIN'
                                  ? 'Revoke Admin'
                                  : 'Grant Admin'}
                              </Text>
                            )}
                          </Pressable>
                        )}
                      </View>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Account
          </Text>

          <View style={styles.sectionContent}>
            {pendingAccountAction === 'logout' && (
              <View style={styles.confirmationBox}>
                <Text style={styles.confirmationTitle}>
                  Log Out
                </Text>

                <Text style={styles.confirmationText}>
                  Are you sure you want to log out?
                </Text>

                <View style={styles.confirmationActions}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setPendingAccountAction(null)}
                    style={({ pressed }) => [
                      styles.cancelButton,
                      pressed && styles.pressedButton,
                    ]}
                  >
                    <Text style={styles.cancelButtonText}>
                      Cancel
                    </Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Confirm log out"
                    onPress={() => {
                      setPendingAccountAction(null);
                      onSignedOut();
                    }}
                    style={({ pressed }) => [
                      styles.primaryButton,
                      styles.confirmActionButton,
                      pressed && styles.pressedButton,
                    ]}
                  >
                    <Text style={styles.primaryButtonText}>
                      Log Out
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            {pendingAccountAction === 'delete' && (
              <View style={styles.confirmationBox}>
                <Text style={styles.confirmationTitle}>
                  Delete Account
                </Text>

                <Text style={styles.confirmationText}>
                  Are you sure you want to permanently delete your account and library data?
                </Text>

                <View style={styles.confirmationActions}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setPendingAccountAction(null)}
                    style={({ pressed }) => [
                      styles.cancelButton,
                      pressed && styles.pressedButton,
                    ]}
                  >
                    <Text style={styles.cancelButtonText}>
                      Cancel
                    </Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Confirm delete account"
                    disabled={deleting}
                    onPress={handleDeleteAccount}
                    style={({ pressed }) => [
                      styles.deleteButton,
                      styles.confirmActionButton,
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
              </View>
            )}

            <View style={styles.accountActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setPendingAccountAction('logout')}
                style={({ pressed }) => [
                  styles.secondaryButton,
                  styles.accountButton,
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
                onPress={() => setPendingAccountAction('delete')}
                style={({ pressed }) => [
                  styles.deleteButton,
                  styles.accountButton,
                  pressed && styles.pressedButton,
                  deleting && styles.disabledButton,
                ]}
              >
                <Text style={styles.deleteButtonText}>
                  Delete Account
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#2f294d',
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
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  heading: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: 'bold',
  },
  description: {
    color: '#ffffff',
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
    textAlign: 'center',
  },
  sectionContent: {
    alignItems: 'center',
    width: '100%',
  },
  label: {
    alignSelf: 'center',
    color: '#3c394d',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 7,
    marginTop: 12,
    maxWidth: 600,
    width: '100%',
  },
  input: {
    alignSelf: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#d8d3e6',
    borderRadius: 10,
    borderWidth: 1,
    color: '#242038',
    fontSize: 16,
    maxWidth: 600,
    paddingHorizontal: 14,
    paddingVertical: 12,
    width: '100%',
  },
  readOnlyField: {
    alignSelf: 'center',
    backgroundColor: '#f3f2f7',
    borderRadius: 10,
    maxWidth: 600,
    paddingHorizontal: 14,
    paddingVertical: 12,
    width: '100%',
  },
  readOnlyText: {
    color: '#666477',
    fontSize: 16,
  },
  primaryButton: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#51427e',
    borderRadius: 10,
    marginTop: 24,
    paddingHorizontal: 36,
    paddingVertical: 14,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  secondaryButton: {
    alignItems: 'center',
    alignSelf: 'center',
    borderColor: '#51427e',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 36,
    paddingVertical: 14,
  },
  secondaryButtonText: {
    color: '#51427e',
    fontSize: 16,
    fontWeight: 'bold',
  },
  deleteButton: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#b42318',
    borderRadius: 10,
    paddingHorizontal: 36,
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
  adminDescription: {
    color: '#666477',
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
  },
  userList: {
    maxWidth: 600,
    width: '100%',
  },
  userListScrollable: {
    maxHeight: 500,
    maxWidth: 600,
    width: '100%',
  },
  userListContent: {
    width: '100%',
  },
  userRow: {
    alignItems: 'center',
    borderTopColor: '#e7e5ef',
    borderTopWidth: 1,
    paddingVertical: 16,
    width: '100%',
  },
  userInfo: {
    alignItems: 'center',
    marginBottom: 12,
  },
  userName: {
    color: '#242038',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  userEmail: {
    color: '#666477',
    fontSize: 14,
    marginTop: 4,
    textAlign: 'center',
  },
  userRole: {
    color: '#666477',
    fontSize: 14,
    marginTop: 4,
    textAlign: 'center',
  },
  grantButton: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#51427e',
    borderRadius: 10,
    paddingHorizontal: 36,
    paddingVertical: 14,
  },
  revokeButton: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#b42318',
    borderRadius: 10,
    paddingHorizontal: 36,
    paddingVertical: 14,
  },
  roleButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  currentAccount: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#f3f2f7',
    borderRadius: 10,
    paddingHorizontal: 36,
    paddingVertical: 14,
  },
  currentAccountText: {
    color: '#666477',
    fontSize: 14,
    fontWeight: '600',
  },
  confirmationBox: {
    alignSelf: 'center',
    backgroundColor: '#f8f7fb',
    borderColor: '#d8d3e6',
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
    maxWidth: 600,
    padding: 16,
    width: '100%',
  },
  confirmationTitle: {
    color: '#242038',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  confirmationText: {
    color: '#666477',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  confirmationActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    marginTop: 16,
  },
  cancelButton: {
    alignItems: 'center',
    borderColor: '#51427e',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 36,
    paddingVertical: 14,
  },
  cancelButtonText: {
    color: '#51427e',
    fontSize: 14,
    fontWeight: 'bold',
  },
  accountActions: {
    alignItems: 'center',
    gap: 14,
    width: '100%',
  },
  accountButton: {
    marginTop: 0,
    width: 200,
  },
  confirmActionButton: {
    marginTop: 0,
  },
});
