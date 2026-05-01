import { create } from 'zustand';

const isSupported =
  typeof window !== 'undefined' && 'speechSynthesis' in window;

interface SpeechState {
  playingKey: string | null;
  isSupported: boolean;
  speak: (key: string, text: string, lang: string) => void;
  stop: () => void;
}

export const useSpeechStore = create<SpeechState>((set, get) => ({
  playingKey: null,
  isSupported,
  stop: () => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    set({ playingKey: null });
  },
  speak: (key, text, lang) => {
    if (!isSupported) return;
    // Toggle off if same key is already playing
    if (get().playingKey === key) {
      window.speechSynthesis.cancel();
      set({ playingKey: null });
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.onend = () => {
      if (get().playingKey === key) set({ playingKey: null });
    };
    utterance.onerror = () => {
      if (get().playingKey === key) set({ playingKey: null });
    };
    set({ playingKey: key });
    window.speechSynthesis.speak(utterance);
  },
}));
