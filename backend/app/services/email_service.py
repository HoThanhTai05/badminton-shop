import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from app.core.config import settings
from app.models.order import Order

logger = logging.getLogger(__name__)


def _format_vnd(amount) -> str:
    return f"{int(amount):,}₫".replace(",", ".")


def _send_html_email(to_email: str, subject: str, html_body: str) -> bool:
    if not settings.MAILTRAP_USER or not settings.MAILTRAP_PASS:
        logger.warning(
            "[MAILTRAP] Chưa cấu hình MAILTRAP_USER/MAILTRAP_PASS. Bỏ qua gửi email '%s' tới %s.",
            subject,
            to_email,
        )
        return False

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = settings.MAIL_FROM
    msg["To"] = to_email
    msg.attach(MIMEText(html_body, "html", "utf-8"))

    try:
        with smtplib.SMTP(settings.MAILTRAP_HOST, settings.MAILTRAP_PORT, timeout=15) as server:
            server.starttls()
            server.login(settings.MAILTRAP_USER, settings.MAILTRAP_PASS)
            server.sendmail(settings.MAIL_FROM, [to_email], msg.as_string())
        logger.info("[MAILTRAP] Đã gửi email '%s' tới %s.", subject, to_email)
        return True
    except Exception as exc:
        logger.error("[MAILTRAP] Lỗi gửi email tới %s: %s", to_email, exc)
        return False


def send_welcome_email(to_email: str, full_name: str) -> bool:
    display_name = full_name.strip() or "Quý khách"
    html = f"""
    <!DOCTYPE html>
    <html lang="vi">
    <body style="margin:0;padding:0;background-color:#FAF9F6;font-family:'Helvetica Neue',Arial,sans-serif;color:#0F0F0F;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding:36px 16px;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border:1px solid #E8E4DC;border-radius:12px;overflow:hidden;">
              <tr>
                <td style="background:#0F0F0F;padding:32px;text-align:center;">
                  <div style="letter-spacing:6px;font-size:22px;font-weight:700;color:#D4AF37;">ATELIER NOIR</div>
                  <div style="margin-top:6px;font-size:12px;letter-spacing:2px;color:#FAF9F6;opacity:0.8;">LUXURY LEATHER &amp; ACCESSORIES</div>
                </td>
              </tr>
              <tr>
                <td style="padding:36px 32px;">
                  <h2 style="margin:0 0 14px;font-size:22px;color:#0F0F0F;">Chào mừng {display_name} đến với Atelier Noir</h2>
                  <p style="margin:0 0 16px;line-height:1.7;color:#3A3A3A;">
                    Cảm ơn bạn đã đăng ký tài khoản thành viên. Giờ đây bạn có thể khám phá trọn vẹn bộ sưu tập
                    <strong>Mũ thủ công</strong>, <strong>Ví da bò Ý Full-grain</strong> và <strong>Thắt lưng da nguyên tấm</strong>,
                    theo dõi lịch sử đơn hàng và nhận tư vấn phối đồ cá nhân hóa.
                  </p>
                  <div style="margin:28px 0;text-align:center;">
                    <a href="{settings.FRONTEND_URL}" style="display:inline-block;background:#0F0F0F;color:#D4AF37;text-decoration:none;padding:14px 32px;border-radius:6px;font-weight:600;letter-spacing:1px;">
                      KHÁM PHÁ BỘ SƯU TẬP
                    </a>
                  </div>
                  <p style="margin:0;font-size:13px;color:#6E6A63;border-top:1px solid #EFECE6;padding-top:18px;">
                    Nếu bạn cần hỗ trợ chọn chất liệu hoặc kích thước, trợ lý ảo Atelier Noir luôn sẵn sàng 24/7 trên website.
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
    """
    return _send_html_email(
        to_email=to_email,
        subject="Chào mừng bạn gia nhập Atelier Noir — Phụ Kiện Da Cao Cấp",
        html_body=html,
    )


