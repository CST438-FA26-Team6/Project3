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

interface Props {onBack: () => void;onSignedOut: () => void;}

type AccountAction = 'logout' | 'delete' | null;

export default function SettingsScreen({onBack,onSignedOut,}: Props) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [pendingRoleUser, setPendingRoleUser] = useState<AdminUser | null>(null);
  const [pendingAccountAction, setPendingAccountAction] = useState<AccountAction>(null);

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
      const updatedProfile = await updateUserProfile({username: normalizedUsername,});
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