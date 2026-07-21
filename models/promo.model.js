const prisma = require("../lib/prisma");
const cache = require("../utils/cache");
const Pickup = require("./pickup.model");
const Product = require("./product.model");
const Reservation = require("./reservation.model");
const CACHE_KEY = "promocode:all";
const Promo = {
  async findAll() {
    return await cache.remember(CACHE_KEY, 86400, async () => {
      return await prisma.promoCode.findMany();
    });
  },
  async bustCache() {
    await cache.del(CACHE_KEY);
  },
  async applyPromo(data) {
    const { reservationId, promocode } = data;
    const reservation = Reservation.fetchData(reservationId);
  },
};

module.exports = Promo;
