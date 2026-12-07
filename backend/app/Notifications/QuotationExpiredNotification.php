<?php

namespace App\Notifications;

use App\Models\Quotation;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class QuotationExpiredNotification extends Notification implements ShouldQueue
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
            ->subject("[SEW-CRM] Báo giá {$this->quotation->quote_code} đã hết hạn")
            ->greeting("Xin chào {$notifiable->name},")
            ->line("Báo giá {$this->quotation->quote_code} (v{$this->quotation->version}) đã quá ngày hiệu lực và được tự động chuyển sang trạng thái hết hạn (expired).")
            ->line('Nếu khách hàng vẫn còn nhu cầu, vui lòng tạo phiên bản báo giá mới.');
    }

    public function toArray(object $notifiable): array
    {
        return [
            'type' => 'quotation_expired',
            'title' => "Báo giá {$this->quotation->quote_code} đã hết hạn",
            'message' => "Báo giá {$this->quotation->quote_code} (v{$this->quotation->version}) đã quá hạn hiệu lực và tự động chuyển trạng thái expired.",
            'quotation_id' => $this->quotation->id,
            'quote_code' => $this->quotation->quote_code,
        ];
    }
}
