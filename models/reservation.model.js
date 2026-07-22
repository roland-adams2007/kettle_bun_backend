const prisma = require("../lib/prisma");
const cache = require("../utils/cache");
const Pickup = require("./pickup.model");
const Product = require("./product.model");
const emailQueue = require("../services/queues/email.queue");
const reservationQueue = require("../services/queues/reservation.queue");

const RESERVATION_TIMEOUT_MINUTES = 30;

const VALID_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
  "READY_FOR_PICKUP",
  "COMPLETED",
  "CANCELLED",
];

const autoTransitionJobId = (reservationId) => `auto-status-${reservationId}`;

async function enqueueStatusEmail(reservation) {
  try {
    if (!reservation.buyer?.email) return;
    await emailQueue.add("ORDER_STATUS_EMAIL", {
      type: "ORDER_STATUS_EMAIL",
      payload: {
        to: reservation.buyer.email,
        name: reservation.buyer.name,
        reservationId: reservation.id,
        status: reservation.status,
        type: reservation.type,
      },
    });
  } catch (err) {
    console.error("❌ Failed to enqueue order status email:", err.message);
  }
}

async function cancelAutoTransition(reservationId) {
  try {
    const job = await reservationQueue.getJob(autoTransitionJobId(reservationId));
    if (job) await job.remove();
  } catch (err) {
    console.error("❌ Failed to cancel scheduled status job:", err.message);
  }
}

// Turns { groupId: [optionId, ...] } into readable labels like
// ["18\" Large", "Extra Cheese"], using the product's option groups.
function resolveItemOptions(item) {
  if (!item.selectedOptions || !item.product?.optionGroups) return [];

  const labels = [];
  for (const [groupId, optionIds] of Object.entries(item.selectedOptions)) {
    const group = item.product.optionGroups.find((g) => g.id === groupId);
    if (!group) continue;

    const ids = Array.isArray(optionIds) ? optionIds : [optionIds];
    for (const optionId of ids) {
      const option = group.options.find((o) => o.id === optionId);
      if (option) labels.push(option.name);
    }
  }
  return labels;
}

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
            product: {
              include: {
                optionGroups: {
                  include: {
                    options: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!reservation) {
      return { success: false, message: "Reservation not found" };
    }

    reservation.items = reservation.items.map((item) => ({
      id: item.id,
      quantity: item.quantity,
      price: item.price,
      options: resolveItemOptions(item),
      product: { id: item.product.id, name: item.product.name },
    }));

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

  async complete(data) {
    const {
      reservationId,
      buyerDetails,
      type,
      scheduledFor,
      deliveryAddress,
      areaId,
      locationAreaId,
      note,
    } = data;

    const reservation = await this.fetchData(reservationId);
    if (!reservation.success) {
      return { success: false, message: reservation.message };
    }

    if (reservation.data.status !== "PENDING") {
      return { success: false, message: "Reservation is not pending" };
    }

    if (
      !buyerDetails ||
      !buyerDetails.name ||
      !buyerDetails.phone ||
      !buyerDetails.email
    ) {
      return {
        success: false,
        message: "Buyer name, phone, and email are required",
      };
    }

    if (type !== "DELIVERY" && type !== "PICKUP") {
      return { success: false, message: "Invalid fulfillment type" };
    }

    if (!scheduledFor) {
      return { success: false, message: "Select a time" };
    }
    const scheduledDate = new Date(scheduledFor);
    if (isNaN(scheduledDate.getTime()) || scheduledDate < new Date()) {
      return { success: false, message: "Invalid schedule time" };
    }

    const updateData = {
      type,
      scheduledFor: scheduledDate,
      notes: note ?? undefined,
      status: "CONFIRMED",
    };

    if (type === "DELIVERY") {
      if (!deliveryAddress) {
        return { success: false, message: "Delivery address is required" };
      }
      if (!areaId) {
        return { success: false, message: "Select a delivery area" };
      }
      const area = await prisma.deliveryArea.findFirst({
        where: { id: areaId, isActive: true },
      });
      if (!area) {
        return { success: false, message: "Delivery area not available" };
      }

      updateData.deliveryAddress = deliveryAddress;
      updateData.areaId = areaId;

      const freeDelivery =
        reservation.data.promoCode?.discountType === "FREE_DELIVERY";
      updateData.deliveryFee = freeDelivery ? 0 : area.deliveryFee;
    } else {
      if (!locationAreaId) {
        return { success: false, message: "Select a pickup location" };
      }
      const locationArea = await prisma.locationArea.findFirst({
        where: { id: locationAreaId, isActive: true },
      });
      if (!locationArea) {
        return { success: false, message: "Pickup location not available" };
      }

      const withinHours = await Pickup.isWithinHours(scheduledDate);
      if (!withinHours) {
        return { success: false, message: "Outside pickup hours" };
      }

      updateData.locationAreaId = locationAreaId;
      updateData.deliveryFee = 0;
    }

    let buyer = await prisma.reservationBuyer.findFirst({
      where: { phone: buyerDetails.phone },
    });

    if (buyer) {
      buyer = await prisma.reservationBuyer.update({
        where: { id: buyer.id },
        data: {
          name: buyerDetails.name,
          email: buyerDetails.email,
        },
      });
    } else {
      buyer = await prisma.reservationBuyer.create({
        data: {
          name: buyerDetails.name,
          phone: buyerDetails.phone,
          email: buyerDetails.email,
        },
      });
    }

    updateData.buyerId = buyer.id;

    const updated = await prisma.reservation.update({
      where: { id: reservationId },
      data: updateData,
      include: { buyer: true },
    });

    // Let the customer know their order is confirmed.
    await enqueueStatusEmail(updated);

    // Schedule the auto-transition to "out for delivery" / "ready for
    // pickup" for whenever the order was promised. Staff can still move
    // the status manually before then via updateStatus(), which cancels
    // this job.
    try {
      const delay = Math.max(0, scheduledDate.getTime() - Date.now());
      await reservationQueue.add(
        "AUTO_STATUS_TRANSITION",
        { reservationId },
        { delay, jobId: autoTransitionJobId(reservationId) },
      );
    } catch (err) {
      console.error("❌ Failed to schedule auto-status job:", err.message);
    }

    return { success: true, data: updated };
  },

  async updateStatus(reservationId, status) {
    if (!VALID_STATUSES.includes(status)) {
      return { success: false, message: "Invalid status" };
    }

    const existing = await prisma.reservation.findUnique({
      where: { id: reservationId },
      select: { id: true },
    });

    if (!existing) {
      return { success: false, message: "Reservation not found" };
    }

    const updated = await prisma.reservation.update({
      where: { id: reservationId },
      data: { status },
      include: { buyer: true },
    });

    await enqueueStatusEmail(updated);


    if (
      ["OUT_FOR_DELIVERY", "READY_FOR_PICKUP", "COMPLETED", "CANCELLED"].includes(
        status,
      )
    ) {
      await cancelAutoTransition(reservationId);
    }

    return { success: true, data: updated };
  },
};

module.exports = Reservation;