def send_order_confirmation_email(to_email: str, order: Order) -> bool:
    rows_html = ""
    for item in order.items:
        rows_html += f"""
        <tr>
          <td style="padding:12px 8px;border-bottom:1px solid #EFECE6;color:#0F0F0F;font-weight:500;">
            {item.product_name}
          </td>
          <td style="padding:12px 8px;border-bottom:1px solid #EFECE6;text-align:center;color:#555;">
            {item.quantity}
          </td>
          <td style="padding:12px 8px;border-bottom:1px solid #EFECE6;text-align:right;color:#555;">
            {_format_vnd(item.unit_price)}
          </td>
          <td style="padding:12px 8px;border-bottom:1px solid #EFECE6;text-align:right;color:#0F0F0F;font-weight:600;">
            {_format_vnd(item.subtotal)}
          </td>
        </tr>
        """

    html = f"""
    <!DOCTYPE html>
    <html lang="vi">
    <body style="margin:0;padding:0;background-color:#FAF9F6;font-family:'Helvetica Neue',Arial,sans-serif;color:#0F0F0F;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding:36px 16px;">
        <tr>
          <td align="center">
            <table width="620" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border:1px solid #E8E4DC;border-radius:12px;overflow:hidden;">
              <tr>
                <td style="background:#0F0F0F;padding:28px 32px;text-align:center;">
                  <div style="letter-spacing:6px;font-size:20px;font-weight:700;color:#D4AF37;">ATELIER NOIR</div>
                  <div style="margin-top:6px;font-size:12px;letter-spacing:1.5px;color:#FAF9F6;">XÁC NHẬN THANH TOÁN THÀNH CÔNG</div>
                </td>
              </tr>
              <tr>
                <td style="padding:32px;">
                  <p style="margin:0 0 8px;font-size:14px;color:#8B5A2B;font-weight:600;">MÃ ĐƠN HÀNG: {order.order_code}</p>
                  <h2 style="margin:0 0 16px;font-size:21px;color:#0F0F0F;">Cảm ơn {order.shipping_name} đã đặt hàng!</h2>
                  <p style="margin:0 0 22px;line-height:1.6;color:#444;">
                    Đơn hàng của bạn đã được thanh toán thành công qua Stripe và đang được đội ngũ nghệ nhân Atelier Noir đóng gói hộp quà cao cấp.
                  </p>

                  <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:20px;font-size:14px;">
                    <thead>
                      <tr style="background:#FAF9F6;color:#6E6A63;text-transform:uppercase;font-size:12px;">
                        <th align="left" style="padding:10px 8px;border-bottom:2px solid #D4AF37;">Sản phẩm</th>
                        <th align="center" style="padding:10px 8px;border-bottom:2px solid #D4AF37;">SL</th>
                        <th align="right" style="padding:10px 8px;border-bottom:2px solid #D4AF37;">Đơn giá</th>
                        <th align="right" style="padding:10px 8px;border-bottom:2px solid #D4AF37;">Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows_html}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colspan="3" style="padding:16px 8px 4px;text-align:right;font-weight:600;color:#0F0F0F;">Tổng thanh toán:</td>
                        <td style="padding:16px 8px 4px;text-align:right;font-size:18px;font-weight:700;color:#8B5A2B;">
                          {_format_vnd(order.total_amount)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>

                  <div style="background:#FAF9F6;border-left:3px solid #D4AF37;padding:14px 16px;border-radius:4px;font-size:13px;line-height:1.6;color:#3A3A3A;">
                    <strong>Thông tin giao hàng:</strong><br/>
                    Người nhận: {order.shipping_name} — {order.shipping_phone}<br/>
                    Địa chỉ: {order.shipping_address}
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
    """
    return _send_html_email(
        to_email=to_email,
        subject=f"Xác nhận đơn hàng {order.order_code} — Atelier Noir",
        html_body=html,
    )
