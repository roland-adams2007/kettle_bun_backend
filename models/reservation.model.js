const prisma = require("../lib/prisma");
const cache = require("../utils/cache");
const Pickup = require("./pickup.model");
const Product = require("./product.model");

const RESERVATION_TIMEOUT_MINUTES = 30;

const Reservation = {
  async create(data) {
    if (!data.items || data.items.length === 0) {
      return { success: false, message: "No item found" };
    }
    for (const item of data.items) {
      if (!item.productId) {
        return { success: false, message: "Missing product" };
      }
      if (!item.quantity || item.quantity <= 0) {
        return { success: false, message: "Invalid quantity" };
      }
    }
    const resolvedItems = [];

    for (const item of data.items) {
      const product = await Product.fetchOne(item.productId);

      if (!product) {
        return { success: false, message: `Product not available` };
      }

      let price = product.price;

      if (item.selectedOptions) {
        for (const [groupId, optionIds] of Object.entries(
          item.selectedOptions,
        )) {
          const group = product.optionGroups.find((g) => g.id === groupId);
          if (!group) continue;

          const ids = Array.isArray(optionIds) ? optionIds : [optionIds];
          for (const optionId of ids) {
            const option = group.options.find((o) => o.id === optionId);
            if (option) price += option.price;
          }
        }
      }

      resolvedItems.push({
        productId: product.id,
        quantity: item.quantity,
        price,
        selectedOptions: item.selectedOptions ?? undefined,
      });
    }
    const reservation = await prisma.reservation.create({
      data: {
        status: "PENDING",
        items: {
          create: resolvedItems,
        },
      },
      select: {
        id: true,
        status: true,
      },
    });

    return { success: true, data: reservation };
  },

  async fetchData(reservationId) {
    const expired = await this.isExpired(reservationId);

    if (expired) {
      return { success: false, message: "Reservation expired", expired: true };
    }

    const reservation = await prisma.reservation.findUnique({
      where: {
        id: reservationId,
      },
      include: {
        buyer: true,
        area: {
          include: {
            area: true,
          },
        },
        locationArea: {
          include: {
            area: true,
          },
        },
        promoCode: true,
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!reservation) {
      return { success: false, message: "Reservation not found" };
    }

    return { success: true, data: reservation };
  },

  async isExpired(reservationId) {
    const reservation = await prisma.reservation.findFirst({
      where: {
        id: reservationId,
        status: "PENDING",
      },
      select: {
        createdAt: true,
      },
    });
    if (!reservation) {
      return false;
    }
    const expiresAt = new Date(
      reservation.createdAt.getTime() + RESERVATION_TIMEOUT_MINUTES * 60 * 1000,
    );
    const expired = Date.now() > expiresAt.getTime();
    if (expired) {
      await prisma.reservation.updateMany({
        where: {
          id: reservationId,
          status: "PENDING",
        },
        data: {
          status: "CANCELLED",
        },
      });
    }
    return expired;
  },

  async complete() {},
};

module.exports = Reservation;

// const Reservation = {
//   async create(data) {
//     const { type, locationId, items, scheduledFor } = data;

//     if (!locationId) {
//       return { success: false, message: "Select a location" };
//     }
//     if (!items || items.length === 0) {
//       return { success: false, message: "No item found" };
//     }
//     if (!scheduledFor) {
//       return { success: false, message: "Select a time" };
//     }

//     const normalizedType = type === "pickup" ? "PICKUP" : "DELIVERY";

//     if (normalizedType === "PICKUP") {
//       const withinHours = await Pickup.isWithinHours();
//       if (!withinHours) {
//         return { success: false, message: "Outside pickup hours" };
//       }
//     }

//     const model = normalizedType === "PICKUP" ? prisma.locationArea : prisma.deliveryArea;
//     const subArea = await model.findFirst({
//       where: {
//         id: locationId,
//         isActive: true,
//       },
//     });

//     if (!subArea) {
//       return { success: false, message: "Location not available" };
//     }

//     const relationKey = normalizedType === "PICKUP" ? "locationAreaId" : "areaId";

//     const reservation = await prisma.reservation.create({
//       data: {
//         type: normalizedType,
//         scheduledFor: new Date(scheduledFor),
//         [relationKey]: locationId,
//         items: {
//           create: items.map((item) => ({
//             productId: item.productId,
//             quantity: item.quantity,
//             price: item.price,
//             selectedOptions: item.selectedOptions ?? undefined,
//           })),
//         },
//       },
//       select: {
//         id: true,
//         status: true,
//         items: true,
//       },
//     });

//     return { success: true, data: reservation };
//   },
// };

// module.exports = Reservation;
