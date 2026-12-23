<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Medicine extends Model
{
    use HasFactory;

    protected $fillable = [
        'seller_id',
        'company_id',
        'category_id',
        'name',
        'composition',
        'sku',
        'hsn_code',
        'pack_size',
        'batch_number',
        'expiry_date',
        'mrp',
        'ptr',
        'gst_rate',
        'stock_qty',
        'min_order_qty',
        'low_stock_threshold',
        'is_active',
        'description',
        'image_path',
    ];

    protected $appends = ['image_url'];

    public function getImageUrlAttribute(): ?string
    {
        if (!$this->image_path) {
            return null;
        }
        return '/storage/' . ltrim($this->image_path, '/');
    }

    protected $casts = [
        'expiry_date' => 'date:Y-m-d',
        'mrp' => 'float',
        'ptr' => 'float',
        'gst_rate' => 'float',
        'stock_qty' => 'integer',
        'min_order_qty' => 'integer',
        'low_stock_threshold' => 'integer',
        'is_active' => 'boolean',
    ];

    public function seller()
    {
        return $this->belongsTo(User::class, 'seller_id');
    }

    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    public function category()
    {
        return $this->belongsTo(Category::class);
    }
}
