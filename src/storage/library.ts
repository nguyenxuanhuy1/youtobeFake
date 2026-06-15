import AsyncStorage from '@react-native-async-storage/async-storage';
import { Video } from '@/types';

export type ListKey = 'history' | 'watchLater' | 'liked' | 'saved';

const PREFIX = '@mytube/';
const CAP = 200; // giới hạn số mục để không phình bộ nhớ

async function read(key: ListKey): Promise<Video[]> {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as Video[]) : [];
  } catch {
    return [];
  }
}

async function write(key: ListKey, list: Video[]): Promise<void> {
  try {
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify(list.slice(0, CAP)));
  } catch {
    // bỏ qua lỗi ghi
  }
}

export async function getList(key: ListKey): Promise<Video[]> {
  return read(key);
}

/** Thêm video lên đầu danh sách, loại trùng theo id. */
export async function addToList(key: ListKey, video: Video): Promise<void> {
  const list = await read(key);
  const deduped = list.filter((v) => v.id !== video.id);
  await write(key, [video, ...deduped]);
}

export async function removeFromList(key: ListKey, id: string): Promise<void> {
  const list = await read(key);
  await write(
    key,
    list.filter((v) => v.id !== id)
  );
}

export async function isInList(key: ListKey, id: string): Promise<boolean> {
  const list = await read(key);
  return list.some((v) => v.id === id);
}

/** Bật/tắt 1 video trong danh sách; trả về trạng thái mới (true = đang có). */
export async function toggleInList(key: ListKey, video: Video): Promise<boolean> {
  const exists = await isInList(key, video.id);
  if (exists) {
    await removeFromList(key, video.id);
    return false;
  }
  await addToList(key, video);
  return true;
}

export async function clearList(key: ListKey): Promise<void> {
  await write(key, []);
}
