import AsyncStorage from '@react-native-async-storage/async-storage';

export type Track = { id: string; uri: string; name: string };

const KEY = '@mytube/music';

export async function getTracks(): Promise<Track[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Track[]) : [];
  } catch {
    return [];
  }
}

export async function saveTracks(list: Track[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // bỏ qua
  }
}
