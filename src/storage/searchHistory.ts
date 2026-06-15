import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@mytube/searchHistory';
const CAP = 12;

export async function getSearchHistory(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export async function addSearchHistory(query: string): Promise<void> {
  const q = query.trim();
  if (!q) return;
  try {
    const list = await getSearchHistory();
    const deduped = list.filter((x) => x.toLowerCase() !== q.toLowerCase());
    await AsyncStorage.setItem(KEY, JSON.stringify([q, ...deduped].slice(0, CAP)));
  } catch {
    // bỏ qua
  }
}

export async function removeSearchHistory(query: string): Promise<void> {
  try {
    const list = await getSearchHistory();
    await AsyncStorage.setItem(
      KEY,
      JSON.stringify(list.filter((x) => x !== query))
    );
  } catch {
    // bỏ qua
  }
}
