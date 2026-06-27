import redis from '../config/redis.js';

export const acquireLock = async (key, ttlSeconds = 5) => {
  const lockKey = `lock:${key}`;
  const value = Math.random().toString(36).substring(2);

  // Set if Not Exists (NX) with Expiry Time in Seconds (EX)
  const result = await redis.set(lockKey, value, 'EX', ttlSeconds, 'NX');
  if (result === 'OK') {
    return {
      release: async () => {
        // Atomic release script to ensure we only delete the lock we own
        const luaScript = `
          if redis.call("get", KEYS[1]) == ARGV[1] then
            return redis.call("del", KEYS[1])
          else
            return 0
          end
        `;
        try {
          await redis.eval(luaScript, 1, lockKey, value);
        } catch (err) {
          console.error(`Error releasing Redis lock for key ${lockKey}:`, err);
        }
      }
    };
  }
  return null; // Could not acquire lock
};
