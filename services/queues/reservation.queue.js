const { Queue } = require("bullmq");
const { redis } = require("../../config/config.inc");

const reservationQueue = new Queue("reservationQueue", {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: 200,
    removeOnFail: 200,
  },
});

module.exports = reservationQueue;