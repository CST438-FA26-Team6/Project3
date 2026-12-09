import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import {clearToken,getToken,} from '../auth/tokenStore';
import { getUserProfile } from '../api/users';
import { useLibraryEntries } from '../hooks/useLibraryEntries';
import HomeScreen from '../screens/HomeScreen';
import SearchScreen from '../screens/SearchScreen';
import LoginScreen from '../screens/LoginScreen';
import EditLibraryScreen from '../screens/EditLibraryScreen';
import SettingsScreen from '../screens/SettingsScreen';
import TitleDetailsScreen from '../screens/TitleDetailsScreen';
import AdminTitlesScreen from '../screens/AdminTitlesScreen';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

function SearchTitlesRoute({
  navigation,
}: NativeStackScreenProps<RootStackParamList,'SearchTitles'>) {
  const returnToLibrary = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Home');
    }
  };

  return (
    <SearchScreen
      onBack={returnToLibrary}
      onSelectTitle={(title) =>
        navigation.navigate('TitleDetails', { title })
      }
    />
  );
}

export default function RootNavigator() {
  const [initialRoute, setInitialRoute] = useState<
    'Login' | 'Home' | null
  >(null);
  const {
    entries,
    page: libraryPage,
    totalPages: libraryTotalPages,
    totalEntries: libraryTotalEntries,
    hasPreviousPage,
    hasNextPage,
    loading: libraryLoading,
    error: libraryError,
    loadLibrary,
    loadPreviousPage,
    loadNextPage,
    createLibraryEntry,
    saveLibraryEntry,
    removeLibraryEntry,
    clearLibrary,
  } = useLibraryEntries();

  useEffect(() => {
    async function restoreSession() {
      const token = await getToken();
    //added to prevent going to home if token expired
      if (!token) {
        setInitialRoute('Login');
        return;
      }
      try {
        // Validate the restored token before entering the app.
        await getUserProfile();
        setInitialRoute('Home');
      } catch {
        // Remove an expired or invalid saved token.
        await clearToken();
        setInitialRoute('Login');
      }
    }

    restoreSession();
  }, []);

  if (!initialRoute) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#000000',
        }}
      >
        <ActivityIndicator color="#ffffff" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={{headerShown: false,}}
      >
        {/* Keep the existing login screen. */}
        <Stack.Screen
          name="Login"
          component={LoginScreen}
        />

        {/* Display the library and allow users to edit entries. */}
        <Stack.Screen
          name="Home"
          listeners={{
            focus: () => {
              void loadLibrary();
            },
          }}
        >
          {({ navigation }) => (
            <HomeScreen
              entries={entries}
              page={libraryPage}
              totalPages={libraryTotalPages}
              totalEntries={libraryTotalEntries}
              hasPreviousPage={hasPreviousPage}
              hasNextPage={hasNextPage}
              loading={libraryLoading}
              error={libraryError}
              onSearch={() =>
                navigation.navigate('SearchTitles')
              }
              onSettings={() =>
                navigation.navigate('Settings')
              }
              onEdit={(entryId) =>
                navigation.navigate('EditLibrary',{
                 entryId,
               })
              }
              onPreviousPage={loadPreviousPage}
              onNextPage={loadNextPage}
            />
          )}
        </Stack.Screen>

        {/* Keep the existing search screen. */}
        <Stack.Screen
          name="SearchTitles"
          component={SearchTitlesRoute}
        />

        <Stack.Screen name="TitleDetails">
          {({ route, navigation }) => (
            <TitleDetailsScreen
              title={route.params.title}
              onBack={() => navigation.goBack()}
              onAdd={async (status) => {
                await createLibraryEntry(
                  route.params.title.id,
                  status
                );
                navigation.navigate('Home');
              }}
            />
          )}
        </Stack.Screen>

        {/* Open the selected library entry for editing. */}
        <Stack.Screen name="EditLibrary">
          {({ route, navigation }) => {
            const selectedEntry = entries.find(
              (entry) => entry.id === route.params.entryId
            );

            return (
              <EditLibraryScreen
                entry={selectedEntry}
                onBack={() =>navigation.goBack()}
                onSave={async (updatedEntry) => {
                  // Stay on this screen if the API request fails.
                  await saveLibraryEntry(updatedEntry);

                  // Return to the library after a successful save.
                  navigation.goBack();
                }}
                onDelete={async (entryId) => {
                  await removeLibraryEntry(entryId);
                  navigation.goBack();
                }}
              />
            );
          }}
        </Stack.Screen>

        <Stack.Screen name="Settings">
          {({ navigation }) => (
            <SettingsScreen
              onBack={() =>navigation.goBack()}
              onManageTitles={() =>
                navigation.navigate('AdminTitles')
              }
              onSignedOut={async () => {
                await clearToken();
                clearLibrary();
                navigation.reset({
                  index: 0,
                  routes: [
                    {
                      name: 'Login',
                    },
                  ],
                });
              }}
            />
          )}
        </Stack.Screen>

        <Stack.Screen name="AdminTitles">
          {({ navigation }) => (
            <AdminTitlesScreen
              onBack={() => navigation.goBack()}
            />
          )}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}
