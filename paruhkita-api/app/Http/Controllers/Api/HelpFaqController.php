<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\HelpFaq;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class HelpFaqController extends Controller
{
    public function index(Request $request)
    {
        $role = $request->user()->role;

        $query = HelpFaq::where('is_active', true);

        if (in_array($role, ['mahasiswa', 'merchant'], true)) {
            $query->whereIn('target_role', ['all', $role]);
        }

        if ($request->filled('category') && $request->category !== 'all') {
            $query->where('category', $request->category);
        }

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where(function ($q) use ($search) {
                $q->where('question', 'like', "%{$search}%")
                  ->orWhere('answer', 'like', "%{$search}%");
            });
        }

        $faqs = $query->orderBy('sort_order')->orderBy('id')->get();

        return response()->json([
            'status' => true,
            'data' => $faqs,
        ]);
    }

    public function adminIndex(Request $request)
    {
        abort_unless($request->user()->role === 'admin', 403, 'Akses hanya untuk admin.');

        $faqs = HelpFaq::with('creator:id,name')
            ->orderBy('sort_order')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'status' => true,
            'data' => $faqs,
        ]);
    }

    public function store(Request $request)
    {
        abort_unless($request->user()->role === 'admin', 403, 'Akses hanya untuk admin.');

        $validated = $request->validate([
            'category' => 'required|string|max:100',
            'target_role' => ['required', Rule::in(['all', 'mahasiswa', 'merchant'])],
            'question' => 'required|string|min:5|max:255',
            'answer' => 'required|string|min:10|max:5000',
            'sort_order' => 'nullable|integer|min:0|max:9999',
            'is_active' => 'nullable|boolean',
        ]);

        $faq = HelpFaq::create([
            'category' => trim($validated['category']),
            'target_role' => $validated['target_role'],
            'question' => trim($validated['question']),
            'answer' => trim($validated['answer']),
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $validated['is_active'] ?? true,
            'created_by' => $request->user()->id,
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Pertanyaan dan jawaban FAQ berhasil ditambahkan.',
            'data' => $faq,
        ], 201);
    }

    public function update(Request $request, HelpFaq $helpFaq)
    {
        abort_unless($request->user()->role === 'admin', 403, 'Akses hanya untuk admin.');

        $validated = $request->validate([
            'category' => 'required|string|max:100',
            'target_role' => ['required', Rule::in(['all', 'mahasiswa', 'merchant'])],
            'question' => 'required|string|min:5|max:255',
            'answer' => 'required|string|min:10|max:5000',
            'sort_order' => 'nullable|integer|min:0|max:9999',
            'is_active' => 'nullable|boolean',
        ]);

        $helpFaq->update([
            'category' => trim($validated['category']),
            'target_role' => $validated['target_role'],
            'question' => trim($validated['question']),
            'answer' => trim($validated['answer']),
            'sort_order' => $validated['sort_order'] ?? $helpFaq->sort_order,
            'is_active' => $validated['is_active'] ?? $helpFaq->is_active,
        ]);

        return response()->json([
            'status' => true,
            'message' => 'FAQ berhasil diperbarui.',
            'data' => $helpFaq->fresh(),
        ]);
    }

    public function destroy(Request $request, HelpFaq $helpFaq)
    {
        abort_unless($request->user()->role === 'admin', 403, 'Akses hanya untuk admin.');

        $helpFaq->delete();

        return response()->json([
            'status' => true,
            'message' => 'FAQ berhasil dihapus.',
        ]);
    }
}
