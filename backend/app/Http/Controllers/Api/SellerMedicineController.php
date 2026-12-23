<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Medicine;
use App\Models\SubOrder;
use Illuminate\Http\Request;

class SellerMedicineController extends Controller
{
    public function dashboard(Request $request)
    {
        $sellerId = $request->user()->id;

        $totalProducts = Medicine::where('seller_id', $sellerId)->count();
        $activeProducts = Medicine::where('seller_id', $sellerId)->where('is_active', true)->count();
        $lowStockCount = Medicine::where('seller_id', $sellerId)
            ->whereColumn('stock_qty', '<=', 'low_stock_threshold')
            ->count();
        $expiringSoonCount = Medicine::where('seller_id', $sellerId)
            ->whereNotNull('expiry_date')
            ->whereBetween('expiry_date', [now()->toDateString(), now()->addDays(90)->toDateString()])
            ->count();

        $pendingOrders = SubOrder::where('seller_id', $sellerId)->where('status', 'pending')->count();
        $inProgressOrders = SubOrder::where('seller_id', $sellerId)
            ->whereIn('status', ['accepted', 'packing'])
            ->count();
        $dispatchedOrders = SubOrder::where('seller_id', $sellerId)
            ->whereIn('status', ['dispatched_to_hub', 'received_at_hub'])
            ->count();
        $totalFulfillmentValue = SubOrder::where('seller_id', $sellerId)
            ->whereNotIn('status', ['rejected'])
            ->sum('total_amount');

        $recentSubOrders = SubOrder::where('seller_id', $sellerId)
            ->with(['order:id,order_number,created_at', 'items'])
            ->latest()
            ->take(5)
            ->get()
            ->map(fn ($so) => [
                'id' => $so->id,
                'sub_order_number' => $so->sub_order_number,
                'order_number' => $so->order?->order_number,
                'status' => $so->status,
                'total_amount' => $so->total_amount,
                'items_count' => $so->items->count(),
                'created_at' => $so->created_at,
            ]);

        $lowStockItems = Medicine::where('seller_id', $sellerId)
            ->with('company:id,name')
            ->whereColumn('stock_qty', '<=', 'low_stock_threshold')
            ->orderBy('stock_qty')
            ->take(6)
            ->get(['id', 'name', 'company_id', 'batch_number', 'stock_qty', 'low_stock_threshold', 'expiry_date']);

        return response()->json([
            'metrics' => [
                'total_products' => $totalProducts,
                'active_products' => $activeProducts,
                'low_stock_count' => $lowStockCount,
                'expiring_soon_count' => $expiringSoonCount,
                'pending_orders' => $pendingOrders,
                'in_progress_orders' => $inProgressOrders,
                'dispatched_orders' => $dispatchedOrders,
                'total_fulfillment_value' => round((float) $totalFulfillmentValue, 2),
            ],
            'recent_sub_orders' => $recentSubOrders,
            'low_stock_items' => $lowStockItems,
        ]);
    }

    /**
     * Strictly scoped to the authenticated distributor's own inventory.
     */
    public function index(Request $request)
    {
        $query = Medicine::where('seller_id', $request->user()->id)
            ->with(['company:id,name', 'category:id,name']);

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('composition', 'like', "%{$search}%")
                    ->orWhere('batch_number', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%");
            });
        }

        if ($filter = $request->query('filter')) {
            if ($filter === 'low_stock') {
                $query->whereColumn('stock_qty', '<=', 'low_stock_threshold');
            } elseif ($filter === 'out_of_stock') {
                $query->where('stock_qty', 0);
            } elseif ($filter === 'expiring_soon') {
                $query->whereNotNull('expiry_date')
                    ->where('expiry_date', '<=', now()->addDays(90)->toDateString());
            }
        }

        $medicines = $query->latest()->get();

        return response()->json(['medicines' => $medicines]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'company_id' => 'required|exists:companies,id',
            'category_id' => 'required|exists:categories,id',
            'name' => 'required|string|max:160',
            'composition' => 'nullable|string|max:255',
            'sku' => 'nullable|string|max:60',
            'hsn_code' => 'nullable|string|max:20',
            'pack_size' => 'required|string|max:60',
            'batch_number' => 'required|string|max:60',
            'expiry_date' => 'required|date',
            'mrp' => 'required|numeric|min:0.01',
            'ptr' => 'required|numeric|min:0.01',
            'gst_rate' => 'required|numeric|in:0,5,12,18,28',
            'stock_qty' => 'required|integer|min:0',
            'min_order_qty' => 'nullable|integer|min:1',
            'low_stock_threshold' => 'nullable|integer|min:0',
            'is_active' => 'nullable|boolean',
            'description' => 'nullable|string|max:1000',
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
        ]);

        $imagePath = null;
        if ($request->hasFile('image')) {
            $imagePath = $request->file('image')->store('medicines', 'public');
        }
        unset($data['image']);

        $medicine = Medicine::create([
            ...$data,
            'seller_id' => $request->user()->id,
            'hsn_code' => $data['hsn_code'] ?? '3004',
            'min_order_qty' => $data['min_order_qty'] ?? 1,
            'low_stock_threshold' => $data['low_stock_threshold'] ?? 25,
            'is_active' => $data['is_active'] ?? true,
            'image_path' => $imagePath,
        ]);

        return response()->json([
            'message' => 'Medicine added to your inventory.',
            'medicine' => $medicine->load(['company:id,name', 'category:id,name']),
        ], 201);
    }

    public function update(Request $request, int $id)
    {
        $medicine = Medicine::where('seller_id', $request->user()->id)->findOrFail($id);

        $data = $request->validate([
            'company_id' => 'sometimes|exists:companies,id',
            'category_id' => 'sometimes|exists:categories,id',
            'name' => 'sometimes|string|max:160',
            'composition' => 'nullable|string|max:255',
            'sku' => 'nullable|string|max:60',
            'hsn_code' => 'nullable|string|max:20',
            'pack_size' => 'sometimes|string|max:60',
            'batch_number' => 'sometimes|string|max:60',
            'expiry_date' => 'sometimes|date',
            'mrp' => 'sometimes|numeric|min:0.01',
            'ptr' => 'sometimes|numeric|min:0.01',
            'gst_rate' => 'sometimes|numeric|in:0,5,12,18,28',
            'stock_qty' => 'sometimes|integer|min:0',
            'min_order_qty' => 'nullable|integer|min:1',
            'low_stock_threshold' => 'nullable|integer|min:0',
            'is_active' => 'nullable|boolean',
            'description' => 'nullable|string|max:1000',
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048',
        ]);

        if ($request->hasFile('image')) {
            $data['image_path'] = $request->file('image')->store('medicines', 'public');
        }
        unset($data['image']);

        $medicine->update($data);

        return response()->json([
            'message' => 'Medicine updated successfully.',
            'medicine' => $medicine->fresh()->load(['company:id,name', 'category:id,name']),
        ]);
    }

    public function updateStock(Request $request, int $id)
    {
        $medicine = Medicine::where('seller_id', $request->user()->id)->findOrFail($id);
        $data = $request->validate([
            'stock_qty' => 'required|integer|min:0|max:1000000',
            'is_active' => 'nullable|boolean',
        ]);

        $medicine->update($data);

        return response()->json([
            'message' => "Stock updated for {$medicine->name}.",
            'medicine' => $medicine->fresh(),
        ]);
    }

    public function destroy(Request $request, int $id)
    {
        $medicine = Medicine::where('seller_id', $request->user()->id)->findOrFail($id);
        $medicine->delete();

        return response()->json(['message' => 'Medicine removed from inventory.']);
    }
}
