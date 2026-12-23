<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class InvoiceItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'invoice_id',
        'medicine_name',
        'company_name',
        'hsn_code',
        'pack_size',
        'batch_number',
        'expiry_date',
        'mrp',
        'unit_price',
        'quantity',
        'gst_rate',
        'taxable_amount',
        'cgst_amount',
        'sgst_amount',
        'igst_amount',
        'line_total',
    ];

    protected $casts = [
        'expiry_date' => 'date:Y-m-d',
        'mrp' => 'float',
        'unit_price' => 'float',
        'quantity' => 'integer',
        'gst_rate' => 'float',
        'taxable_amount' => 'float',
        'cgst_amount' => 'float',
        'sgst_amount' => 'float',
        'igst_amount' => 'float',
        'line_total' => 'float',
    ];

    public function invoice()
    {
        return $this->belongsTo(Invoice::class);
    }
}
