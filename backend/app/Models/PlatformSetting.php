<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PlatformSetting extends Model
{
    use HasFactory;

    protected $fillable = ['key', 'value'];

    public static function getValue(string $key, $default = null)
    {
        $row = static::where('key', $key)->first();
        return $row ? $row->value : $default;
    }

    public static function getBillingEntity(): array
    {
        return [
            'name' => static::getValue('billing_entity_name', 'SS Pharma'),
            'gstin' => static::getValue('billing_entity_gstin', '09AABCS1429B1Z5'),
            'dl_no' => static::getValue('billing_entity_dl_no', 'DL-UP-20B-2026-88412 / 21B-88413'),
            'address' => static::getValue('billing_entity_address', 'Plot 42, Pharma Logistics Park, Industrial Area, Lucknow - 226001, Uttar Pradesh'),
            'state' => static::getValue('billing_entity_state', 'Uttar Pradesh'),
            'phone' => static::getValue('billing_entity_phone', '+91 98765 43210'),
            'email' => static::getValue('billing_entity_email', 'billing@sspharma.in'),
        ];
    }
}
