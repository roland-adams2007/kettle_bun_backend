const { redis } = require("../config/config.inc");

const DEFAULT_TTL = 86400;

const cache = {
  async set(key, data, seconds = DEFAULT_TTL) {
    try {
      const value = JSON.stringify(data, (_, v) =>
        typeof v === "bigint" ? v.toString() : v,
      );
      await redis.set(key, value, "EX", seconds);
      return true;
    } catch (err) {
      console.error("CACHE SET error:", err.message);
      return false;
    }
  },

  async setIfNotExists(key, data, seconds = DEFAULT_TTL) {
    try {
      const value = JSON.stringify(data, (_, v) =>
        typeof v === "bigint" ? v.toString() : v,
      );
      const result = await redis.set(key, value, "EX", seconds, "NX");
      return result === "OK";
    } catch (err) {
      console.error("CACHE SETNX error:", err.message);
      return false;
    }
  },

  async get(key) {
    try {
      const value = await redis.get(key);
      if (!value) return null;
      return JSON.parse(value);
    } catch (err) {
      console.error("CACHE GET error:", err.message);
      return null;
    }
  },

  async update(key, data, seconds = DEFAULT_TTL) {
    try {
      const exists = await redis.exists(key);
      if (!exists) return false;

      await redis.set(key, JSON.stringify(data), "EX", seconds);
      return true;
    } catch (err) {
      console.error("CACHE UPDATE error:", err.message);
      return false;
    }
  },

  async del(key) {
    try {
      await redis.del(key);
      return true;
    } catch (err) {
      console.error("CACHE DEL error:", err.message);
      return false;
    }
  },

  async exists(key) {
    try {
      const exists = await redis.exists(key);
      return exists === 1;
    } catch (err) {
      return false;
    }
  },

  async remember(key, seconds = DEFAULT_TTL, callback) {
    try {
      const cached = await this.get(key);
      if (cached !== null) {
        return cached;
      }
      const freshData = await callback();
      if (freshData !== undefined && freshData !== null) {
        await this.set(key, freshData, seconds);
      }
      return freshData;
    } catch (err) {
      return await callback();
    }
  },
};

module.exports = cache;