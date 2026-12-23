<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_number',
        'buyer_id',
        'status',
        'subtotal',
        'tax_amount',
        'grand_total',
        'shipping_address',
        'notes',
        'payment_method',
        'delivery_partner',
        'delivery_tracking_no',
        'dispatched_at',
        'delivered_at',
    ];

    protected $casts = [
        'subtotal' => 'float',
        'tax_amount' => 'float',
        'grand_total' => 'float',
        'dispatched_at' => 'datetime',
        'delivered_at' => 'datetime',
    ];

    public function buyer()
    {
        return $this->belongsTo(User::class, 'buyer_id');
    }

    public function subOrders()
    {
        return $this->hasMany(SubOrder::class);
    }

    public function items()
    {
        return $this->hasMany(OrderItem::class);
    }

    public function invoice()
    {
        return $this->hasOne(Invoice::class);
    }
}
