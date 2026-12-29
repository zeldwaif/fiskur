import { createContext, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from "react";
import { appConfig } from "@/app/config";
import { loadPersisted, savePersisted, storageKeys, makeId, type SaveFailure } from "./persistence";
import { deletePhoto, putPhotoFromDataUrl, isPhotoStoreAvailable } from "./photoStore";
import type { SavedLocation, NewSavedLocation } from "@/features/locations/types";
import { isSavedLocationArray } from "@/features/locations/types";
import type { CatchLog, NewCatchLog } from "@/features/catches/types";
import { isCatchLogArray } from "@/features/catches/types";
import type { Profile, Friend, NewFriend } from "@/features/profile/types";
import { isProfile, isFriendArray, defaultProfile } from "@/features/profile/types";

// Re-export so existing imports of SavedLocation from the store keep working.
export type { SavedLocation };

/** The user's own data, as exported, imported or reset from Settings. */
export interface UserData {
  savedLocations: SavedLocation[];
  catches: CatchLog[];
  profile: Profile;
  friends: Friend[];
}

interface AppState {
  selectedLocationId: string | null;
  activeMapLayers: string[];
  savedLocations: SavedLocation[];
  catches: CatchLog[];
  profile: Profile;
  friends: Friend[];
}

type Action =
  | { type: "SELECT_LOCATION"; id: string | null }
  | { type: "TOGGLE_LAYER"; id: string }
  | { type: "SET_LAYERS"; ids: string[] }
  | { type: "ADD_SAVED_LOCATION"; location: SavedLocation }
  | { type: "RENAME_SAVED_LOCATION"; id: string; name: string }
  | { type: "REMOVE_SAVED_LOCATION"; id: string }
  | { type: "ADD_CATCH"; entry: CatchLog }
  | { type: "REMOVE_CATCH"; id: string }
  | { type: "UPDATE_CATCH"; id: string; patch: Partial<CatchLog> }
  | { type: "REPLACE_DATA"; data: UserData }
  | { type: "UPDATE_PROFILE"; patch: Partial<Profile> }
  | { type: "ADD_FRIEND"; friend: Friend }
  | { type: "REMOVE_FRIEND"; id: string };

const initialState: AppState = {
  selectedLocationId: null,
  activeMapLayers: ["saved-locations", "my-catches"],
  // Domain data is hydrated from localStorage on first render (see below).
  savedLocations: loadPersisted(storageKeys.savedLocations, isSavedLocationArray, []),
  catches: loadPersisted(storageKeys.catches, isCatchLogArray, []),
  profile: loadPersisted(storageKeys.profile, isProfile, defaultProfile),
  friends: loadPersisted(storageKeys.friends, isFriendArray, []),
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "SELECT_LOCATION":
      return { ...state, selectedLocationId: action.id };
    case "TOGGLE_LAYER":
      return {
        ...state,
        activeMapLayers: state.activeMapLayers.includes(action.id)
          ? state.activeMapLayers.filter((l) => l !== action.id)
          : [...state.activeMapLayers, action.id],
      };
    case "SET_LAYERS":
      return { ...state, activeMapLayers: action.ids };
    case "ADD_SAVED_LOCATION":
      return { ...state, savedLocations: [action.location, ...state.savedLocations] };
    case "RENAME_SAVED_LOCATION":
      return {
        ...state,
        savedLocations: state.savedLocations.map((l) =>
          l.id === action.id ? { ...l, name: action.name } : l,
        ),
      };
    case "REMOVE_SAVED_LOCATION":
      return {
        ...state,
        savedLocations: state.savedLocations.filter((l) => l.id !== action.id),
        selectedLocationId: state.selectedLocationId === action.id ? null : state.selectedLocationId,
      };
    case "ADD_CATCH":
      return { ...state, catches: [action.entry, ...state.catches] };
    case "REMOVE_CATCH":
      return { ...state, catches: state.catches.filter((c) => c.id !== action.id) };
    case "UPDATE_CATCH":
      return { ...state, catches: state.catches.map((c) => (c.id === action.id ? { ...c, ...action.patch } : c)) };
    case "REPLACE_DATA":
      return { ...state, ...action.data, selectedLocationId: null };
    case "UPDATE_PROFILE":
      return { ...state, profile: { ...state.profile, ...action.patch } };
    case "ADD_FRIEND":
      return { ...state, friends: [action.friend, ...state.friends] };
    case "REMOVE_FRIEND":
      return { ...state, friends: state.friends.filter((f) => f.id !== action.id) };
    default:
      return state;
  }
}

