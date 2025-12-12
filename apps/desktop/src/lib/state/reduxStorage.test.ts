import { createIdbStorage } from '$lib/state/reduxStorage';
import { describe, expect, test, beforeEach, afterEach } from 'vitest';

describe('createIdbStorage', () => {
	let storage: ReturnType<typeof createIdbStorage>;
	let testDbName: string;
	let testStoreName: string;

	beforeEach(() => {
		// Use unique database name for each test to avoid conflicts
		testDbName = `test-db-${Date.now()}-${Math.random()}`;
		testStoreName = 'test-store';
		storage = createIdbStorage(testDbName, testStoreName);
	});

	afterEach(async () => {
		// Clean up: delete the test database
		try {
			const db = indexedDB.open(testDbName, 1);
			db.onsuccess = () => {
				db.result.close();
				indexedDB.deleteDatabase(testDbName);
			};
		} catch {
			// Ignore cleanup errors
		}
	});

	test('should create a storage instance', () => {
		expect(storage).toBeDefined();
		expect(storage.getItem).toBeDefined();
		expect(storage.setItem).toBeDefined();
		expect(storage.removeItem).toBeDefined();
	});


	test('should store and retrieve a complex object', async () => {
		const key = 'test-key-json';
		const value = { foo: 'bar', number: 42, nested: { deep: 'value' } };

		await storage.setItem(key, value);
		const result = await storage.getItem(key);

		expect(result).toEqual(value);
	});

	test('should return null for non-existent key', async () => {
		const result = await storage.getItem('non-existent-key');
		expect(result).toBeNull();
	});

	test('should update existing value', async () => {
		const key = 'test-key';
		const value1 = { test: 'value1' };
		const value2 = { test: 'value2' };

		await storage.setItem(key, value1);
		const result1 = await storage.getItem(key);
		expect(result1).toEqual(value1);

		await storage.setItem(key, value2);
		const result2 = await storage.getItem(key);
		expect(result2).toEqual(value2);
	});

	test('should remove an item', async () => {
		const key = 'test-key';
		const value = { test: 'abc' };

		await storage.setItem(key, value);
		const resultBefore = await storage.getItem(key);
		expect(resultBefore).toEqual(value);

		await storage.removeItem(key);
		const resultAfter = await storage.getItem(key);
		expect(resultAfter).toBeNull();
	});

	test('should handle multiple keys independently', async () => {
		const key1 = 'key1';
		const value1 = { test: 'value1' };
		const key2 = 'key2';
		const value2 = { test: 'value2' };

		await storage.setItem(key1, value1);
		await storage.setItem(key2, value2);

		const result1 = await storage.getItem(key1);
		const result2 = await storage.getItem(key2);

		expect(result1).toEqual(value1);
		expect(result2).toEqual(value2);
	});

	test('should use default database and store names when not provided', () => {
		const defaultStorage = createIdbStorage();
		expect(defaultStorage).toBeDefined();
		expect(defaultStorage.getItem).toBeDefined();
		expect(defaultStorage.setItem).toBeDefined();
		expect(defaultStorage.removeItem).toBeDefined();
	});

	test('should handle empty object values', async () => {
		const key = 'empty-key';
		const value = {};

		await storage.setItem(key, value);
		const result = await storage.getItem(key);

		expect(result).toEqual(value);
	});

	test('should handle large object values', async () => {
		const key = 'large-key';
		const value = { data: 'x'.repeat(10000) }; // 10KB string in object

		await storage.setItem(key, value);
		const result = await storage.getItem(key);

		expect(result).toEqual(value);
	});

	test('should handle special characters in keys and object values', async () => {
		const key = 'key-with-special-chars-!@#$%^&*()';
		const value = { test: 'value-with-special-chars-!@#$%^&*()', special: '!@#$%^&*()' };

		await storage.setItem(key, value);
		const result = await storage.getItem(key);

		expect(result).toEqual(value);
	});
});
