<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class OrderItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_id',
        'sub_order_id',
        'medicine_id',
        'seller_id',
        'medicine_name',
        'company_name',
        'category_name',
        'composition',
        'hsn_code',
        'pack_size',
        'batch_number',
        'expiry_date',
        'mrp',
        'unit_price',
        'gst_rate',
        'quantity',
        'fulfilled_qty',
        'taxable_amount',
        'tax_amount',
        'line_total',
    ];

    protected $casts = [
        'expiry_date' => 'date:Y-m-d',
        'mrp' => 'float',
        'unit_price' => 'float',
        'gst_rate' => 'float',
        'quantity' => 'integer',
        'fulfilled_qty' => 'integer',
        'taxable_amount' => 'float',
        'tax_amount' => 'float',
        'line_total' => 'float',
    ];

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    public function subOrder()
    {
        return $this->belongsTo(SubOrder::class);
    }

    public function medicine()
    {
        return $this->belongsTo(Medicine::class);
    }

    public function seller()
    {
        return $this->belongsTo(User::class, 'seller_id');
    }
}
