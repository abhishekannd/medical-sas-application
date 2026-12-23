<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppNotification;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request)
    {
        $notifications = AppNotification::where('user_id', $request->user()->id)
            ->where('channel', 'in_app')
            ->latest()
            ->take(50)
            ->get();

        $unreadCount = AppNotification::where('user_id', $request->user()->id)
            ->where('channel', 'in_app')
            ->whereNull('read_at')
            ->count();

        return response()->json([
            'notifications' => $notifications,
            'unread_count' => $unreadCount,
        ]);
    }

    public function markRead(Request $request, int $id)
    {
        $notification = AppNotification::where('user_id', $request->user()->id)->findOrFail($id);
        $notification->update(['read_at' => now(), 'status' => 'read']);

        return response()->json(['message' => 'Notification marked as read.']);
    }

    public function markAllRead(Request $request)
    {
        AppNotification::where('user_id', $request->user()->id)
            ->where('channel', 'in_app')
            ->whereNull('read_at')
            ->update(['read_at' => now(), 'status' => 'read']);

        return response()->json(['message' => 'All notifications marked as read.']);
    }

    /**
     * Admin omni-channel communications log (In-App, SMS, WhatsApp, Email).
     */
    public function adminLog(Request $request)
    {
        $query = AppNotification::with('user:id,name,business_name,role')->latest();

        if ($channel = $request->query('channel')) {
            $query->where('channel', $channel);
        }
        if ($event = $request->query('event_type')) {
            $query->where('event_type', $event);
        }

        $logs = $query->take(150)->get();
        $counts = [
            'all' => AppNotification::count(),
            'in_app' => AppNotification::where('channel', 'in_app')->count(),
            'whatsapp' => AppNotification::where('channel', 'whatsapp')->count(),
            'sms' => AppNotification::where('channel', 'sms')->count(),
            'email' => AppNotification::where('channel', 'email')->count(),
        ];

        return response()->json([
            'logs' => $logs,
            'counts' => $counts,
        ]);
    }
}
