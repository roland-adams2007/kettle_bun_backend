const { Worker } = require("bullmq");
const { redis } = require("../../config/config.inc");
const prisma = require("../../lib/prisma");
const Reservation = require("../../models/reservation.model");

const worker = new Worker(
  "reservationQueue",
  async (job) => {
    const { reservationId } = job.data;

    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      select: { status: true, type: true },
    });

    if (!reservation) return;
    if (!["CONFIRMED", "PREPARING"].includes(reservation.status)) return;
    const nextStatus =
      reservation.type === "PICKUP" ? "READY_FOR_PICKUP" : "OUT_FOR_DELIVERY";
    const result = await Reservation.updateStatus(reservationId, nextStatus);
    return result;
  },
  { connection: redis },
);

worker.on("completed", (job) =>
  console.log(`✅ Reservation auto-status job completed: ${job.id}`),
);

worker.on("failed", (job, err) =>
  console.error(
    `❌ Reservation auto-status job failed: ${job?.id}`,
    err.message,
  ),
);

console.log("👷 Reservation status worker running...");
