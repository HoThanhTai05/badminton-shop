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


def send_verification_email(to_email: str, full_name: str, verify_url: str) -> bool:
    display_name = (full_name or "").strip() or "Vận động viên"
    html = f"""
    <!DOCTYPE html>
    <html lang="vi">
    <body style="margin:0;padding:0;background-color:#0A0F1E;font-family:'Helvetica Neue',Arial,sans-serif;color:#0F172A;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding:36px 16px;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border-radius:14px;overflow:hidden;border:1px solid #1E293B;">
              <tr>
                <td style="background:#0A0F1E;padding:30px;text-align:center;border-bottom:3px solid #A3E635;">
                  <div style="letter-spacing:4px;font-size:24px;font-weight:800;color:#A3E635;">SMASHPRO</div>
                  <div style="margin-top:6px;font-size:11px;letter-spacing:2px;color:#CBD5E1;">BADMINTON PRO SHOP &amp; GEAR</div>
                </td>
              </tr>
              <tr>
                <td style="padding:34px 32px;">
                  <h2 style="margin:0 0 14px;font-size:21px;color:#0A0F1E;">Xác thực tài khoản SmashPro của bạn</h2>
                  <p style="margin:0 0 16px;line-height:1.7;color:#334155;">
                    Xin chào <strong>{display_name}</strong>,<br/>
                    Cảm ơn bạn đã đăng ký tại <strong>SmashPro Badminton</strong>. Vui lòng nhấn nút bên dưới để xác thực email và mở khóa đầy đủ quyền lợi thành viên (tích điểm, nhận mã giảm giá và theo dõi đơn hàng).
                  </p>
                  <div style="margin:28px 0;text-align:center;">
                    <a href="{verify_url}" style="display:inline-block;background:#A3E635;color:#0A0F1E;text-decoration:none;padding:14px 32px;border-radius:8px;font-weight:700;letter-spacing:0.5px;">
                      XÁC THỰC EMAIL NGAY
                    </a>
                  </div>
                  <p style="margin:0;font-size:12px;color:#64748B;line-height:1.6;">
                    Liên kết có hiệu lực trong 24 giờ. Nếu nút không hoạt động, hãy sao chép đường dẫn sau vào trình duyệt:<br/>
                    <a href="{verify_url}" style="color:#2563EB;word-break:break-all;">{verify_url}</a>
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
        subject="Xác thực email tài khoản — SmashPro Badminton",
        html_body=html,
    )


def send_password_reset_email(to_email: str, full_name: str, reset_url: str) -> bool:
    display_name = (full_name or "").strip() or "Quý khách"
    html = f"""
    <!DOCTYPE html>
    <html lang="vi">
    <body style="margin:0;padding:0;background-color:#0A0F1E;font-family:'Helvetica Neue',Arial,sans-serif;color:#0F172A;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding:36px 16px;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border-radius:14px;overflow:hidden;border:1px solid #1E293B;">
              <tr>
                <td style="background:#0A0F1E;padding:30px;text-align:center;border-bottom:3px solid #A3E635;">
                  <div style="letter-spacing:4px;font-size:24px;font-weight:800;color:#A3E635;">SMASHPRO</div>
                  <div style="margin-top:6px;font-size:11px;letter-spacing:2px;color:#CBD5E1;">YÊU CẦU ĐẶT LẠI MẬT KHẨU</div>
                </td>
              </tr>
              <tr>
                <td style="padding:34px 32px;">
                  <h2 style="margin:0 0 14px;font-size:21px;color:#0A0F1E;">Đặt lại mật khẩu tài khoản</h2>
                  <p style="margin:0 0 16px;line-height:1.7;color:#334155;">
                    Xin chào <strong>{display_name}</strong>,<br/>
                    Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản gắn với email này. Nhấn nút bên dưới để tạo mật khẩu mới (hiệu lực trong 60 phút):
                  </p>
                  <div style="margin:28px 0;text-align:center;">
                    <a href="{reset_url}" style="display:inline-block;background:#0A0F1E;color:#A3E635;text-decoration:none;padding:14px 32px;border-radius:8px;font-weight:700;letter-spacing:0.5px;">
                      ĐẶT LẠI MẬT KHẨU
                    </a>
                  </div>
                  <p style="margin:0;font-size:12px;color:#64748B;line-height:1.6;">
                    Nếu bạn không yêu cầu thao tác này, hãy bỏ qua email này — mật khẩu cũ của bạn vẫn an toàn.<br/>
                    <a href="{reset_url}" style="color:#2563EB;word-break:break-all;">{reset_url}</a>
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
        subject="Đặt lại mật khẩu — SmashPro Badminton",
        html_body=html,
    )


