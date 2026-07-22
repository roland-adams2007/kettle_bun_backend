const { system } = require("../../../config/config.inc");

function EmailLayout({ children, title = "Kettle & Bun" }) {
  const year = new Date().getFullYear();
  const logoUrl = `${system.APP_URL}/app/logo.png`;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,400;0,500;0,600;0,700;1,500;1,600&family=Space+Mono:wght@400;700&family=Work+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;font-family:'Work Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background-color:#FBF3E7;">

    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#FBF3E7;">
        <tr>
            <td align="center" style="padding:40px 16px;">
                <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

                    <!-- Header / Logo -->
                    <tr>
                        <td style="background-color:#ffffff;border-radius:20px 20px 0 0;padding:32px 40px 24px 40px;border:1px solid rgba(32,26,23,0.08);border-bottom:none;">
                            <table cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="padding-right:12px;vertical-align:middle;">
                                        <img src="${logoUrl}" width="38" height="38" alt="Kettle & Bun" style="display:block;border-radius:10px;" />
                                    </td>
                                    <td style="vertical-align:middle;">
                                        <span style="font-family:'Fraunces',Georgia,serif;font-style:italic;font-weight:600;font-size:21px;color:#201A17;line-height:1;display:block;">Kettle &amp; Bun</span>
                                        <span style="font-family:'Work Sans',sans-serif;font-size:11px;color:rgba(32,26,23,0.45);display:block;margin-top:3px;letter-spacing:0.02em;">Cooked to order, delivered hot</span>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Main Content -->
                    <tr>
                        <td style="background-color:#ffffff;padding:8px 40px 48px 40px;border-left:1px solid rgba(32,26,23,0.08);border-right:1px solid rgba(32,26,23,0.08);">
                            <table width="100%" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="color:#201A17;font-size:15px;line-height:26px;font-weight:400;">
                                        ${children}
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color:#F5EDE0;border-radius:0 0 20px 20px;padding:28px 40px 32px 40px;border:1px solid rgba(32,26,23,0.08);border-top:1px solid rgba(32,26,23,0.08);">
                            <table width="100%" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="padding-bottom:16px;">
                                        <p style="margin:0;color:rgba(32,26,23,0.55);font-size:13px;line-height:20px;">
                                            Questions? <a href="mailto:hello@kettleandbun.com" style="color:#C1401F;text-decoration:none;font-weight:600;">hello@kettleandbun.com</a> &nbsp;·&nbsp; <a href="https://wa.me/2348001234567" style="color:#C1401F;text-decoration:none;font-weight:600;">WhatsApp us</a>
                                        </p>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding-bottom:20px;">
                                        <table cellpadding="0" cellspacing="0">
                                            <tr>
                                                <td style="padding-right:20px;">
                                                    <a href="${system.APP_URL}/contact" style="color:rgba(32,26,23,0.5);font-size:12px;text-decoration:none;font-family:'Work Sans',sans-serif;">Help Centre</a>
                                                </td>
                                                <td style="padding-right:20px;">
                                                    <a href="${system.APP_URL}/privacy" style="color:rgba(32,26,23,0.5);font-size:12px;text-decoration:none;font-family:'Work Sans',sans-serif;">Privacy Policy</a>
                                                </td>
                                                <td>
                                                    <a href="${system.APP_URL}/terms" style="color:rgba(32,26,23,0.5);font-size:12px;text-decoration:none;font-family:'Work Sans',sans-serif;">Terms of Service</a>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="border-top:1px solid rgba(32,26,23,0.08);padding-top:16px;">
                                        <p style="margin:0;color:rgba(32,26,23,0.35);font-size:12px;line-height:18px;">
                                            © ${year} Kettle &amp; Bun. All rights reserved.
                                        </p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Unsubscribe -->
                    <tr>
                        <td style="padding:20px 0 0 0;text-align:center;">
                            <p style="margin:0;color:rgba(32,26,23,0.35);font-size:11px;line-height:16px;font-family:'Work Sans',sans-serif;">
                                This email was sent to you by Kettle &amp; Bun regarding an order you placed.
                            </p>
                        </td>
                    </tr>

                </table>
            </td>
        </tr>
    </table>

</body>
</html>
  `.trim();
}

module.exports = { EmailLayout };
