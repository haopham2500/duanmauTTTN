<?php

namespace App\Console\Commands;

use App\Services\AlertSchedulerService;
use Illuminate\Console\Command;

class SendDailyCrmAlertsCommand extends Command
{
    protected $signature = 'app:send-daily-crm-alerts';

    protected $description = 'Quét lịch chăm sóc khách hàng hôm nay và tự động chuyển trạng thái báo giá hết hạn';

    public function handle(AlertSchedulerService $schedulerService): int
    {
        $result = $schedulerService->runDailyAlerts();

        $this->info("Đã gửi {$result['follow_up_reminders_sent']} nhắc lịch follow-up và chuyển hết hạn {$result['quotations_expired']} báo giá.");

        return self::SUCCESS;
    }
}
