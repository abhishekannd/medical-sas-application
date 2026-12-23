<?php

namespace App\Services;

use App\Models\AppNotification;
use App\Models\User;

class NotificationService
{
    /**
     * Dispatch an omni-channel notification (In-App + SMS/WhatsApp/Email logs).
     * Phase 1 stores logs cleanly so real gateways (Twilio/MSG91/Meta WhatsApp/SMTP)
     * can plug straight in without altering business logic.
     */
    public function notify(
        ?User $user,
        string $eventType,
        string $title,
        string $message,
        array $channels = ['in_app', 'email', 'whatsapp', 'sms'],
        array $meta = []
    ): void {
        foreach ($channels as $channel) {
            $recipient = match ($channel) {
                'email' => $user?->email ?? 'system@sspharma.in',
                'sms', 'whatsapp' => $user?->phone ?? ($user?->email ?? 'N/A'),
                default => $user?->name ?? 'System',
            };

            AppNotification::create([
                'user_id' => $user?->id,
                'channel' => $channel,
                'recipient' => $recipient,
                'event_type' => $eventType,
                'title' => $title,
                'message' => $message,
                'meta' => $meta,
                'status' => $channel === 'in_app' ? 'sent' : 'queued',
            ]);
        }
    }

    public function notifyAdmins(
        string $eventType,
        string $title,
        string $message,
        array $channels = ['in_app', 'email'],
        array $meta = []
    ): void {
        $admins = User::where('role', 'admin')->where('status', 'active')->get();
        foreach ($admins as $admin) {
            $this->notify($admin, $eventType, $title, $message, $channels, $meta);
        }
    }
}
