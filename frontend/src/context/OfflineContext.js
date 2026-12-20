import { createContext } from 'react';

/**
 * Nilai: { isOffline, offlineSession, queue, pendingCount, failedCount, syncing, syncVersion,
 *          enqueue(item), discard(clientUuid), syncNow(), storageAvailable }
 */
export const OfflineContext = createContext(null);
