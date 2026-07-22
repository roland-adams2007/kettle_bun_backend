const prisma = require("../lib/prisma");
const cache = require("../utils/cache");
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

    const reservation = await Reservation.fetchData(reservationId);
    if (!reservation.success) {
      return { success: false, message: reservation.message };
    }

    if (reservation.data.promoCodeId) {
      return {
        success: false,
        message: "A promo is already applied to this reservation",
      };
    }

    const promoCode = await this.fetchPromo(promocode);
    if (!promoCode) {
      return { success: false, message: "Promo code is invalid" };
    }

    if (!promoCode.isActive) {
      return { success: false, message: "Promo code is no longer active" };
    }

    const now = new Date();
    if (promoCode.startsAt && now < promoCode.startsAt) {
      return { success: false, message: "Promo code is not yet active" };
    }
    if (promoCode.expiresAt && now > promoCode.expiresAt) {
      return { success: false, message: "Promo code has expired" };
    }
    if (promoCode.maxUses != null && promoCode.usedCount >= promoCode.maxUses) {
      return { success: false, message: "Promo code usage limit reached" };
    }

    const subtotal = reservation.data.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );

    if (promoCode.minOrderValue != null && subtotal < promoCode.minOrderValue) {
      return {
        success: false,
        message: `Order must be at least ${promoCode.minOrderValue} to use this promo`,
      };
    }

    let discount = 0;
    let deliveryFeeOverride;

    if (promoCode.discountType === "FLAT") {
      discount = promoCode.value ?? 0;
    } else if (promoCode.discountType === "PERCENT") {
      discount = subtotal * ((promoCode.value ?? 0) / 100);
    } else if (promoCode.discountType === "FREE_DELIVERY") {
      deliveryFeeOverride = 0;
    } else {
      return { success: false, message: "Invalid promo type" };
    }
    discount = Math.min(discount, subtotal);
    const updated = await prisma.reservation.update({
      where: { id: reservationId },
      data: {
        promoCodeId: promoCode.id,
        discount,
        ...(deliveryFeeOverride !== undefined && {
          deliveryFee: deliveryFeeOverride,
        }),
      },
    });
    await prisma.promoCode.update({
      where: { id: promoCode.id },
      data: { usedCount: { increment: 1 } },
    });
    await this.bustCache();

    return { success: true, data: updated };
  },
  async removePromo(data) {
    const { reservationId, promocode } = data;
  },
  async fetchPromo(code) {
    const promoCodes = await this.findAll();
    const found = promoCodes.find((pc) => pc.code === code);
    if (!found) return null;
    return found;
  },
};

module.exports = Promo;
