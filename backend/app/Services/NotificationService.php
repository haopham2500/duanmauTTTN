<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class NotificationService
{
    public function listForUser(User $user, bool $onlyUnread = false, int $perPage = 20): LengthAwarePaginator
    {
        $query = $onlyUnread ? $user->unreadNotifications() : $user->notifications();

        return $query->latest()->paginate($perPage);
    }

    public function markAsRead(User $user, string $notificationId): void
    {
        $notification = $user->notifications()->findOrFail($notificationId);
        $notification->markAsRead();
    }

    public function markAllAsRead(User $user): void
    {
        $user->unreadNotifications->markAsRead();
    }
}
