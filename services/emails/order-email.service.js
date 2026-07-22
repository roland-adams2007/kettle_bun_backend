const sendMail = require("../../utils/sendMail");
const { OrderStatusTemplate } = require("./emails/templates/order-status.html");
const { system } = require("../../config/config.inc");

const STATUS_SUBJECTS = {
  CONFIRMED: "Your order has been confirmed",
  PREPARING: "We're preparing your order",
  OUT_FOR_DELIVERY: "Your order is out for delivery",
  READY_FOR_PICKUP: "Your order is ready for pickup",
  COMPLETED: "Your order is complete",
  CANCELLED: "Your order was cancelled",
};

async function sendOrderStatusEmail({ to, name, reservationId, status, type }) {
  if (!to) return;

  const trackingLink = `${system.APP_URL}/orders/${reservationId}`;
  const subject = STATUS_SUBJECTS[status] || "Order update";

  const html = OrderStatusTemplate({
    userName: name || "there",
    reservationId,
    status,
    type,
    trackingLink,
  });

  await sendMail(to, subject, html);
}

module.exports = { sendOrderStatusEmail };
