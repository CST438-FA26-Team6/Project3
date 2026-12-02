import type { TitleSearchResult } from '../types/title';

export type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  SearchTitles: undefined;
  TitleDetails: { title: TitleSearchResult };
  EditLibrary: { entryId: number };
  Settings: undefined;
  AdminTitles: undefined;
  AdminUsers: undefined;
};
