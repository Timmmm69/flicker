/**
 * Simple cache service for dashboard data
 * Uses Map with TTL for reliable caching
 */
class CacheService {
  private cache = new Map<string, { data: any; expires: number }>();
  private defaultTTL = 60 * 1000; // 60 seconds

  /**
   * Cache wrapper for expensive operations
   */
  async cacheDashboardData<T>(
    key: string,
    operation: () => Promise<T>,
    ttl: number = this.defaultTTL
  ): Promise<T> {
    const now = Date.now();
    const cached = this.cache.get(key);
    
    // Return cached data if still valid
    if (cached && cached.expires > now) {
      return cached.data as T;
    }
    
    // Execute operation and cache result
    const data = await operation();
    this.cache.set(key, {
      data,
      expires: now + ttl
    });
    
    // Clean expired entries periodically
    this.cleanExpired();
    
    return data;
  }

  /**
   * Clear cache when data changes
   */
  invalidateCache() {
    this.cache.clear();
  }

  /**
   * Clear specific company cache
   */
  invalidateCompanyCache(companyId: string) {
    const keysToDelete: string[] = [];
    const keys = Array.from(this.cache.keys());
    for (const key of keys) {
      if (key.includes(companyId)) {
        keysToDelete.push(key);
      }
    }
    keysToDelete.forEach(key => this.cache.delete(key));
  }

  /**
   * Clear specific department cache
   */
  invalidateDepartmentCache(departmentId: string) {
    const keysToDelete: string[] = [];
    const keys = Array.from(this.cache.keys());
    for (const key of keys) {
      if (key.includes(departmentId)) {
        keysToDelete.push(key);
      }
    }
    keysToDelete.forEach(key => this.cache.delete(key));
  }

  /**
   * Clean expired entries
   */
  private cleanExpired() {
    const now = Date.now();
    const entries = Array.from(this.cache.entries());
    for (const [key, value] of entries) {
      if (value.expires <= now) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    this.cleanExpired();
    return {
      cacheSize: this.cache.size,
      keys: Array.from(this.cache.keys()),
    };
  }
}

export const cacheService = new CacheService();