const cache = require("../utils/cache");
const { prisma } = require("../config/config.inc");

class SettingService {
  static async get(key, defaultValue = null) {
    const settings = await cache.remember("settings", 86400, async () => {
      return await prisma.setting.findMany();
    });

    if (!Array.isArray(settings)) return defaultValue;

    const setting = settings.find((item) => item.type === key);

    return setting ? setting.value : defaultValue;
  }
  static async clearCache() {
    await cache.del("settings");
  }
}

module.exports = SettingService;