interface AppStoreValue extends AppState {
  config: typeof appConfig;
  dispatch: React.Dispatch<Action>;
  /**
   * Set when a write to durable storage failed. Non-null means what's on screen is NOT
   * safely saved, and the UI is obliged to say so rather than pretend it persisted.
   */
  storageError: SaveFailure | null;
  dismissStorageError: () => void;
  // Domain action creators — features call these instead of dispatching raw actions.
  addSavedLocation: (input: NewSavedLocation) => SavedLocation;
  renameSavedLocation: (id: string, name: string) => void;
  removeSavedLocation: (id: string) => void;
  addCatch: (input: NewCatchLog) => CatchLog;
  removeCatch: (id: string) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  addFriend: (input: NewFriend) => Friend;
  removeFriend: (id: string) => void;
  /** Swap in a whole data set (import) — the caller has already validated it. */
  replaceData: (data: UserData) => void;
}

const AppStoreContext = createContext<AppStoreValue | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [storageError, setStorageError] = useState<SaveFailure | null>(null);

  // One-time migration: catches saved before photos moved to IndexedDB carry their photo
  // inline as a data: URL. Move each one into IndexedDB and keep only the id, which frees
  // the localStorage space those photos were eating.
  useEffect(() => {
    if (!isPhotoStoreAvailable()) return;
    const legacy = state.catches.filter((c) => c.photoDataUrl && !c.photoId);
    if (legacy.length === 0) return;
    let alive = true;
    (async () => {
      for (const c of legacy) {
        try {
          const photoId = await putPhotoFromDataUrl(c.photoDataUrl!);
          if (alive) dispatch({ type: "UPDATE_CATCH", id: c.id, patch: { photoId, photoDataUrl: undefined } });
        } catch {
          // Leave it inline; it still displays, and the next launch will try again.
        }
      }
    })();
    return () => { alive = false; };
    // Run once on mount; later catches are written to IndexedDB directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist domain data whenever it changes. Keeping this here (not in each feature)
  // means every writer goes through the same durable path automatically — including
  // the failure path, so a full quota can never quietly drop a catch.
  useEffect(() => {
    const result = savePersisted(storageKeys.savedLocations, state.savedLocations);
    if (!result.ok) setStorageError(result.reason);
  }, [state.savedLocations]);
  useEffect(() => {
    const result = savePersisted(storageKeys.catches, state.catches);
    if (!result.ok) setStorageError(result.reason);
  }, [state.catches]);
  useEffect(() => {
    const result = savePersisted(storageKeys.profile, state.profile);
    if (!result.ok) setStorageError(result.reason);
  }, [state.profile]);
  useEffect(() => {
    const result = savePersisted(storageKeys.friends, state.friends);
    if (!result.ok) setStorageError(result.reason);
  }, [state.friends]);

  const value = useMemo<AppStoreValue>(
    () => ({
      ...state,
      config: appConfig,
      dispatch,
      storageError,
      dismissStorageError: () => setStorageError(null),
      addSavedLocation: (input) => {
        const location: SavedLocation = { ...input, id: makeId("loc"), createdAt: new Date().toISOString() };
        dispatch({ type: "ADD_SAVED_LOCATION", location });
        return location;
      },
      renameSavedLocation: (id, name) => dispatch({ type: "RENAME_SAVED_LOCATION", id, name }),
      removeSavedLocation: (id) => dispatch({ type: "REMOVE_SAVED_LOCATION", id }),
      addCatch: (input) => {
        const entry: CatchLog = { ...input, id: makeId("catch"), createdAt: new Date().toISOString() };
        dispatch({ type: "ADD_CATCH", entry });
        return entry;
      },
      removeCatch: (id) => {
        const photoId = state.catches.find((c) => c.id === id)?.photoId;
        dispatch({ type: "REMOVE_CATCH", id });
        if (photoId) deletePhoto(photoId).catch(() => {});
      },
      updateProfile: (patch) => dispatch({ type: "UPDATE_PROFILE", patch }),
      addFriend: (input) => {
        const friend: Friend = { ...input, id: makeId("friend"), addedAt: new Date().toISOString() };
        dispatch({ type: "ADD_FRIEND", friend });
        return friend;
      },
      removeFriend: (id) => dispatch({ type: "REMOVE_FRIEND", id }),
      replaceData: (data) => dispatch({ type: "REPLACE_DATA", data }),
    }),
    [state, storageError],
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppStoreValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error("useAppStore must be used within AppStoreProvider");
  return ctx;
}
