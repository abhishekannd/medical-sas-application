<?php

namespace Database\Seeders;

use App\Models\AppNotification;
use App\Models\Category;
use App\Models\Company;
use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\Medicine;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\PlatformSetting;
use App\Models\SubOrder;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run()
    {
        // 1. SS Pharma Billing Entity Settings
        $settings = [
            'billing_entity_name' => 'SS Pharma',
            'billing_entity_gstin' => '09AABCS1429B1Z5',
            'billing_entity_dl_no' => 'DL-UP-20B-2026-88412 / 21B-88413',
            'billing_entity_address' => 'Plot 42, Pharma Logistics Park, Industrial Area, Lucknow - 226001, Uttar Pradesh',
            'billing_entity_state' => 'Uttar Pradesh',
            'billing_entity_phone' => '+91 98765 43210',
            'billing_entity_email' => 'billing@sspharma.in',
        ];
        foreach ($settings as $key => $val) {
            PlatformSetting::updateOrCreate(['key' => $key], ['value' => $val]);
        }

        // 2. Users (Password for all demo accounts: "password")
        $password = Hash::make('password');

        $admin = User::create([
            'name' => 'Abhishek Anand (Admin)',
            'email' => 'admin.abhishekanand@gmail.com',
            'phone' => '9876543210',
            'password' => Hash::make('Abhishek@1234'),
            'role' => 'admin',
            'status' => 'active',
            'business_name' => 'SS Pharma HQ',
            'business_type' => 'admin_hub',
            'drug_license_no' => 'DL-UP-20B-2026-88412',
            'gstin' => '09AABCS1429B1Z5',
            'address' => 'Plot 42, Pharma Logistics Park, Industrial Area',
            'city' => 'Lucknow',
            'state' => 'Uttar Pradesh',
            'pincode' => '226001',
        ]);

        $seller1 = User::create([
            'name' => 'Abhishek Anand',
            'email' => 'abhishekanand@gmail.com',
            'phone' => '9811100001',
            'password' => Hash::make('Abhishek@1234'),
            'role' => 'seller',
            'status' => 'active',
            'business_name' => 'Apex Medico Distributors',
            'business_type' => 'distributor',
            'drug_license_no' => 'DL-UP-20B-44109',
            'gstin' => '09AADCA4410K1Z2',
            'address' => '18 Transport Nagar, Warehouse Block B',
            'city' => 'Lucknow',
            'state' => 'Uttar Pradesh',
            'pincode' => '226012',
        ]);

        $seller2 = User::create([
            'name' => 'Suresh Agarwal',
            'email' => 'medlife@sspharma.in',
            'phone' => '9811100002',
            'password' => $password,
            'role' => 'seller',
            'status' => 'active',
            'business_name' => 'Medlife Wholesale Hub',
            'business_type' => 'distributor',
            'drug_license_no' => 'DL-UP-20B-55218',
            'gstin' => '09AABCM5521M1Z8',
            'address' => '92 Civil Lines, Pharma Arcade',
            'city' => 'Kanpur',
            'state' => 'Uttar Pradesh',
            'pincode' => '208001',
        ]);

        $seller3 = User::create([
            'name' => 'Anita Verma',
            'email' => 'globalpharma@sspharma.in',
            'phone' => '9811100003',
            'password' => $password,
            'role' => 'seller',
            'status' => 'active',
            'business_name' => 'Global Care Pharma Supply',
            'business_type' => 'distributor',
            'drug_license_no' => 'DL-DL-20B-77901',
            'gstin' => '07AAACG7790P1Z4',
            'address' => 'Plot 11, Okhla Industrial Phase II',
            'city' => 'New Delhi',
            'state' => 'Delhi',
            'pincode' => '110020',
        ]);

        // Pending Seller (demonstrates Admin approval workflow)
        User::create([
            'name' => 'Manoj Tiwari',
            'email' => 'pending.seller@sspharma.in',
            'phone' => '9811100004',
            'password' => $password,
            'role' => 'seller',
            'status' => 'pending',
            'business_name' => 'Shree Balaji Pharma Agencies',
            'business_type' => 'distributor',
            'drug_license_no' => 'DL-UP-20B-99104',
            'gstin' => '09AADCS9910L1Z1',
            'address' => '45 Station Road',
            'city' => 'Prayagraj',
            'state' => 'Uttar Pradesh',
            'pincode' => '211001',
        ]);

        $buyer1 = User::create([
            'name' => 'Sushant Mishra',
            'email' => 'sushantmishra@gmail.com',
            'phone' => '9822200001',
            'password' => Hash::make('Sushant@1234'),
            'role' => 'buyer',
            'status' => 'active',
            'business_name' => 'Gupta Medical Store',
            'business_type' => 'retailer',
            'drug_license_no' => 'DL-UP-20-33219 / 21-33220',
            'gstin' => '09AABCG3321H1Z6',
            'address' => 'Shop 12, Hazratganj Main Market',
            'city' => 'Lucknow',
            'state' => 'Uttar Pradesh',
            'pincode' => '226001',
        ]);

        $buyer2 = User::create([
            'name' => 'Priya Singh',
            'email' => 'arogya@sspharma.in',
            'phone' => '9822200002',
            'password' => $password,
            'role' => 'buyer',
            'status' => 'active',
            'business_name' => 'Arogya Semi-Wholesalers',
            'business_type' => 'semi_wholesaler',
            'drug_license_no' => 'DL-UP-20B-61209',
            'gstin' => '09AAACA6120J1Z3',
            'address' => '74 Lanka Crossing',
            'city' => 'Varanasi',
            'state' => 'Uttar Pradesh',
            'pincode' => '221005',
        ]);

        $buyer3 = User::create([
            'name' => 'Deepak Joshi',
            'email' => 'metro@sspharma.in',
            'phone' => '9822200003',
            'password' => $password,
            'role' => 'buyer',
            'status' => 'active',
            'business_name' => 'Metro Health Chemist',
            'business_type' => 'retailer',
            'drug_license_no' => 'DL-RJ-20-88412',
            'gstin' => '08AABCM8841E1Z9',
            'address' => 'MI Road, Near Panch Batti',
            'city' => 'Jaipur',
            'state' => 'Rajasthan',
            'pincode' => '302001',
        ]);

        // 3. Companies
        $companiesData = [
            ['name' => 'Cipla', 'code' => 'CIP'],
            ['name' => 'Sun Pharma', 'code' => 'SUN'],
            ['name' => 'Mankind Pharma', 'code' => 'MNK'],
            ['name' => "Dr. Reddy's", 'code' => 'DRL'],
            ['name' => 'Lupin', 'code' => 'LUP'],
            ['name' => 'Alkem Labs', 'code' => 'ALK'],
            ['name' => 'Abbott India', 'code' => 'ABT'],
            ['name' => 'Zydus Cadila', 'code' => 'ZYD'],
        ];
        $companies = [];
        foreach ($companiesData as $c) {
            $companies[$c['name']] = Company::create($c);
        }

        // 4. Categories
        $categoriesData = [
            'Antibiotics',
            'Analgesics & Antipyretics',
            'Cardiac Care',
            'Diabetes Care',
            'Gastrointestinal',
            'Respiratory',
            'Vitamins & Supplements',
            'Dermatology',
        ];
        $categories = [];
        foreach ($categoriesData as $cat) {
            $categories[$cat] = Category::create([
                'name' => $cat,
                'slug' => Str::slug($cat),
            ]);
        }

        // 5. Medicines across the 3 independent distributors
        $medRows = [
            // Apex Medico Distributors (seller1)
            [$seller1->id, 'Cipla', 'Antibiotics', 'Azee 500 Tablet', 'Azithromycin 500mg', '30042064', '10x5 Tablets', 'AZ2601A', '+14 months', 132.00, 96.50, 12, 420, 5, 30],
            [$seller1->id, 'Cipla', 'Respiratory', 'Montair LC Tablet', 'Montelukast 10mg + Levocetirizine 5mg', '30049099', '10x15 Tablets', 'ML2604B', '+16 months', 245.00, 182.00, 12, 310, 5, 25],
            [$seller1->id, 'Cipla', 'Respiratory', 'Asthalin Inhaler 100mcg', 'Salbutamol 100mcg', '30049099', '200 MD Inhaler', 'AS2602C', '+10 months', 168.00, 128.40, 12, 18, 2, 25], // Low stock
            [$seller1->id, 'Sun Pharma', 'Gastrointestinal', 'Pantocid 40 Tablet', 'Pantoprazole 40mg', '30049099', '10x15 Tablets', 'PN2611A', '+18 months', 165.00, 121.00, 12, 550, 5, 40],
            [$seller1->id, 'Sun Pharma', 'Cardiac Care', 'Rosuvas 10 Tablet', 'Rosuvastatin 10mg', '30049099', '10x10 Tablets', 'RS2608D', '+12 months', 284.00, 210.50, 12, 240, 5, 25],
            [$seller1->id, 'Sun Pharma', 'Diabetes Care', 'Volibo 0.3 Tablet', 'Voglibose 0.3mg', '30049099', '10x15 Tablets', 'VB2512X', '+45 days', 198.00, 149.00, 5, 90, 5, 20], // Expiring soon
            [$seller1->id, 'Abbott India', 'Gastrointestinal', 'Digene Mint Syrup', 'Aluminium Hydroxide + Magnesium', '30049099', '200ml Bottle', 'DG2607M', '+15 months', 142.00, 108.00, 12, 280, 5, 30],
            [$seller1->id, 'Abbott India', 'Vitamins & Supplements', 'Thyronorm 50mcg Tablet', 'Thyroxine Sodium 50mcg', '30043919', '120 Tablets Bottle', 'TN2603E', '+20 months', 188.00, 142.50, 5, 350, 5, 30],

            // Medlife Wholesale Hub (seller2)
            [$seller2->id, 'Mankind Pharma', 'Antibiotics', 'Moxikind-CV 625 Tablet', 'Amoxycillin 500mg + Clavulanic Acid 125mg', '30041010', '10x10 Tablets', 'MK2605F', '+14 months', 223.00, 162.00, 12, 600, 5, 40],
            [$seller2->id, 'Mankind Pharma', 'Vitamins & Supplements', 'Health OK Multivitamin', 'Multivitamin + Taurine + Ginseng', '21069099', '10x15 Tablets', 'HO2609A', '+18 months', 150.00, 109.00, 18, 390, 5, 30],
            [$seller2->id, 'Mankind Pharma', 'Analgesics & Antipyretics', 'Dolo-650 Advance Pack', 'Paracetamol 650mg', '30049069', '10x15 Tablets', 'DL2602P', '+22 months', 34.00, 24.50, 12, 950, 10, 80],
            [$seller2->id, 'Alkem Labs', 'Antibiotics', 'Taxim-O 200 Tablet', 'Cefixime 200mg', '30042019', '10x10 Tablets', 'TX2604K', '+11 months', 112.00, 82.00, 12, 16, 5, 30], // Low stock
            [$seller2->id, 'Alkem Labs', 'Gastrointestinal', 'Pan-D Capsule', 'Pantoprazole 40mg + Domperidone 30mg', '30049099', '10x15 Capsules', 'PD2610R', '+17 months', 208.00, 152.00, 12, 480, 5, 35],
            [$seller2->id, 'Alkem Labs', 'Vitamins & Supplements', 'A to Z NS+ Tablet', 'Multivitamin & Multimineral', '21069099', '10x15 Tablets', 'AZ2606N', '+13 months', 148.00, 108.50, 18, 290, 5, 25],
            [$seller2->id, 'Lupin', 'Cardiac Care', 'Ecosprin 75 Tablet', 'Aspirin 75mg', '30049069', '10x14 Tablets', 'EC2603G', '+24 months', 12.00, 8.80, 5, 1200, 10, 100],
            [$seller2->id, 'Lupin', 'Diabetes Care', 'Gluconorm-G2 Tablet', 'Glimepiride 2mg + Metformin 500mg', '30049099', '10x15 Tablets', 'GN2511Q', '+60 days', 192.00, 143.00, 5, 140, 5, 25], // Expiring soon

            // Global Care Pharma Supply (seller3)
            [$seller3->id, "Dr. Reddy's", 'Gastrointestinal', 'Omez 20 Capsule', 'Omeprazole 20mg', '30049099', '10x20 Capsules', 'OM2607H', '+19 months', 105.00, 76.50, 12, 520, 5, 40],
            [$seller3->id, "Dr. Reddy's", 'Analgesics & Antipyretics', 'Nise 100 Tablet', 'Nimesulide 100mg', '30049069', '10x15 Tablets', 'NS2605T', '+14 months', 98.00, 71.00, 12, 410, 5, 30],
            [$seller3->id, "Dr. Reddy's", 'Dermatology', 'Clop-G Cream', 'Clobetasol + Gentamicin', '30043200', '30g Tube', 'CG2608U', '+15 months', 86.00, 62.50, 12, 12, 5, 20], // Low stock
            [$seller3->id, 'Zydus Cadila', 'Analgesics & Antipyretics', 'Zerodol-SP Tablet', 'Aceclofenac + Paracetamol + Serratiopeptidase', '30049069', '10x10 Tablets', 'ZD2604W', '+16 months', 128.00, 94.00, 12, 470, 5, 35],
            [$seller3->id, 'Zydus Cadila', 'Cardiac Care', 'Atorva 20 Tablet', 'Atorvastatin 20mg', '30049099', '10x15 Tablets', 'AT2609Y', '+21 months', 216.00, 159.00, 12, 260, 5, 25],
            [$seller3->id, 'Zydus Cadila', 'Dermatology', 'Dermicool Prickly Heat', 'Menthol + Boric Acid', '30049099', '150g Pack', 'DC2601Z', '+24 months', 135.00, 99.00, 18, 300, 5, 30],
            [$seller3->id, 'Lupin', 'Respiratory', 'Budecort 200 Inhaler', 'Budesonide 200mcg', '30043200', '200 MD Inhaler', 'BC2606V', '+12 months', 415.00, 315.00, 12, 110, 2, 15],
            [$seller3->id, 'Cipla', 'Dermatology', 'Candid-B Cream', 'Beclometasone + Clotrimazole', '30043200', '20g Tube', 'CB2510C', '+38 days', 132.00, 97.50, 12, 65, 5, 20], // Expiring soon
        ];

        $meds = [];
        foreach ($medRows as $i => $row) {
            [$sellerId, $compName, $catName, $name, $comp, $hsn, $pack, $batch, $expiryOffset, $mrp, $ptr, $gst, $stock, $moq, $low] = $row;
            $meds[] = Medicine::create([
                'seller_id' => $sellerId,
                'company_id' => $companies[$compName]->id,
                'category_id' => $categories[$catName]->id,
                'name' => $name,
                'composition' => $comp,
                'sku' => 'SSP-MED-' . str_pad((string) ($i + 1), 4, '0', STR_PAD_LEFT),
                'hsn_code' => $hsn,
                'pack_size' => $pack,
                'batch_number' => $batch,
                'expiry_date' => now()->modify($expiryOffset)->toDateString(),
                'mrp' => $mrp,
                'ptr' => $ptr,
                'gst_rate' => $gst,
                'stock_qty' => $stock,
                'min_order_qty' => $moq,
                'low_stock_threshold' => $low,
                'is_active' => true,
            ]);
        }

        // Helper to seed orders cleanly
        $createSeedOrder = function (
            string $orderNum,
            User $buyer,
            array $medEntries, // [[medicine, qty], ...]
            string $masterStatus,
            array $subStatusMap, // seller_id => status
            string $createdAgo,
            bool $withInvoice = false,
            string $paymentStatus = 'unpaid',
            ?string $deliveryPartner = null,
            ?string $trackingNo = null
        ) use ($admin, $settings) {
            $order = Order::create([
                'order_number' => $orderNum,
                'buyer_id' => $buyer->id,
                'status' => $masterStatus,
                'subtotal' => 0,
                'tax_amount' => 0,
                'grand_total' => 0,
                'shipping_address' => "{$buyer->address}, {$buyer->city}, {$buyer->state} - {$buyer->pincode}",
                'delivery_partner' => $deliveryPartner,
                'delivery_tracking_no' => $trackingNo,
                'dispatched_at' => in_array($masterStatus, ['dispatched', 'delivered']) ? now()->modify($createdAgo)->addDays(1) : null,
                'delivered_at' => $masterStatus === 'delivered' ? now()->modify($createdAgo)->addDays(2) : null,
                'created_at' => now()->modify($createdAgo),
                'updated_at' => now()->modify($createdAgo),
            ]);

            $grouped = collect($medEntries)->groupBy(fn ($entry) => $entry[0]->seller_id);
            $orderSubtotal = 0;
            $orderTax = 0;
            $subIdx = 1;

            foreach ($grouped as $sellerId => $entries) {
                $st = $subStatusMap[$sellerId] ?? 'pending';
                $sub = SubOrder::create([
                    'sub_order_number' => "{$orderNum}-S{$subIdx}",
                    'order_id' => $order->id,
                    'seller_id' => $sellerId,
                    'status' => $st,
                    'subtotal' => 0,
                    'tax_amount' => 0,
                    'total_amount' => 0,
                    'courier_name' => in_array($st, ['dispatched_to_hub', 'received_at_hub']) ? 'SS Express Van' : null,
                    'tracking_number' => in_array($st, ['dispatched_to_hub', 'received_at_hub']) ? 'HUB-' . strtoupper(Str::random(6)) : null,
                    'accepted_at' => $st !== 'pending' ? now()->modify($createdAgo)->addHours(2) : null,
                    'dispatched_at' => in_array($st, ['dispatched_to_hub', 'received_at_hub']) ? now()->modify($createdAgo)->addHours(6) : null,
                    'received_at' => $st === 'received_at_hub' ? now()->modify($createdAgo)->addHours(12) : null,
                    'created_at' => now()->modify($createdAgo),
                    'updated_at' => now()->modify($createdAgo),
                ]);
                $subIdx++;

                $subSub = 0;
                $subTax = 0;
                foreach ($entries as [$med, $qty]) {
                    $taxable = round($med->ptr * $qty, 2);
                    $tax = round($taxable * ($med->gst_rate / 100), 2);
                    $line = round($taxable + $tax, 2);

                    OrderItem::create([
                        'order_id' => $order->id,
                        'sub_order_id' => $sub->id,
                        'medicine_id' => $med->id,
                        'seller_id' => $sellerId,
                        'medicine_name' => $med->name,
                        'company_name' => $med->company->name,
                        'category_name' => $med->category->name,
                        'composition' => $med->composition,
                        'hsn_code' => $med->hsn_code,
                        'pack_size' => $med->pack_size,
                        'batch_number' => $med->batch_number,
                        'expiry_date' => $med->expiry_date,
                        'mrp' => $med->mrp,
                        'unit_price' => $med->ptr,
                        'gst_rate' => $med->gst_rate,
                        'quantity' => $qty,
                        'fulfilled_qty' => $qty,
                        'taxable_amount' => $taxable,
                        'tax_amount' => $tax,
                        'line_total' => $line,
                    ]);
                    $subSub += $taxable;
                    $subTax += $tax;
                }

                $sub->update([
                    'subtotal' => round($subSub, 2),
                    'tax_amount' => round($subTax, 2),
                    'total_amount' => round($subSub + $subTax, 2),
                ]);
                $orderSubtotal += $subSub;
                $orderTax += $subTax;
            }

            $grand = round($orderSubtotal + $orderTax, 2);
            $order->update([
                'subtotal' => round($orderSubtotal, 2),
                'tax_amount' => round($orderTax, 2),
                'grand_total' => $grand,
            ]);

            if ($withInvoice) {
                $sameState = strcasecmp($buyer->state, $settings['billing_entity_state']) === 0;
                $invNum = str_replace('SSP-', 'INV-SSP-', $orderNum);
                $cgstTotal = 0;
                $sgstTotal = 0;
                $igstTotal = 0;

                $invoice = Invoice::create([
                    'invoice_number' => $invNum,
                    'order_id' => $order->id,
                    'buyer_id' => $buyer->id,
                    'generated_by' => $admin->id,
                    'billing_entity_name' => $settings['billing_entity_name'],
                    'billing_entity_gstin' => $settings['billing_entity_gstin'],
                    'billing_entity_dl_no' => $settings['billing_entity_dl_no'],
                    'billing_entity_address' => $settings['billing_entity_address'],
                    'billing_entity_state' => $settings['billing_entity_state'],
                    'billing_entity_phone' => $settings['billing_entity_phone'],
                    'billing_entity_email' => $settings['billing_entity_email'],
                    'buyer_business_name' => $buyer->business_name,
                    'buyer_gstin' => $buyer->gstin,
                    'buyer_dl_no' => $buyer->drug_license_no,
                    'buyer_address' => $order->shipping_address,
                    'buyer_state' => $buyer->state,
                    'subtotal' => round($orderSubtotal, 2),
                    'tax_amount' => round($orderTax, 2),
                    'grand_total' => round($grand),
                    'round_off' => round(round($grand) - $grand, 2),
                    'payment_status' => $paymentStatus,
                    'paid_amount' => $paymentStatus === 'paid' ? round($grand) : ($paymentStatus === 'partial' ? 5000 : 0),
                    'payment_mode' => $paymentStatus !== 'unpaid' ? 'NEFT/RTGS' : null,
                    'payment_reference' => $paymentStatus !== 'unpaid' ? 'UTR' . rand(10000000, 99999999) : null,
                    'issued_at' => now()->modify($createdAgo)->addHours(14),
                    'due_date' => now()->modify($createdAgo)->addDays(15)->toDateString(),
                    'paid_at' => $paymentStatus === 'paid' ? now()->modify($createdAgo)->addDays(2) : null,
                    'notes' => 'All goods billed exclusively by SS Pharma. Subject to Lucknow jurisdiction.',
                ]);

                foreach ($order->items as $item) {
                    $gAmt = round($item->taxable_amount * ($item->gst_rate / 100), 2);
                    $cgst = $sameState ? round($gAmt / 2, 2) : 0;
                    $sgst = $sameState ? round($gAmt - $cgst, 2) : 0;
                    $igst = $sameState ? 0 : $gAmt;

                    InvoiceItem::create([
                        'invoice_id' => $invoice->id,
                        'medicine_name' => $item->medicine_name,
                        'company_name' => $item->company_name,
                        'hsn_code' => $item->hsn_code,
                        'pack_size' => $item->pack_size,
                        'batch_number' => $item->batch_number,
                        'expiry_date' => $item->expiry_date,
                        'mrp' => $item->mrp,
                        'unit_price' => $item->unit_price,
                        'quantity' => $item->quantity,
                        'gst_rate' => $item->gst_rate,
                        'taxable_amount' => $item->taxable_amount,
                        'cgst_amount' => $cgst,
                        'sgst_amount' => $sgst,
                        'igst_amount' => $igst,
                        'line_total' => round($item->taxable_amount + $cgst + $sgst + $igst, 2),
                    ]);

                    $cgstTotal += $cgst;
                    $sgstTotal += $sgst;
                    $igstTotal += $igst;
                }

                $invoice->update([
                    'cgst_amount' => round($cgstTotal, 2),
                    'sgst_amount' => round($sgstTotal, 2),
                    'igst_amount' => round($igstTotal, 2),
                ]);

                if ($paymentStatus !== 'unpaid') {
                    Payment::create([
                        'invoice_id' => $invoice->id,
                        'buyer_id' => $buyer->id,
                        'recorded_by' => $admin->id,
                        'amount' => $invoice->paid_amount,
                        'mode' => 'NEFT/RTGS',
                        'reference_no' => $invoice->payment_reference,
                        'status' => 'completed',
                        'notes' => 'B2B bank settlement verified',
                        'paid_at' => now()->modify($createdAgo)->addDays(2),
                    ]);
                }
            }
        };

        // Order 1: Completed multi-vendor order (All 3 distributors!) — Delivered & Paid, SS Pharma Invoice!
        $createSeedOrder(
            'SSP-2026-0001',
            $buyer1,
            [
                [$meds[0], 25], // Apex - Azee 500
                [$meds[3], 30], // Apex - Pantocid 40
                [$meds[8], 20], // Medlife - Moxikind-CV
                [$meds[16], 40], // Global - Omez 20
            ],
            'delivered',
            [
                $seller1->id => 'received_at_hub',
                $seller2->id => 'received_at_hub',
                $seller3->id => 'received_at_hub',
            ],
            '-5 days',
            true,
            'paid',
            'BlueDart Pharma Cold-Chain',
            'BD-SSP-992104'
        );

        // Order 2: Inter-state IGST Order (Jaipur buyer) — Partially paid invoice & Dispatched
        $createSeedOrder(
            'SSP-2026-0002',
            $buyer3,
            [
                [$meds[1], 20], // Apex - Montair LC
                [$meds[9], 35], // Medlife - Health OK
                [$meds[19], 25], // Global - Zerodol-SP
            ],
            'dispatched',
            [
                $seller1->id => 'received_at_hub',
                $seller2->id => 'received_at_hub',
                $seller3->id => 'received_at_hub',
            ],
            '-3 days',
            true,
            'partial',
            'Delhivery B2B Surface',
            'DLV-SSP-773120'
        );

        // Order 3: Collected at Hub — Ready for Admin to click "Generate SS Pharma Bill"!
        $createSeedOrder(
            'SSP-2026-0003',
            $buyer2,
            [
                [$meds[4], 15], // Apex - Rosuvas 10
                [$meds[12], 30], // Medlife - Pan-D
                [$meds[20], 20], // Global - Atorva 20
            ],
            'collected',
            [
                $seller1->id => 'received_at_hub',
                $seller2->id => 'received_at_hub',
                $seller3->id => 'received_at_hub',
            ],
            '-1 day',
            false
        );

        // Order 4: Active Multi-Vendor Routed Order — Sub-orders in varied fulfillment states!
        $createSeedOrder(
            'SSP-2026-0004',
            $buyer1,
            [
                [$meds[6], 20], // Apex - Digene
                [$meds[10], 50], // Medlife - Dolo 650
                [$meds[17], 25], // Global - Nise 100
            ],
            'processing',
            [
                $seller1->id => 'pending',
                $seller2->id => 'accepted',
                $seller3->id => 'dispatched_to_hub',
            ],
            '-4 hours',
            false
        );

        // 6. Seed Omni-Channel Notification Logs
        $sampleLogs = [
            [$buyer1, 'in_app', 'order_placed', 'Order Confirmed: SSP-2026-0004', 'Your unified order SSP-2026-0004 has been placed with SS Pharma.', 'sent'],
            [$buyer1, 'whatsapp', 'order_placed', 'WhatsApp Dispatch Confirmation', 'SS Pharma: Order SSP-2026-0004 confirmed! Track live in your Buyer Portal.', 'queued'],
            [$seller1, 'sms', 'sub_order_routed', 'New Sub-Order SSP-2026-0004-S1', 'Apex Medico: New routed sub-order SSP-2026-0004-S1 awaiting acceptance.', 'queued'],
            [$seller2, 'email', 'sub_order_routed', 'Sub-Order Assigned: SSP-2026-0004-S2', 'Medlife Wholesale Hub: Please prepare dispatch to SS Pharma Central Hub.', 'queued'],
            [$seller3, 'in_app', 'low_stock_alert', 'Low Stock Alert: Clop-G Cream', 'Remaining stock for Clop-G Cream is 12 units (threshold: 20).', 'sent'],
            [$buyer1, 'email', 'invoice_generated', 'SS Pharma GST Bill Ready: INV-SSP-2026-0001', 'Consolidated GST invoice issued exclusively by SS Pharma is ready.', 'sent'],
            [$admin, 'in_app', 'new_registration', 'Pending Distributor Approval', 'Shree Balaji Pharma Agencies submitted registration documents for review.', 'sent'],
            [$buyer3, 'whatsapp', 'payment_recorded', 'Partial Payment Received', 'SS Pharma recorded Rs. 5,000.00 against invoice INV-SSP-2026-0002.', 'queued'],
        ];

        foreach ($sampleLogs as [$user, $channel, $event, $title, $msg, $status]) {
            AppNotification::create([
                'user_id' => $user->id,
                'channel' => $channel,
                'recipient' => $channel === 'email' ? $user->email : ($channel === 'in_app' ? $user->name : $user->phone),
                'event_type' => $event,
                'title' => $title,
                'message' => $msg,
                'status' => $status,
            ]);
        }
    }
}
