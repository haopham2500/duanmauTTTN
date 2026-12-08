<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <title>Báo giá {{ $quotation->quote_code }} - v{{ $quotation->version }}</title>
    <style>
        @page { margin: 24px 28px; }
        body { font-family: "DejaVu Sans", sans-serif; font-size: 11px; color: #1e293b; line-height: 1.45; }
        .header-table { width: 100%; border-bottom: 2px solid #4f46e5; padding-bottom: 12px; margin-bottom: 16px; }
        .company-name { font-size: 16px; font-weight: bold; color: #312e81; margin-bottom: 4px; }
        .doc-title { font-size: 18px; font-weight: bold; color: #4f46e5; text-align: right; margin-bottom: 4px; }
        .meta-right { text-align: right; font-size: 10.5px; color: #475569; }
        .section-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 4px; padding: 10px 12px; margin-bottom: 14px; }
        .section-title { font-size: 11.5px; font-weight: bold; color: #312e81; text-transform: uppercase; margin-bottom: 6px; }
        .info-table { width: 100%; border-collapse: collapse; }
        .info-table td { padding: 2px 4px; vertical-align: top; }
        .label { color: #64748b; width: 125px; }
        .items-table { width: 100%; border-collapse: collapse; margin-top: 6px; margin-bottom: 14px; }
        .items-table th { background-color: #312e81; color: #ffffff; font-weight: bold; text-align: left; padding: 7px 8px; border: 1px solid #312e81; font-size: 10.5px; }
        .items-table td { padding: 7px 8px; border: 1px solid #cbd5e1; vertical-align: top; }
        .items-table tr:nth-child(even) td { background-color: #f8fafc; }
        .text-right { text-align: right; }
        .text-center { text-align: center; }
        .summary-table { width: 48%; margin-left: 52%; border-collapse: collapse; margin-bottom: 16px; }
        .summary-table td { padding: 5px 8px; border-bottom: 1px solid #e2e8f0; }
        .summary-total td { background-color: #eef2ff; font-weight: bold; font-size: 12.5px; color: #312e81; border-top: 2px solid #4f46e5; border-bottom: 2px solid #4f46e5; }
        .terms-box { border: 1px solid #e2e8f0; padding: 10px 12px; margin-bottom: 20px; background: #ffffff; }
        .sign-table { width: 100%; margin-top: 16px; }
        .sign-table td { width: 50%; text-align: center; vertical-align: top; padding-top: 8px; }
        .muted { color: #64748b; font-size: 10px; }
    </style>
</head>
<body>
    @php
        $customer = $quotation->opportunity?->customer;
        $afterDiscount = (float) $quotation->subtotal - (float) $quotation->discount_amount;
        $vatAmount = (float) $quotation->total_amount - $afterDiscount;
    @endphp

    <table class="header-table">
        <tr>
            <td style="width: 58%;">
                <div class="company-name">CÔNG TY TNHH THIẾT BỊ MAY MẶC SEW-CRM B2B</div>
                <div>Địa chỉ: KCN Tân Bình, Quận Tân Phú, TP. Hồ Chí Minh</div>
                <div>Hotline: 1900 6868 &nbsp;|&nbsp; Email: sales@sewcrm.vn</div>
                <div>MST: 0312456789</div>
            </td>
            <td style="width: 42%;">
                <div class="doc-title">BẢNG BÁO GIÁ</div>
                <div class="meta-right">
                    <div><strong>Số báo giá:</strong> {{ $quotation->quote_code }} (Phiên bản v{{ $quotation->version }})</div>
                    <div><strong>Ngày lập:</strong> {{ optional($quotation->created_at)->format('d/m/Y') }}</div>
                    <div><strong>Hiệu lực đến:</strong> {{ optional($quotation->valid_until)->format('d/m/Y') }}</div>
                </div>
            </td>
        </tr>
    </table>

    <div class="section-box">
        <div class="section-title">Thông tin Khách hàng & Cơ hội</div>
        <table class="info-table">
            <tr>
                <td class="label">Đơn vị / Xưởng may:</td>
                <td><strong>{{ $customer?->company_name ?? '—' }}</strong></td>
                <td class="label">Mã số thuế:</td>
                <td>{{ $customer?->tax_code ?: '—' }}</td>
            </tr>
            <tr>
                <td class="label">Người liên hệ:</td>
                <td>{{ $customer?->contact_person ?? '—' }}</td>
                <td class="label">Điện thoại:</td>
                <td>{{ $customer?->contact_phone ?? '—' }}</td>
            </tr>
            <tr>
                <td class="label">Email:</td>
                <td>{{ $customer?->contact_email ?: '—' }}</td>
                <td class="label">Quy mô xưởng:</td>
                <td>{{ $customer?->factory_scale ?: '—' }}</td>
            </tr>
            <tr>
                <td class="label">Địa chỉ:</td>
                <td colspan="3">{{ $customer?->address ?: '—' }}</td>
            </tr>
            <tr>
                <td class="label">Cơ hội bán hàng:</td>
                <td colspan="3">{{ $quotation->opportunity?->code }} — {{ $quotation->opportunity?->title }}</td>
            </tr>
        </table>
    </div>

    <table class="items-table">
        <thead>
            <tr>
                <th class="text-center" style="width: 5%;">STT</th>
                <th style="width: 14%;">Mã SKU</th>
                <th style="width: 31%;">Tên thiết bị / Phụ tùng</th>
                <th class="text-center" style="width: 9%;">Bảo hành</th>
                <th class="text-center" style="width: 7%;">SL</th>
                <th class="text-right" style="width: 16%;">Đơn giá (VNĐ)</th>
                <th class="text-right" style="width: 18%;">Thành tiền (VNĐ)</th>
            </tr>
        </thead>
        <tbody>
            @foreach($quotation->items as $idx => $item)
                <tr>
                    <td class="text-center">{{ $idx + 1 }}</td>
                    <td>{{ $item->product?->sku ?? '—' }}</td>
                    <td>
                        <strong>{{ $item->product?->name ?? 'Sản phẩm' }}</strong>
                        @if($item->product?->brand)
                            <div class="muted">Thương hiệu: {{ $item->product->brand }}</div>
                        @endif
                        @if($item->note)
                            <div class="muted">Ghi chú: {{ $item->note }}</div>
                        @endif
                    </td>
                    <td class="text-center">{{ $item->product?->warranty_months ?? 12 }} tháng</td>
                    <td class="text-center">{{ number_format((int) $item->quantity, 0, ',', '.') }}</td>
                    <td class="text-right">{{ number_format((float) $item->unit_price, 0, ',', '.') }}</td>
                    <td class="text-right"><strong>{{ number_format((float) $item->line_total, 0, ',', '.') }}</strong></td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <table class="summary-table">
        <tr>
            <td>Tạm tính (chưa chiết khấu):</td>
            <td class="text-right">{{ number_format((float) $quotation->subtotal, 0, ',', '.') }} đ</td>
        </tr>
        <tr>
            <td>Chiết khấu ({{ number_format((float) $quotation->discount_percent, 2, ',', '.') }}%):</td>
            <td class="text-right">-{{ number_format((float) $quotation->discount_amount, 0, ',', '.') }} đ</td>
        </tr>
        <tr>
            <td>Thuế GTGT / VAT ({{ number_format((float) $quotation->vat_percent, 2, ',', '.') }}%):</td>
            <td class="text-right">{{ number_format($vatAmount, 0, ',', '.') }} đ</td>
        </tr>
        <tr class="summary-total">
            <td>TỔNG CỘNG THANH TOÁN:</td>
            <td class="text-right">{{ number_format((float) $quotation->total_amount, 0, ',', '.') }} đ</td>
        </tr>
    </table>

    @if($quotation->terms_and_conditions)
        <div class="terms-box">
            <div class="section-title">Điều khoản giao hàng, thanh toán & bảo hành</div>
            <div style="white-space: pre-line;">{{ $quotation->terms_and_conditions }}</div>
        </div>
    @endif

    <table class="sign-table">
        <tr>
            <td>
                <strong>XÁC NHẬN CỦA KHÁCH HÀNG</strong><br>
                <span class="muted">(Ký, ghi rõ họ tên & đóng dấu)</span>
            </td>
            <td>
                <strong>ĐẠI DIỆN KINH DOANH</strong><br>
                <span class="muted">(Nhân viên phụ trách)</span><br><br><br><br>
                <strong>{{ $quotation->creator?->name ?? '' }}</strong><br>
                <span class="muted">{{ $quotation->creator?->phone ?? '' }} {{ $quotation->creator?->email ? '— ' . $quotation->creator->email : '' }}</span>
            </td>
        </tr>
    </table>
</body>
</html>
