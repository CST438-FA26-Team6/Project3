import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { signInWithGoogleAndroid } from '../auth/googleAndroid';
import { loginWithPassword } from '../api/auth';
import { setToken } from '../auth/tokenStore';
import { useGitHubLogin } from '../auth/useGitHubLogin';
import { useGoogleWebLogin } from '../auth/useGoogleWebLogin';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const [loadingProvider, setLoadingProvider] = useState<
    'password' | 'github' | 'google' | null
  >(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [screenError, setScreenError] = useState<string | null>(null);

  const handleSuccess = useCallback(() => {
    setLoadingProvider(null);
    setScreenError(null);

    navigation.reset({
      index: 0,
      routes: [{ name: 'Home' }],
    });
  }, [navigation]);

  const github = useGitHubLogin(handleSuccess);
  const googleWeb = useGoogleWebLogin(handleSuccess);

  async function handlePasswordLogin() {
    if (!username.trim() || !password) {
      return;
    }

    try {
      setScreenError(null);
      setLoadingProvider('password');

      const auth = await loginWithPassword(
        username.trim(),
        password
      );

      await setToken(auth.token);
      handleSuccess();
    } catch (error) {
      setLoadingProvider(null);

      if (
        error instanceof Error &&
        error.message.includes('401')
      ) {
        setScreenError('Invalid username or password.');
      } else {
        setScreenError('Username and password login failed.');
      }
    }
  }

  async function handleGitHubLogin() {
    try {
      setScreenError(null);
      setLoadingProvider('github');
      await github.signIn();
    } catch {
      setLoadingProvider(null);
      setScreenError('GitHub login failed.');
    }
  }

  async function handleGoogleLogin() {
    try {
      setScreenError(null);
      setLoadingProvider('google');

      if (Platform.OS === 'web') {
        await googleWeb.signIn();
        return;
      }

      await signInWithGoogleAndroid();
      handleSuccess();
    } catch {
      setLoadingProvider(null);
      setScreenError('Google login failed.');
    }
  }

  const error = screenError ?? github.error ?? googleWeb.error;
  const isLoading = loadingProvider !== null;
  const passwordLoginDisabled =
    !username.trim() || !password || isLoading;

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardAvoidingView}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            <Text style={styles.title}>Anime & Manga Tracker</Text>

            <Text style={styles.signIn}>Sign in</Text>

            <Text style={styles.sectionLabel}>Username and password</Text>

            <TextInput
              accessibilityLabel="Username"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isLoading}
              onChangeText={setUsername}
              placeholder="Username"
              placeholderTextColor="#8f8f8f"
              style={styles.input}
              value={username}
            />

            <TextInput
              accessibilityLabel="Password"
              editable={!isLoading}
              onChangeText={setPassword}
              onSubmitEditing={handlePasswordLogin}
              placeholder="Password"
              placeholderTextColor="#8f8f8f"
              secureTextEntry
              style={styles.input}
              value={password}
            />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign in with username and password"
              disabled={passwordLoginDisabled}
              onPress={handlePasswordLogin}
              style={({ pressed }) => [
                styles.button,
                styles.passwordButton,
                pressed && styles.pressedButton,
                passwordLoginDisabled && styles.disabledButton,
              ]}
            >
              {loadingProvider === 'password' ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.buttonText}>Sign In</Text>
              )}
            </Pressable>

            <View style={styles.separatorRow}>
              <View style={styles.separatorLine} />
              <Text style={styles.separatorText}>or continue with</Text>
              <View style={styles.separatorLine} />
            </View>

            <View style={styles.buttons}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="GitHub"
                disabled={!github.ready || isLoading}
                onPress={handleGitHubLogin}
                style={({ pressed }) => [
                  styles.button,
                  pressed && styles.pressedButton,
                  (!github.ready || isLoading) && styles.disabledButton,
                ]}
              >
                {loadingProvider === 'github' ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <View style={styles.buttonContent}>
                    <Image
                      source={require('../../assets/github-icon.png')}
                      style={styles.icon}
                    />
                    <Text style={styles.buttonText}>GitHub</Text>
                  </View>
                )}
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Google"
                disabled={
                  isLoading ||
                  (Platform.OS === 'web' && !googleWeb.ready)
                }
                onPress={handleGoogleLogin}
                style={({ pressed }) => [
                  styles.button,
                  pressed && styles.pressedButton,
                  (isLoading ||
                    (Platform.OS === 'web' && !googleWeb.ready)) &&
                    styles.disabledButton,
                ]}
              >
                {loadingProvider === 'google' ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <View style={styles.buttonContent}>
                    <Image
                      source={require('../../assets/google-icon.png')}
                      style={styles.icon}
                    />
                    <Text style={styles.buttonText}>Google</Text>
                  </View>
                )}
              </Pressable>
            </View>

            {error ? (
              <Text accessibilityRole="alert" style={styles.errorText}>
                {error}
              </Text>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#000000',
  },

  keyboardAvoidingView: {
    flex: 1,
  },

  container: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#000000',
  },

  card: {
    width: '100%',
    maxWidth: 400,
    paddingVertical: 36,
    paddingHorizontal: 32,
    borderWidth: 1,
    borderColor: '#2f2f2f',
    borderRadius: 18,
    backgroundColor: '#121212',
  },

  title: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
  },

  signIn: {
    marginTop: 16,
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
  },

  sectionLabel: {
    marginTop: 24,
    marginBottom: 10,
    color: '#d0d0d0',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },

  input: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 260,
    minHeight: 48,
    marginBottom: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 10,
    backgroundColor: '#1b1b1b',
    color: '#ffffff',
    fontSize: 16,
  },

  passwordButton: {
    marginBottom: 0,
    backgroundColor: '#3d5afe',
  },

  separatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
  },

  separatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#333333',
  },

  separatorText: {
    marginHorizontal: 10,
    color: '#8f8f8f',
    fontSize: 12,
  },

  buttons: {
    marginTop: 16,
  },

  button: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 260,
    minHeight: 50,
    justifyContent: 'center',
    marginBottom: 12,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: 10,
    backgroundColor: '#202020',
  },

  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  icon: {
    width: 20,
    height: 20,
    marginRight: 10,
    resizeMode: 'contain',
  },

  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },

  pressedButton: {
    backgroundColor: '#2b2b2b',
  },

  disabledButton: {
    opacity: 0.5,
  },

  errorText: {
    marginTop: 8,
    color: '#ff6b6b',
    fontSize: 14,
    textAlign: 'center',
  },
});
