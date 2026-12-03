"use client";

import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  DEFAULT_PROFILE_ID,
  DEFAULT_SETTINGS_ID,
  db,
  ensureBaseRecords,
} from "@/lib/db/schema";

export function useAppBootstrap() {
  const [initialized, setInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    ensureBaseRecords()
      .then(() => {
        if (active) setInitialized(true);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not open local browser storage (IndexedDB)."
          );
          setInitialized(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const profile = useLiveQuery(() => db.profile.get(DEFAULT_PROFILE_ID), []);
  const settings = useLiveQuery(() => db.settings.get(DEFAULT_SETTINGS_ID), []);

  return {
    profile,
    settings,
    isLoading: !initialized || (error === null && (!profile || !settings)),
    error,
  };
}
