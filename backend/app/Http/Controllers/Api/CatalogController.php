<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Company;
use App\Models\Medicine;
use Illuminate\Http\Request;

class CatalogController extends Controller
{
    public function meta()
    {
        return response()->json([
            'companies' => Company::where('is_active', true)->orderBy('name')->get(['id', 'name', 'code']),
            'categories' => Category::where('is_active', true)->orderBy('name')->get(['id', 'name', 'slug']),
        ]);
    }

    /**
     * Universal Main Page catalog (Blueprint Page 4):
     * Multi-parameter search & filtering (company-wise, category-wise, product-wise).
     * Strictly hides distributor/seller identities from buyer view — unified SS Pharma catalog.
     */
    public function index(Request $request)
    {
        $query = Medicine::query()
            ->with(['company:id,name,code', 'category:id,name,slug'])
            ->where('is_active', true)
            ->whereHas('seller', function ($q) {
                $q->where('status', 'active')->where('role', 'seller');
            });

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('composition', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%")
                    ->orWhere('hsn_code', 'like', "%{$search}%")
                    ->orWhereHas('company', fn ($c) => $c->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('category', fn ($c) => $c->where('name', 'like', "%{$search}%"));
            });
        }

        if ($companyId = $request->query('company_id')) {
            $query->where('company_id', $companyId);
        }

        if ($categoryId = $request->query('category_id')) {
            $query->where('category_id', $categoryId);
        }

        if ($request->boolean('in_stock_only')) {
            $query->where('stock_qty', '>', 0);
        }

        $sort = $request->query('sort', 'name_asc');
        match ($sort) {
            'price_asc' => $query->orderBy('ptr', 'asc'),
            'price_desc' => $query->orderBy('ptr', 'desc'),
            'newest' => $query->latest(),
            'margin_desc' => $query->orderByRaw('((mrp - ptr) / NULLIF(mrp, 0)) DESC'),
            default => $query->orderBy('name', 'asc'),
        };

        $perPage = min(max((int) $request->query('per_page', 18), 6), 60);
        $medicines = $query->paginate($perPage);

        // Strip seller_id to keep distributor identity strictly isolated from buyer API
        $medicines->getCollection()->transform(function ($med) {
            $marginPct = $med->mrp > 0 ? round((($med->mrp - $med->ptr) / $med->mrp) * 100, 1) : 0;
            return [
                'id' => $med->id,
                'name' => $med->name,
                'composition' => $med->composition,
                'sku' => $med->sku,
                'hsn_code' => $med->hsn_code,
                'pack_size' => $med->pack_size,
                'batch_number' => $med->batch_number,
                'expiry_date' => $med->expiry_date?->format('Y-m-d'),
                'mrp' => $med->mrp,
                'ptr' => $med->ptr,
                'gst_rate' => $med->gst_rate,
                'margin_pct' => $marginPct,
                'stock_qty' => $med->stock_qty,
                'in_stock' => $med->stock_qty > 0,
                'min_order_qty' => $med->min_order_qty,
                'description' => $med->description,
                'image_url' => $med->image_url,
                'company' => $med->company,
                'category' => $med->category,
            ];
        });

        return response()->json($medicines);
    }

    public function show(int $id)
    {
        $med = Medicine::with(['company:id,name,code', 'category:id,name,slug'])
            ->where('is_active', true)
            ->findOrFail($id);

        return response()->json([
            'id' => $med->id,
            'name' => $med->name,
            'composition' => $med->composition,
            'sku' => $med->sku,
            'hsn_code' => $med->hsn_code,
            'pack_size' => $med->pack_size,
            'batch_number' => $med->batch_number,
            'expiry_date' => $med->expiry_date?->format('Y-m-d'),
            'mrp' => $med->mrp,
            'ptr' => $med->ptr,
            'gst_rate' => $med->gst_rate,
            'margin_pct' => $med->mrp > 0 ? round((($med->mrp - $med->ptr) / $med->mrp) * 100, 1) : 0,
            'stock_qty' => $med->stock_qty,
            'in_stock' => $med->stock_qty > 0,
            'min_order_qty' => $med->min_order_qty,
            'description' => $med->description,
            'image_url' => $med->image_url,
            'company' => $med->company,
            'category' => $med->category,
        ]);
    }
}