def send_welcome_email(to_email: str, full_name: str) -> bool:
    display_name = (full_name or "").strip() or "Vận động viên"
    html = f"""
    <!DOCTYPE html>
    <html lang="vi">
    <body style="margin:0;padding:0;background-color:#0A0F1E;font-family:'Helvetica Neue',Arial,sans-serif;color:#0F172A;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding:36px 16px;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border-radius:14px;overflow:hidden;">
              <tr>
                <td style="background:#0A0F1E;padding:30px;text-align:center;border-bottom:3px solid #A3E635;">
                  <div style="letter-spacing:4px;font-size:24px;font-weight:800;color:#A3E635;">SMASHPRO</div>
                  <div style="margin-top:6px;font-size:11px;letter-spacing:2px;color:#CBD5E1;">BADMINTON PRO SHOP &amp; GEAR</div>
                </td>
              </tr>
              <tr>
                <td style="padding:34px 32px;">
                  <h2 style="margin:0 0 14px;font-size:22px;color:#0A0F1E;">Chào mừng {display_name} gia nhập SmashPro!</h2>
                  <p style="margin:0 0 16px;line-height:1.7;color:#334155;">
                    Khám phá ngay kho vợt cầu lông chính hãng <strong>Yonex, Li-Ning, Victor, Mizuno</strong> cùng giày chuyên dụng, quả cầu thi đấu và phụ kiện đan cước chuẩn quốc tế.
                  </p>
                  <div style="margin:26px 0;text-align:center;">
                    <a href="{settings.FRONTEND_URL}/shop" style="display:inline-block;background:#A3E635;color:#0A0F1E;text-decoration:none;padding:14px 32px;border-radius:8px;font-weight:700;">
                      KHÁM PHÁ CỬA HÀNG
                    </a>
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
        subject="Chào mừng bạn đến với SmashPro Badminton!",
        html_body=html,
    )


def send_order_confirmation_email(to_email: str, order: Order, payment_method: str = "cod") -> bool:
    rows_html = ""
    subtotal = 0
    for item in order.items:
        line_total = item.price * item.quantity
        subtotal += line_total
        rows_html += f"""
        <tr>
          <td style="padding:12px 8px;border-bottom:1px solid #E2E8F0;color:#0F172A;">
            <div style="font-weight:600;">{item.product_name}</div>
            <div style="font-size:12px;color:#64748B;">Phân loại: {item.variant_name}</div>
          </td>
          <td style="padding:12px 8px;border-bottom:1px solid #E2E8F0;text-align:center;color:#475569;">
            {item.quantity}
          </td>
          <td style="padding:12px 8px;border-bottom:1px solid #E2E8F0;text-align:right;color:#475569;">
            {_format_vnd(item.price)}
          </td>
          <td style="padding:12px 8px;border-bottom:1px solid #E2E8F0;text-align:right;color:#0F172A;font-weight:600;">
            {_format_vnd(line_total)}
          </td>
        </tr>
        """

    method_label = (
        "Thanh toán trực tuyến (Stripe)"
        if payment_method == "stripe"
        else "Thanh toán khi nhận hàng (COD)"
    )

    html = f"""
    <!DOCTYPE html>
    <html lang="vi">
    <body style="margin:0;padding:0;background-color:#0A0F1E;font-family:'Helvetica Neue',Arial,sans-serif;color:#0F172A;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding:36px 16px;">
        <tr>
          <td align="center">
            <table width="640" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border-radius:14px;overflow:hidden;">
              <tr>
                <td style="background:#0A0F1E;padding:28px 32px;text-align:center;border-bottom:3px solid #A3E635;">
                  <div style="letter-spacing:4px;font-size:22px;font-weight:800;color:#A3E635;">SMASHPRO BADMINTON</div>
                  <div style="margin-top:6px;font-size:12px;letter-spacing:1.5px;color:#E2E8F0;">HÓA ĐƠN ĐIỆN TỬ &amp; XÁC NHẬN ĐƠN HÀNG</div>
                </td>
              </tr>
              <tr>
                <td style="padding:32px;">
                  <p style="margin:0 0 6px;font-size:13px;color:#16A34A;font-weight:700;">MÃ ĐƠN HÀNG: {order.order_code}</p>
                  <h2 style="margin:0 0 12px;font-size:21px;color:#0A0F1E;">Cảm ơn {order.receiver_name} đã đặt hàng!</h2>
                  <p style="margin:0 0 22px;line-height:1.6;color:#475569;font-size:14px;">
                    Đơn hàng dụng cụ cầu lông của bạn đã được ghi nhận thành công.<br/>
                    <strong>Phương thức thanh toán:</strong> {method_label}
                  </p>

                  <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:20px;font-size:14px;">
                    <thead>
                      <tr style="background:#F8FAFC;color:#475569;text-transform:uppercase;font-size:11px;">
                        <th align="left" style="padding:10px 8px;border-bottom:2px solid #0A0F1E;">Sản phẩm / Phân loại</th>
                        <th align="center" style="padding:10px 8px;border-bottom:2px solid #0A0F1E;">SL</th>
                        <th align="right" style="padding:10px 8px;border-bottom:2px solid #0A0F1E;">Đơn giá</th>
                        <th align="right" style="padding:10px 8px;border-bottom:2px solid #0A0F1E;">Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows_html}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colspan="3" style="padding:10px 8px 4px;text-align:right;color:#475569;">Tạm tính:</td>
                        <td style="padding:10px 8px 4px;text-align:right;color:#0F172A;">{_format_vnd(subtotal)}</td>
                      </tr>
                      <tr>
                        <td colspan="3" style="padding:4px 8px;text-align:right;color:#475569;">Phí vận chuyển:</td>
                        <td style="padding:4px 8px;text-align:right;color:#0F172A;">{_format_vnd(order.shipping_fee)}</td>
                      </tr>
                      <tr>
                        <td colspan="3" style="padding:4px 8px;text-align:right;color:#16A34A;">Giảm giá:</td>
                        <td style="padding:4px 8px;text-align:right;color:#16A34A;">-{_format_vnd(order.discount_amount)}</td>
                      </tr>
                      <tr>
                        <td colspan="3" style="padding:14px 8px 4px;text-align:right;font-weight:700;font-size:15px;color:#0A0F1E;">TỔNG THANH TOÁN:</td>
                        <td style="padding:14px 8px 4px;text-align:right;font-size:19px;font-weight:800;color:#EF4444;">
                          {_format_vnd(order.total_amount)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>

                  <div style="background:#F8FAFC;border-left:4px solid #A3E635;padding:14px 16px;border-radius:6px;font-size:13px;line-height:1.7;color:#334155;">
                    <strong>Thông tin giao hàng:</strong><br/>
                    Người nhận: {order.receiver_name} — {order.receiver_phone}<br/>
                    Địa chỉ: {order.shipping_address}
                    {f'<br/>Ghi chú: {order.note}' if order.note else ''}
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
        subject=f"Hóa đơn điện tử {order.order_code} — SmashPro Badminton",
        html_body=html,
    )
