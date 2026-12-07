<?php

namespace App\Notifications;

use App\Models\Quotation;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class QuotationApprovalResultNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Quotation $quotation,
        public bool $approved,
        public string $managerName
    ) {}

    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $statusText = $this->approved ? 'ĐÃ ĐƯỢC PHÊ DUYỆT' : 'ĐÃ BỊ TỪ CHỐI';

        $mail = (new MailMessage)
            ->subject("[SEW-CRM] Báo giá {$this->quotation->quote_code} (v{$this->quotation->version}) {$statusText}")
            ->greeting("Xin chào {$notifiable->name},")
            ->line("Báo giá {$this->quotation->quote_code} phiên bản {$this->quotation->version} đã được xử lý bởi {$this->managerName}.")
            ->line("Trạng thái: {$statusText}.");

        if (! $this->approved && $this->quotation->rejection_reason) {
            $mail->line("Lý do từ chối: {$this->quotation->rejection_reason}");
        }

        return $mail->line('Vui lòng đăng nhập hệ thống SEW-CRM để xem chi tiết.');
    }

    public function toArray(object $notifiable): array
    {
        return [
            'type' => $this->approved ? 'quotation_approved' : 'quotation_rejected',
            'title' => $this->approved
                ? "Báo giá {$this->quotation->quote_code} đã được duyệt"
                : "Báo giá {$this->quotation->quote_code} bị từ chối",
            'message' => $this->approved
                ? "{$this->managerName} đã phê duyệt báo giá {$this->quotation->quote_code} (v{$this->quotation->version}). Bạn có thể xuất PDF và gửi khách hàng."
                : "{$this->managerName} đã từ chối báo giá {$this->quotation->quote_code} (v{$this->quotation->version}). Lý do: {$this->quotation->rejection_reason}",
            'quotation_id' => $this->quotation->id,
            'quote_code' => $this->quotation->quote_code,
        ];
    }
}
