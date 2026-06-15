import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Video } from '@/types';

type PlayerContextValue = {
  video: Video | null;
  expanded: boolean;
  /** Mở video (phát toàn màn hình). */
  open: (video: Video) => void;
  /** Thu nhỏ về mini-player (vẫn phát). */
  minimize: () => void;
  /** Phóng to lại từ mini-player. */
  expand: () => void;
  /** Đóng hẳn, dừng phát. */
  close: () => void;
};

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [video, setVideo] = useState<Video | null>(null);
  const [expanded, setExpanded] = useState(false);

  const open = useCallback((v: Video) => {
    setVideo(v);
    setExpanded(true);
  }, []);

  const minimize = useCallback(() => setExpanded(false), []);
  const expand = useCallback(() => setExpanded(true), []);
  const close = useCallback(() => {
    setVideo(null);
    setExpanded(false);
  }, []);

  const value = useMemo(
    () => ({ video, expanded, open, minimize, expand, close }),
    [video, expanded, open, minimize, expand, close]
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer phải dùng bên trong <PlayerProvider>');
  return ctx;
}
