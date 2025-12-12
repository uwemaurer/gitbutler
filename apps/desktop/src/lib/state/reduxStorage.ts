import { openDB } from 'idb';
import type { PersistConfig, Storage } from 'redux-persist';

export function createPersistConfig(
	reducerPath: string
): PersistConfig<any, any, any, any> & { deserialize?: boolean } {
	const storage = storageWithLogging(createIdbStorage());
	return {
		key: reducerPath,
		storage,
		// don't convert to JSON string, because the storage implementation can handle objects (not just strings)
		serialize: false,
		deserialize: false
	};
}
/**
 * Calculates the size of a value in bytes.
 */
function calculateSize(value: unknown): number {
	if (typeof value === 'string') {
		return new Blob([value]).size;
	}
	try {
		return new Blob([JSON.stringify(value)]).size;
	} catch {
		return 0;
	}
}

/**
 * Formats size in bytes to a human-readable string (bytes and KB).
 */
function formatSize(bytes: number): string {
	const kb = (bytes / 1024).toFixed(2);
	return `${bytes} bytes (${kb} KB)`;
}

/**
 * Wraps storage with logging to track operation time and data size.
 */
export function storageWithLogging(baseStorage: Storage): Storage {
	return {
		getItem: async (key: string, ...args: Array<any>): Promise<any> => {
			const startTime = performance.now();
			const result = await baseStorage.getItem(key, ...args);
			const duration = performance.now() - startTime;

			try {
				if (result !== null && result !== undefined) {
					const sizeBytes = calculateSize(result);
					console.warn(`[storage] getItem: ${key}`, {
						size: formatSize(sizeBytes),
						duration: `${duration.toFixed(2)} ms`,
						key
					});
				} else {
					console.warn(`[storage] getItem: ${key}`, {
						result: 'null/undefined',
						duration: `${duration.toFixed(2)} ms`,
						key
					});
				}
			} catch (error) {
				console.error(`[storage] Failed to log getItem metrics for ${key}`, {
					key,
					error: error instanceof Error ? error.message : String(error)
				});
			}

			return result;
		},
		setItem: async (key: string, value: any, ...args: Array<any>): Promise<any> => {
			const startTime = performance.now();
			const result = await baseStorage.setItem(key, value, ...args);
			const duration = performance.now() - startTime;

			try {
				const sizeBytes = calculateSize(value);
				console.warn(`[storage] setItem: ${key}`, {
					size: formatSize(sizeBytes),
					duration: `${duration.toFixed(2)} ms`,
					key
				});
			} catch (error) {
				console.error(`[storage] Failed to log setItem metrics for ${key}`, {
					key,
					error: error instanceof Error ? error.message : String(error)
				});
			}

			return result;
		},
		removeItem: async (key: string, ...args: Array<any>): Promise<any> => {
			const startTime = performance.now();
			const result = await baseStorage.removeItem(key, ...args);
			const duration = performance.now() - startTime;

			console.warn(`[storage] removeItem: ${key}`, {
				duration: `${duration.toFixed(2)} ms`,
				key
			});

			return result;
		}
	};
}

/**
 * Creates a redux-persist Storage backed by IndexedDB.
 */
export function createIdbStorage(
	dbName = 'gitbutler-persist',
	storeName = 'redux-persist'
): Storage {
	const dbPromise = openDB(dbName, 1, {
		upgrade(db) {
			if (!db.objectStoreNames.contains(storeName)) {
				db.createObjectStore(storeName);
			}
		}
	});

	return {
		getItem: async (key: string): Promise<string | null> => {
			const db = await dbPromise;
			const tx = db.transaction(storeName, 'readonly');
			const result = await tx.objectStore(storeName).get(key);
			await tx.done;
			return result || null;
		},
		setItem: async (key: string, value: any): Promise<void> => {
			const db = await dbPromise;
			const tx = db.transaction(storeName, 'readwrite');
			await tx.objectStore(storeName).put(value, key);
			await tx.done;
		},
		removeItem: async (key: string): Promise<void> => {
			const db = await dbPromise;
			const tx = db.transaction(storeName, 'readwrite');
			await tx.objectStore(storeName).delete(key);
			await tx.done;
		}
	};
}
