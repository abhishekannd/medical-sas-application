<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppNotification;
use App\Models\Invoice;
use App\Models\Medicine;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PlatformSetting;
use App\Models\SubOrder;
use App\Models\User;
use App\Services\NotificationService;
use App\Services\OrderRoutingService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AdminController extends Controller
{
    public function __construct(
        protected OrderRoutingService $routing,
        protected NotificationService $notifications
    ) {
    }

    public function dashboard()
    {
        $totalOrders = Order::count();
        $totalRevenue = (float) Invoice::sum('grand_total');
        $collectedPayments = (float) Invoice::sum('paid_amount');
        $pendingReceivables = max(0, round($totalRevenue - $collectedPayments, 2));
        $grossOrderValue = (float) Order::whereNotIn('status', ['cancelled'])->sum('grand_total');

        $activeBuyers = User::where('role', 'buyer')->where('status', 'active')->count();
        $activeSellers = User::where('role', 'seller')->where('status', 'active')->count();
        $pendingApprovals = User::where('status', 'pending')->count();
        $totalMedicines = Medicine::count();
        $lowStockAlerts = Medicine::whereColumn('stock_qty', '<=', 'low_stock_threshold')->count();
        $expiryAlerts = Medicine::whereNotNull('expiry_date')
            ->where('expiry_date', '<=', now()->addDays(90)->toDateString())
            ->count();

        $ordersByStatus = Order::select('status', DB::raw('COUNT(*) as count'))
            ->groupBy('status')
            ->get()
            ->map(fn ($r) => [
                'status' => $r->status,
                'label' => ucwords(str_replace('_', ' ', $r->status)),
                'count' => (int) $r->count,
            ]);

        $categoryBreakdown = OrderItem::select('category_name', DB::raw('SUM(line_total) as revenue'), DB::raw('SUM(quantity) as units'))
            ->groupBy('category_name')
            ->orderByDesc('revenue')
            ->take(6)
            ->get()
            ->map(fn ($r) => [
                'category' => $r->category_name ?: 'General',
                'revenue' => round((float) $r->revenue, 2),
                'units' => (int) $r->units,
            ]);

        $sellerPerformance = SubOrder::select(
            'seller_id',
            DB::raw('COUNT(*) as sub_orders'),
            DB::raw("SUM(CASE WHEN status = 'received_at_hub' THEN 1 ELSE 0 END) as fulfilled"),
            DB::raw('SUM(total_amount) as value')
        )
            ->with('seller:id,business_name,name,city')
            ->groupBy('seller_id')
            ->orderByDesc('value')
            ->get()
            ->map(fn ($r) => [
                'seller_id' => $r->seller_id,
                'business_name' => $r->seller?->business_name ?: $r->seller?->name,
                'city' => $r->seller?->city,
                'sub_orders' => (int) $r->sub_orders,
                'fulfilled' => (int) $r->fulfilled,
                'value' => round((float) $r->value, 2),
            ]);

        $recentOrders = Order::with(['buyer:id,business_name,name', 'subOrders:id,order_id,status', 'invoice:id,order_id,invoice_number,payment_status'])
            ->latest()
            ->take(6)
            ->get();

        $notificationStats = AppNotification::select('channel', DB::raw('COUNT(*) as count'))
            ->groupBy('channel')
            ->pluck('count', 'channel');

        return response()->json([
            'metrics' => [
                'total_orders' => $totalOrders,
                'gross_order_value' => round($grossOrderValue, 2),
                'invoiced_revenue' => round($totalRevenue, 2),
                'collected_payments' => round($collectedPayments, 2),
                'pending_receivables' => $pendingReceivables,
                'active_buyers' => $activeBuyers,
                'active_sellers' => $activeSellers,
                'pending_approvals' => $pendingApprovals,
                'total_medicines' => $totalMedicines,
                'low_stock_alerts' => $lowStockAlerts,
                'expiry_alerts' => $expiryAlerts,
                'ready_to_invoice' => Order::where('status', 'collected')->whereDoesntHave('invoice')->count(),
            ],
            'orders_by_status' => $ordersByStatus,
            'category_breakdown' => $categoryBreakdown,
            'seller_performance' => $sellerPerformance,
            'recent_orders' => $recentOrders,
            'notification_stats' => $notificationStats,
        ]);
    }

    public function users(Request $request)
    {
        $query = User::query()->withCount(['medicines', 'orders', 'subOrders']);

        if ($role = $request->query('role')) {
            $query->where('role', $role);
        }
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('business_name', 'like', "%{$search}%")
                    ->orWhere('drug_license_no', 'like', "%{$search}%")
                    ->orWhere('gstin', 'like', "%{$search}%");
            });
        }

        return response()->json(['users' => $query->latest()->get()]);
    }

    public function updateUserStatus(Request $request, int $id)
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['pending', 'active', 'suspended'])],
        ]);

        $user = User::findOrFail($id);
        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'Cannot change your own account status.'], 422);
        }

        $user->update(['status' => $data['status']]);

        $this->notifications->notify(
            $user,
            'account_status_changed',
            "Account Status: " . ucfirst($data['status']),
            "Your SS Pharma account ({$user->business_name}) status has been updated to " . strtoupper($data['status']) . ".",
            ['in_app', 'email', 'sms', 'whatsapp']
        );

        return response()->json([
            'message' => "User status updated to {$data['status']}.",
            'user' => $user->fresh(),
        ]);
    }

    public function orders(Request $request)
    {
        $query = Order::with([
            'buyer:id,name,business_name,email,phone,city,state,gstin,drug_license_no',
            'subOrders.seller:id,name,business_name,phone,city',
            'subOrders.items',
            'invoice:id,order_id,invoice_number,grand_total,payment_status,paid_amount,issued_at',
        ])->latest();

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                    ->orWhereHas('buyer', fn ($b) => $b->where('business_name', 'like', "%{$search}%")
                        ->orWhere('name', 'like', "%{$search}%"));
            });
        }

        return response()->json(['orders' => $query->get()]);
    }

    public function receiveSubOrder(int $subOrderId)
    {
        $subOrder = SubOrder::with(['order', 'seller'])->findOrFail($subOrderId);
        $subOrder->update([
            'status' => 'received_at_hub',
            'received_at' => now(),
        ]);

        $order = $this->routing->syncMasterOrderStatus($subOrder->order);

        return response()->json([
            'message' => "Sub-order {$subOrder->sub_order_number} marked received at SS Pharma Hub.",
            'sub_order' => $subOrder->fresh(),
            'order_status' => $order->status,
        ]);
    }

    public function updateOrderLogistics(Request $request, int $orderId)
    {
        $order = Order::with('buyer')->findOrFail($orderId);
        $data = $request->validate([
            'status' => ['required', Rule::in(['collected', 'dispatched', 'delivered', 'cancelled'])],
            'delivery_partner' => 'nullable|string|max:120',
            'delivery_tracking_no' => 'nullable|string|max:120',
        ]);

        $order->status = $data['status'];
        if (array_key_exists('delivery_partner', $data)) {
            $order->delivery_partner = $data['delivery_partner'];
        }
        if (array_key_exists('delivery_tracking_no', $data)) {
            $order->delivery_tracking_no = $data['delivery_tracking_no'];
        }
        if ($data['status'] === 'dispatched' && !$order->dispatched_at) {
            $order->dispatched_at = now();
        }
        if ($data['status'] === 'delivered' && !$order->delivered_at) {
            $order->delivered_at = now();
        }
        $order->save();

        $this->notifications->notify(
            $order->buyer,
            'order_logistics_updated',
            "Order {$order->order_number} is now " . ucfirst($data['status']),
            "Your SS Pharma order {$order->order_number} status is updated to " . strtoupper($data['status']) .
                ($order->delivery_partner ? " via {$order->delivery_partner}" : '') .
                ($order->delivery_tracking_no ? " (Tracking: {$order->delivery_tracking_no})" : '') . ".",
            ['in_app', 'sms', 'whatsapp', 'email'],
            ['order_id' => $order->id]
        );

        return response()->json([
            'message' => "Order {$order->order_number} updated to {$data['status']}.",
            'order' => $order->fresh(),
        ]);
    }

    public function inventory(Request $request)
    {
        $query = Medicine::with([
            'seller:id,business_name,name,city',
            'company:id,name',
            'category:id,name',
        ]);

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('composition', 'like', "%{$search}%")
                    ->orWhere('batch_number', 'like', "%{$search}%");
            });
        }

        if ($sellerId = $request->query('seller_id')) {
            $query->where('seller_id', $sellerId);
        }

        if ($filter = $request->query('filter')) {
            if ($filter === 'low_stock') {
                $query->whereColumn('stock_qty', '<=', 'low_stock_threshold');
            } elseif ($filter === 'expiring_soon') {
                $query->whereNotNull('expiry_date')
                    ->where('expiry_date', '<=', now()->addDays(90)->toDateString());
            } elseif ($filter === 'out_of_stock') {
                $query->where('stock_qty', 0);
            }
        }

        return response()->json([
            'medicines' => $query->orderBy('expiry_date')->get(),
            'sellers' => User::where('role', 'seller')->orderBy('business_name')->get(['id', 'business_name', 'name']),
        ]);
    }

    public function settings()
    {
        return response()->json(['billing_entity' => PlatformSetting::getBillingEntity()]);
    }

    public function updateSettings(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:120',
            'gstin' => 'required|string|max:30',
            'dl_no' => 'required|string|max:120',
            'address' => 'required|string|max:500',
            'state' => 'required|string|max:100',
            'phone' => 'nullable|string|max:30',
            'email' => 'nullable|email|max:120',
        ]);

        foreach ($data as $key => $value) {
            PlatformSetting::updateOrCreate(
                ['key' => "billing_entity_{$key}"],
                ['value' => $value]
            );
        }

        return response()->json([
            'message' => 'SS Pharma billing settings updated.',
            'billing_entity' => PlatformSetting::getBillingEntity(),
        ]);
    }
}
