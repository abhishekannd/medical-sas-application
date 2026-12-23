<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class RoleMiddleware
{
    public function handle(Request $request, Closure $next, ...$roles)
    {
        $user = $request->user();

        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        if ($user->status === 'suspended') {
            return response()->json([
                'message' => 'Your account has been suspended. Please contact SS Pharma Admin.'
            ], 403);
        }

        if ($user->status === 'pending' && $user->role !== 'admin') {
            return response()->json([
                'message' => 'Your account is pending approval by SS Pharma Admin.'
            ], 403);
        }

        if (!empty($roles) && !in_array($user->role, $roles, true)) {
            return response()->json([
                'message' => 'Forbidden: You do not have permission to perform this action.'
            ], 403);
        }

        return $next($request);
    }
}
