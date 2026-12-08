<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
</head>
<body style="font-family: Arial, sans-serif; font-size: 14px; color: #1e293b; line-height: 1.6;">
    <p>Kính gửi Quý khách hàng <strong>{{ $quotation->opportunity?->customer?->company_name ?? '' }}</strong>,</p>

    @if($customMessage)
        <p style="white-space: pre-line;">{{ $customMessage }}</p>
    @else
        <p>Chúng tôi xin trân trọng gửi tới Quý khách hàng bảng báo giá thiết bị may mặc <strong>{{ $quotation->quote_code }} (Phiên bản v{{ $quotation->version }})</strong> kèm theo trong file PDF đính kèm.</p>
    @endif

    <table style="border-collapse: collapse; margin: 16px 0;">
        <tr>
            <td style="padding: 4px 12px 4px 0; color: #64748b;">Mã báo giá:</td>
            <td style="padding: 4px 0;"><strong>{{ $quotation->quote_code }} (v{{ $quotation->version }})</strong></td>
        </tr>
        <tr>
            <td style="padding: 4px 12px 4px 0; color: #64748b;">Tổng giá trị (đã gồm VAT):</td>
            <td style="padding: 4px 0;"><strong>{{ number_format((float) $quotation->total_amount, 0, ',', '.') }} VNĐ</strong></td>
        </tr>
        <tr>
            <td style="padding: 4px 12px 4px 0; color: #64748b;">Hiệu lực đến ngày:</td>
            <td style="padding: 4px 0;"><strong>{{ optional($quotation->valid_until)->format('d/m/Y') }}</strong></td>
        </tr>
    </table>

    <p>Nếu cần điều chỉnh cấu hình máy hoặc thương lượng thêm về chính sách giao hàng, Quý khách vui lòng phản hồi lại email này hoặc liên hệ trực tiếp nhân viên phụ trách: <strong>{{ $quotation->creator?->name ?? 'Phòng Kinh doanh' }}</strong> ({{ $quotation->creator?->phone ?? '1900 6868' }}).</p>

    <p>Trân trọng,<br><strong>SEW-CRM B2B — Thiết bị May mặc Công nghiệp</strong></p>
</body>
</html>
