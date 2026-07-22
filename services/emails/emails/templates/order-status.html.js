const { EmailLayout } = require("../EmailLayout");

const STATUS_COPY = {
  CONFIRMED: {
    eyebrow: "Order Confirmed",
    heading: "We've got your order",
    message:
      "Thanks for your order — we've received it and it'll be ready soon.",
  },
  PREPARING: {
    eyebrow: "In The Kitchen",
    heading: "We're preparing your order",
    message: "Our kitchen just started working on your order.",
  },
  OUT_FOR_DELIVERY: {
    eyebrow: "On The Way",
    heading: "Your order is out for delivery",
    message: "Your rider is on the way. Keep your phone close by.",
  },
  READY_FOR_PICKUP: {
    eyebrow: "Ready For Pickup",
    heading: "Your order is ready",
    message: "Your order is packed and ready whenever you are.",
  },
  COMPLETED: {
    eyebrow: "Order Complete",
    heading: "Enjoy your meal!",
    message: "We hope you enjoy it.",
  },
  CANCELLED: {
    eyebrow: "Order Cancelled",
    heading: "Your order was cancelled",
    message:
      "This order has been cancelled. If this wasn't expected, please get in touch.",
  },
};

function OrderStatusTemplate({
  userName = "there",
  reservationId,
  status,
  type,
  trackingLink,
}) {
  const copy = STATUS_COPY[status] || STATUS_COPY.CONFIRMED;
  const isCompleted = status === "COMPLETED";
  const isCancelled = status === "CANCELLED";
  const completedVerb = type === "PICKUP" ? "picked up" : "delivered";
  const accent = isCancelled ? "#8A8177" : "#C1401F";

  const content = `
    <!-- Eyebrow badge, matches the site's dashed-pill style -->
    <table cellpadding="0" cellspacing="0" style="margin:20px 0 20px 0;">
        <tr>
            <td style="border:1px dashed rgba(32,26,23,0.3);border-radius:999px;padding:7px 18px;">
                <span style="font-family:'Work Sans',sans-serif;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:${accent};">
                    ${copy.eyebrow}
                </span>
            </td>
        </tr>
    </table>

    <h2 style="margin:0 0 18px 0;color:#201A17;font-size:30px;font-weight:500;line-height:1.15;letter-spacing:-0.3px;font-family:'Fraunces',Georgia,serif;">
        ${copy.heading}${userName !== "there" ? `, ${userName}` : ""}
    </h2>

    <p style="margin:0 0 32px 0;color:rgba(32,26,23,0.7);font-size:15px;line-height:26px;">
        ${isCompleted ? `Your order has been ${completedVerb}. ` : ""}${copy.message}
    </p>

    <!-- CTA Button, rounded-full to match the site's buttons -->
    <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px 0;">
        <tr>
            <td align="left">
                <a href="${trackingLink}"
                   style="display:inline-block;padding:15px 40px;background-color:#C1401F;color:#ffffff;text-decoration:none;border-radius:999px;font-weight:600;font-size:14px;font-family:'Work Sans',sans-serif;letter-spacing:0.01em;">
                    Track your order &rarr;
                </a>
            </td>
        </tr>
    </table>

    <!-- Divider -->
    <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px 0;">
        <tr>
            <td style="border-top:1px solid rgba(32,26,23,0.08);"></td>
        </tr>
    </table>

    <p style="margin:0;color:rgba(32,26,23,0.45);font-size:12px;line-height:20px;font-family:'Space Mono',monospace;">
        Order reference: <strong style="color:#201A17;">#${reservationId.slice(-8).toUpperCase()}</strong>
    </p>
    `;

  return EmailLayout({
    title: `${copy.heading} – Kettle & Bun`,
    children: content,
  });
}

module.exports = { OrderStatusTemplate };