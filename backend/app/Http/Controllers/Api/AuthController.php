<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class AuthController extends Controller
{
    public function __construct(protected NotificationService $notifications)
    {
    }

    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:120',
            'email' => 'required|email|unique:users,email',
            'phone' => 'required|string|max:20|unique:users,phone',
            'password' => 'required|string|min:6|confirmed',
            'role' => ['required', Rule::in(['buyer', 'seller'])],
            'business_name' => 'required|string|max:160',
            'business_type' => 'nullable|string|max:50',
            'drug_license_no' => 'required|string|max:100',
            'gstin' => 'nullable|string|max:30',
            'address' => 'required|string|max:500',
            'city' => 'required|string|max:100',
            'state' => 'required|string|max:100',
            'pincode' => 'required|string|max:15',
        ]);

        // Distributors (sellers) require admin verification before listing/fulfilling
        $status = $data['role'] === 'seller' ? 'pending' : 'active';

        $user = User::create([
            'name' => $data['name'],
            'email' => strtolower($data['email']),
            'phone' => $data['phone'],
            'password' => Hash::make($data['password']),
            'role' => $data['role'],
            'status' => $status,
            'business_name' => $data['business_name'],
            'business_type' => $data['business_type'] ?? ($data['role'] === 'seller' ? 'distributor' : 'retailer'),
            'drug_license_no' => strtoupper($data['drug_license_no']),
            'gstin' => isset($data['gstin']) ? strtoupper($data['gstin']) : null,
            'address' => $data['address'],
            'city' => $data['city'],
            'state' => $data['state'],
            'pincode' => $data['pincode'],
        ]);

        $this->notifications->notifyAdmins(
            'new_registration',
            "New {$user->role} registration: {$user->business_name}",
            "{$user->name} ({$user->business_name}) registered as a {$user->role}. Status: {$status}.",
            ['in_app', 'email'],
            ['user_id' => $user->id]
        );

        if ($status === 'pending') {
            return response()->json([
                'message' => 'Registration submitted! Your distributor account is pending verification by SS Pharma Admin.',
                'user' => $user,
                'pending_approval' => true,
            ], 201);
        }

        $token = $user->createToken('ss-pharma-token')->plainTextToken;

        $this->notifications->notify(
            $user,
            'welcome',
            'Welcome to SS Pharma B2B Platform',
            "Your buyer account for {$user->business_name} is active. Start browsing the unified medicine catalog!",
            ['in_app', 'email', 'whatsapp']
        );

        return response()->json([
            'message' => 'Registration successful.',
            'token' => $token,
            'user' => $user,
        ], 201);
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', strtolower($credentials['email']))->first();

        if (!$user || !Hash::check($credentials['password'], $user->password)) {
            return response()->json([
                'message' => 'Invalid email or password.',
            ], 401);
        }

        if ($user->status === 'suspended') {
            return response()->json([
                'message' => 'Your account has been suspended. Please contact SS Pharma Admin.',
            ], 403);
        }

        if ($user->status === 'pending') {
            return response()->json([
                'message' => 'Your distributor account is awaiting approval from SS Pharma Admin.',
            ], 403);
        }

        $token = $user->createToken('ss-pharma-token')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => $user,
        ]);
    }

    public function me(Request $request)
    {
        $user = $request->user();
        $unreadNotifications = $user->appNotifications()
            ->where('channel', 'in_app')
            ->whereNull('read_at')
            ->count();

        $cartCount = 0;
        if ($user->isBuyer()) {
            $cartCount = $user->cart?->items()->sum('quantity') ?? 0;
        }

        return response()->json([
            'user' => $user,
            'unread_notifications' => $unreadNotifications,
            'cart_count' => (int) $cartCount,
        ]);
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => 'sometimes|string|max:120',
            'phone' => ['sometimes', 'string', 'max:20', Rule::unique('users', 'phone')->ignore($user->id)],
            'business_name' => 'sometimes|string|max:160',
            'address' => 'sometimes|string|max:500',
            'city' => 'sometimes|string|max:100',
            'state' => 'sometimes|string|max:100',
            'pincode' => 'sometimes|string|max:15',
            'gstin' => 'nullable|string|max:30',
        ]);

        $user->update($data);

        return response()->json([
            'message' => 'Profile updated successfully.',
            'user' => $user->fresh(),
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['message' => 'Logged out successfully.']);
    }
}
