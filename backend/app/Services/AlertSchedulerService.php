<?php

namespace App\Services;

use App\Models\CustomerActivity;
use App\Models\Quotation;
use App\Notifications\FollowUpReminderNotification;
use App\Notifications\QuotationExpiredNotification;

class AlertSchedulerService
{
    public function runDailyAlerts(): array
    {
        $followUpCount = $this->sendFollowUpReminders();
        $expiredCount = $this->expireOverdueQuotations();

        return [
            'follow_up_reminders_sent' => $followUpCount,
            'quotations_expired' => $expiredCount,
            'executed_at' => now()->toDateTimeString(),
        ];
    }

    public function sendFollowUpReminders(): int
    {
        $activities = CustomerActivity::with(['customer', 'user'])
            ->where('is_completed', false)
            ->whereDate('next_follow_up_at', now()->toDateString())
            ->get();

        $sent = 0;
        foreach ($activities as $activity) {
            if ($activity->user) {
                $activity->user->notify(new FollowUpReminderNotification($activity));
                $sent++;
            }
        }

        return $sent;
    }

    public function expireOverdueQuotations(): int
    {
        $quotations = Quotation::with(['creator', 'opportunity.customer'])
            ->where('status', 'sent')
            ->whereDate('valid_until', '<', now()->toDateString())
            ->get();

        $expired = 0;
        foreach ($quotations as $quotation) {
            $quotation->update(['status' => 'expired']);
            if ($quotation->creator) {
                $quotation->creator->notify(new QuotationExpiredNotification($quotation));
            }
            $expired++;
        }

        return $expired;
    }
}
