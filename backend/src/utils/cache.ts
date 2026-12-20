interface CacheEntry<DataType> {
  data: DataType;
  expiresAt: number;
}

export class Cache<DataType> {
  private storage = new Map<string, CacheEntry<DataType>>();

  constructor(
    private expirationTimeMs: number,
    private maximumEntries = 200
  ) {}

  // Retrieve cached data
  get(key: string) {
    const entry = this.storage.get(key);

    if (!entry) {
      return undefined;
    }

    if (Date.now() >= entry.expiresAt) {
      this.storage.delete(key);
      return undefined;
    }

    return entry.data;
  }

  // Store data with expiration
  set(key: string, data: DataType) {
    if (!this.storage.has(key) && this.storage.size >= this.maximumEntries) {
      const oldestKey = this.storage.keys().next().value;

      if (oldestKey !== undefined) {
        this.storage.delete(oldestKey);
      }
    }

    this.storage.set(key, {
      data,
      expiresAt: Date.now() + this.expirationTimeMs
    });
  }

  // Remove a specific cached entry
  delete(key: string) {
    return this.storage.delete(key);
  }

  // Remove all cached data
  clear() {
    this.storage.clear();
  }
}