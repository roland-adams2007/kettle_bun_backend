const { Worker } = require("bullmq");
const { redis } = require("../../config/config.inc");
const authEmailServices = require("../emails/auth-email.service");

const worker = new Worker(
  "emailQueue",
  async (job) => {
    const { type, payload } = job.data;

    switch (type) {
      case "VERIFY_EMAIL":
        await authEmailServices.sendVerificationEmail(payload);
        return true;
      default:
        throw new Error(`Unknown email job type: ${type}`);
    }
  },
  { connection: redis },
);

worker.on("completed", (job) =>
  console.log(`✅ Email job completed: ${job.id} [${job.data.type}]`),
);

worker.on("failed", (job, err) =>
  console.error(
    `❌ Email job failed: ${job?.id} [${job?.data?.type}]`,
    err.message,
  ),
);

console.log("👷 Email worker running...");
