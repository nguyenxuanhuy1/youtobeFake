import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { getTracks, saveTracks, Track } from '@/storage/music';

type MusicContextValue = {
  tracks: Track[];
  currentId: string | null;
  playing: boolean;
  currentTime: number;
  duration: number;
  playTrack: (t: Track) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seekTo: (s: number) => void;
  addTracks: (items: { uri: string; name: string }[]) => Promise<void>;
  removeTrack: (id: string) => Promise<void>;
};

const MusicContext = createContext<MusicContextValue | null>(null);

export function MusicProvider({ children }: { children: React.ReactNode }) {
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);

  // Bật phát nền: tắt màn hình / chuyển app vẫn chạy
  useEffect(() => {
    setAudioModeAsync({
      shouldPlayInBackground: true,
      playsInSilentMode: true,
      interruptionMode: 'doNotMix',
    }).catch(() => {});
  }, []);

  useEffect(() => {
    getTracks().then(setTracks);
  }, []);

  const playTrack = useCallback(
    (t: Track) => {
      player.replace({ uri: t.uri });
      player.play();
      setCurrentId(t.id);
    },
    [player]
  );

  const currentIndex = tracks.findIndex((t) => t.id === currentId);

  const next = useCallback(() => {
    if (tracks.length === 0) return;
    const i = currentIndex < 0 ? 0 : (currentIndex + 1) % tracks.length;
    playTrack(tracks[i]);
  }, [tracks, currentIndex, playTrack]);

  const prev = useCallback(() => {
    if (tracks.length === 0) return;
    const i = currentIndex <= 0 ? tracks.length - 1 : currentIndex - 1;
    playTrack(tracks[i]);
  }, [tracks, currentIndex, playTrack]);

  const toggle = useCallback(() => {
    if (status.playing) player.pause();
    else player.play();
  }, [status.playing, player]);

  const seekTo = useCallback((s: number) => player.seekTo(s), [player]);

  // Tự chuyển bài khi hết
  useEffect(() => {
    if (status.didJustFinish) next();
  }, [status.didJustFinish]); // eslint-disable-line react-hooks/exhaustive-deps

  const addTracks = useCallback(async (items: { uri: string; name: string }[]) => {
    setTracks((prev) => {
      const base = Date.now();
      const newOnes: Track[] = items.map((it, i) => ({
        id: `${base}-${i}`,
        uri: it.uri,
        name: it.name,
      }));
      const merged = [...prev, ...newOnes];
      saveTracks(merged);
      return merged;
    });
  }, []);

  const removeTrack = useCallback(
    async (id: string) => {
      if (id === currentId) {
        player.pause();
        setCurrentId(null);
      }
      setTracks((prev) => {
        const merged = prev.filter((t) => t.id !== id);
        saveTracks(merged);
        return merged;
      });
    },
    [currentId, player]
  );

  const value = useMemo(
    () => ({
      tracks,
      currentId,
      playing: status.playing,
      currentTime: status.currentTime ?? 0,
      duration: status.duration ?? 0,
      playTrack,
      toggle,
      next,
      prev,
      seekTo,
      addTracks,
      removeTrack,
    }),
    [
      tracks,
      currentId,
      status.playing,
      status.currentTime,
      status.duration,
      playTrack,
      toggle,
      next,
      prev,
      seekTo,
      addTracks,
      removeTrack,
    ]
  );

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
}

export function useMusic(): MusicContextValue {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error('useMusic phải dùng bên trong <MusicProvider>');
  return ctx;
}
