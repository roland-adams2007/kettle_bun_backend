const prisma = require("../lib/prisma");
const cache = require("../utils/cache");
const Pickup = require("./pickup.model");

const CACHE_KEY = "areas:all";

const Area = {
  async findAll() {
    return await cache.remember(CACHE_KEY, 86400, async () => {
      return await prisma.area.findMany();
    });
  },

  async findAllByType(type) {
    const areas = await this.findAll();
    const activeAreas = areas.filter((area) => area.isActive);
    const areaIds = activeAreas.map((area) => area.id);

    const model = type === "pickup" ? prisma.locationArea : prisma.deliveryArea;
    const subAreas = await model.findMany({
      where: {
        areaId: { in: areaIds },
        isActive: true,
      },
    });

    const subAreaByAreaId = new Map(subAreas.map((sub) => [sub.areaId, sub]));
    const relationKey = type === "pickup" ? "locationArea" : "deliveryArea";

    const todayPickupHours =
      type === "pickup" ? await Pickup.getTodayHours() : null;

    return activeAreas
      .filter((area) => subAreaByAreaId.has(area.id))
      .map((area) => {
        const { areaId, createdAt, updatedAt, isActive, ...subRest } =
          subAreaByAreaId.get(area.id);
        const {
          createdAt: _,
          updatedAt: __,
          isActive: ___,
          ...areaRest
        } = area;

        const result = { ...areaRest, [relationKey]: subRest };

        if (type === "pickup") {
          result.pickupHours = todayPickupHours
            ? {
                day: todayPickupHours.day,
                opensAt: todayPickupHours.opensAt,
                closesAt: todayPickupHours.closesAt,
                isClosed: todayPickupHours.isClosed,
              }
            : null;
        }

        return result;
      });
  },

  async bustCache() {
    await cache.del(CACHE_KEY);
  },
};

module.exports = Area;
