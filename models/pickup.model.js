const prisma = require("../lib/prisma");
const cache = require("../utils/cache");

const PICKUP_HOURS_CACHE_KEY = "pickup_hours:all";

const Pickup = {
  async findAllHours() {
    return await cache.remember(PICKUP_HOURS_CACHE_KEY, 86400, async () => {
      return await prisma.pickupHours.findMany();
    });
  },

  async getTodayHours() {
    const day = new Date()
      .toLocaleDateString("en-US", { weekday: "long" })
      .toUpperCase();

    const allHours = await this.findAllHours();
    return allHours.find((h) => h.day === day) || null;
  },

  async isWithinHours() {
    const hours = await this.getTodayHours();
    if (!hours || hours.isClosed) return false;

    const currentTime = new Date().toTimeString().slice(0, 5);
    return currentTime >= hours.opensAt && currentTime <= hours.closesAt;
  },

  async bustCache() {
    await cache.del(PICKUP_HOURS_CACHE_KEY);
  },
};

module.exports = Pickup;