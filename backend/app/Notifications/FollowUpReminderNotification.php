<?php

namespace App\Notifications;

use App\Models\CustomerActivity;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class FollowUpReminderNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public CustomerActivity $activity) {}

    public function via(object $notifiable): array
    {
        return ['database', 'mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $company = $this->activity->customer?->company_name ?? 'Khách hàng';

        return (new MailMessage)
            ->subject("[SEW-CRM] Nhắc lịch chăm sóc khách hàng: {$company}")
            ->greeting("Xin chào {$notifiable->name},")
            ->line("Hôm nay bạn có lịch chăm sóc (follow-up) với xưởng may: {$company}.")
            ->line("Ghi chú gần nhất: {$this->activity->notes}")
            ->line('Vui lòng liên hệ và cập nhật kết quả trên hệ thống.');
    }

    public function toArray(object $notifiable): array
    {
        $company = $this->activity->customer?->company_name ?? 'Khách hàng';

        return [
            'type' => 'follow_up_reminder',
            'title' => "Nhắc lịch gọi lại: {$company}",
            'message' => "Lịch chăm sóc hôm nay với {$company}. Ghi chú: {$this->activity->notes}",
            'customer_id' => $this->activity->customer_id,
            'activity_id' => $this->activity->id,
        ];
    }
}
