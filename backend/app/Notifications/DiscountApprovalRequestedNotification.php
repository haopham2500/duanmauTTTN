<?php

namespace App\Notifications;

use App\Models\Quotation;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class DiscountApprovalRequestedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public Quotation $quotation) {}

    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject("[SEW-CRM] Yêu cầu phê duyệt chiết khấu: {$this->quotation->quote_code}")
            ->greeting("Xin chào {$notifiable->name},")
            ->line("Báo giá {$this->quotation->quote_code} (v{$this->quotation->version}) có chiết khấu {$this->quotation->discount_percent}% hoặc đơn giá dưới giá sàn, cần bạn phê duyệt.")
            ->line('Vui lòng vào mục Phê duyệt chiết khấu trên hệ thống SEW-CRM để xử lý.');
    }

    public function toArray(object $notifiable): array
    {
        return [
            'type' => 'discount_approval_requested',
            'title' => "Yêu cầu duyệt báo giá {$this->quotation->quote_code}",
            'message' => "Báo giá {$this->quotation->quote_code} (v{$this->quotation->version}) đang chờ phê duyệt chiết khấu ({$this->quotation->discount_percent}%).",
            'quotation_id' => $this->quotation->id,
            'quote_code' => $this->quotation->quote_code,
        ];
    }
}
