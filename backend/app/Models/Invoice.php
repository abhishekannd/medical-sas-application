<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Invoice extends Model
{
    use HasFactory;

    protected $fillable = [
        'invoice_number',
        'order_id',
        'buyer_id',
        'generated_by',
        'billing_entity_name',
        'billing_entity_gstin',
        'billing_entity_dl_no',
        'billing_entity_address',
        'billing_entity_state',
        'billing_entity_phone',
        'billing_entity_email',
        'buyer_business_name',
        'buyer_gstin',
        'buyer_dl_no',
        'buyer_address',
        'buyer_state',
        'subtotal',
        'cgst_amount',
        'sgst_amount',
        'igst_amount',
        'tax_amount',
        'round_off',
        'grand_total',
        'payment_status',
        'paid_amount',
        'payment_mode',
        'payment_reference',
        'issued_at',
        'due_date',
        'paid_at',
        'notes',
    ];

    protected $casts = [
        'subtotal' => 'float',
        'cgst_amount' => 'float',
        'sgst_amount' => 'float',
        'igst_amount' => 'float',
        'tax_amount' => 'float',
        'round_off' => 'float',
        'grand_total' => 'float',
        'paid_amount' => 'float',
        'issued_at' => 'datetime',
        'due_date' => 'date:Y-m-d',
        'paid_at' => 'datetime',
    ];

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    public function buyer()
    {
        return $this->belongsTo(User::class, 'buyer_id');
    }

    public function generator()
    {
        return $this->belongsTo(User::class, 'generated_by');
    }

    public function items()
    {
        return $this->hasMany(InvoiceItem::class);
    }

    public function payments()
    {
        return $this->hasMany(Payment::class);
    }
}
