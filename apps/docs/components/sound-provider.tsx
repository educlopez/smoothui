"use client";

import { CLASSIC_SAMPLES } from "@docs/lib/classic-sounds";
import {
  type DocsSoundCollection,
  FOLEY_SAMPLES,
} from "@docs/lib/foley-sounds";
import {
  InterfaceSoundProvider,
  SOUND_COLLECTIONS,
  type SoundCollection,
  type SoundCue,
  SoundScope,
  useInterfaceSound,
} from "@repo/smoothui/components/interface-sounds";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

interface SoundContextValue {
  collection: DocsSoundCollection;
  enabled: boolean;
  setCollection: (collection: DocsSoundCollection) => void;
  setEnabled: (value: boolean) => void;
  /** True on touch / coarse-pointer devices, where UI sound is suppressed. */
  suppressed: boolean;
}

const SoundContext = createContext<SoundContextValue>({
  collection: "classic",
  enabled: false,
  setCollection: () => undefined,
  setEnabled: () => {
    // no-op default
  },
  suppressed: false,
});

const STORAGE_KEY = "sui-sound";
const COLLECTION_KEY = "sui-sound-collection";
const samplesByCollection = { classic: CLASSIC_SAMPLES, foley: FOLEY_SAMPLES };

function readCollection(input: string | null): DocsSoundCollection {
  if (input === "foley" || input === "classic") {
    return input;
  }
  return input && Object.hasOwn(SOUND_COLLECTIONS, input)
    ? (input as SoundCollection)
    : "classic";
}

export function SoundProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabledState] = useState(false);
  const [suppressed, setSuppressed] = useState(false);

  const [collection, setCollectionState] =
    useState<DocsSoundCollection>("classic");
  useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)");
    const sync = () => {
      setSuppressed(coarse.matches);
      try {
        setCollectionState(
          readCollection(localStorage.getItem(COLLECTION_KEY))
        );
        setEnabledState(localStorage.getItem(STORAGE_KEY) === "on");
      } catch {
        // Storage can be blocked in embedded demos.
      }
    };
    sync();
    const onStorage = ({ key }: StorageEvent) => {
      if (!key || key === STORAGE_KEY || key === COLLECTION_KEY) {
        sync();
      }
    };
    window.addEventListener("storage", onStorage);
    coarse.addEventListener("change", sync);
    return () => {
      window.removeEventListener("storage", onStorage);
      coarse.removeEventListener("change", sync);
    };
  }, []);

  const setCollection = useCallback((next: DocsSoundCollection) => {
    setCollectionState(next);
    try {
      localStorage.setItem(COLLECTION_KEY, next);
    } catch {
      // The current tab still has the preference.
    }
  }, []);

  const updateEnabled = useCallback((next: boolean) => {
    setEnabledState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo(
    () => ({
      collection,
      enabled: enabled && !suppressed,
      setCollection,
      setEnabled: updateEnabled,
      suppressed,
    }),
    [collection, enabled, setCollection, suppressed, updateEnabled]
  );
  const sampled = collection === "classic" || collection === "foley";
  return (
    <SoundContext.Provider value={value}>
      <InterfaceSoundProvider
        collection={sampled ? "studio" : collection}
        enabled={value.enabled}
        samples={sampled ? samplesByCollection[collection] : undefined}
        volume={0.45}
      >
        <SoundScope>{children}</SoundScope>
      </InterfaceSoundProvider>
    </SoundContext.Provider>
  );
}

export function useSoundToggle() {
  return useContext(SoundContext);
}

const legacyCues: Partial<Record<string, SoundCue>> = {
  "/sounds/button.wav": "press",
  "/sounds/celebration.wav": "success",
  "/sounds/toggle_on.wav": "toggle-on",
};

/** Bridges the existing home handlers without coupling this change to a home redesign. */
export function useUiSound(source: string, _volume?: number) {
  const play = useInterfaceSound();
  return useCallback(
    (options?: { forceSoundEnabled?: boolean }) => {
      const cue = legacyCues[source];
      if (cue) {
        play(cue, { preview: options?.forceSoundEnabled });
      }
    },
    [play, source]
  );
}
