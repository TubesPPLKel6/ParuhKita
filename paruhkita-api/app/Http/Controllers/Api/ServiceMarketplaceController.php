<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use App\Models\ServiceOffer;
use App\Models\ServiceOrder;
use App\Models\ServiceBankAccount;
use App\Models\ServiceDelivery;
use App\Models\ServiceRevisionRequest;
use App\Models\ServiceThread;
use App\Models\ServiceWallet;
use App\Models\ServiceWalletTransaction;
use App\Models\ServiceWalletTopUp;
use App\Models\StudentPortfolio;
use App\Models\User;
use App\Models\UserBlock;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ServiceMarketplaceController extends Controller
{
    public function merchantOffers(Request $request)
    {
        $this->requireRole($request, 'merchant');

        $filters = $request->validate([
            'q' => 'nullable|string|max:150',
            'category' => 'nullable|string|max:100',
            'min_price' => 'nullable|numeric|min:0',
            'max_price' => 'nullable|numeric|min:0',
            'min_duration' => 'nullable|integer|min:1|max:365',
            'max_duration' => 'nullable|integer|min:1|max:365',
            'per_page' => 'nullable|integer|min:1|max:50',
        ]);

        $query = ServiceOffer::query()
            ->where('is_available', true)
            ->whereNotIn('student_id', UserBlock::blockedUserIdsQuery($request->user()->id))
            ->whereHas('student', fn ($student) => $student->where('account_status', 'active'))
            ->with(['student:id,name', 'student.studentProfile:user_id,university,major']);

        if (! empty($filters['q'])) {
            $term = $filters['q'];
            $query->where(function ($offers) use ($term) {
                $offers->where('title', 'like', "%{$term}%")
                    ->orWhere('category', 'like', "%{$term}%")
                    ->orWhere('description', 'like', "%{$term}%")
                    ->orWhereHas('student', fn ($student) => $student->where('name', 'like', "%{$term}%"));
            });
        }

        if (! empty($filters['category'])) {
            $query->where('category', $filters['category']);
        }
        if (isset($filters['min_price'])) {
            $query->where('price', '>=', $filters['min_price']);
        }
        if (isset($filters['max_price'])) {
            $query->where('price', '<=', $filters['max_price']);
        }
        if (isset($filters['min_duration'])) {
            $query->where('duration_days', '>=', $filters['min_duration']);
        }
        if (isset($filters['max_duration'])) {
            $query->where('duration_days', '<=', $filters['max_duration']);
        }

        $offers = $query->orderByDesc('updated_at')->paginate((int) ($filters['per_page'] ?? 12));

        return response()->json([
            'status' => true,
            'data' => collect($offers->items())->map(fn (ServiceOffer $offer) => $this->offerPayload($offer))->values(),
            'meta' => [
                'current_page' => $offers->currentPage(),
                'last_page' => $offers->lastPage(),
                'per_page' => $offers->perPage(),
                'total' => $offers->total(),
                'categories' => ServiceOffer::query()
                    ->where('is_available', true)
                    ->whereNotIn('student_id', UserBlock::blockedUserIdsQuery($request->user()->id))
                    ->whereHas('student', fn ($student) => $student->where('account_status', 'active'))
                    ->distinct()
                    ->orderBy('category')
                    ->pluck('category'),
            ],
        ]);
    }

    public function merchantOfferDetail(Request $request, int $serviceOffer)
    {
        $this->requireRole($request, 'merchant');

        $offer = ServiceOffer::query()
            ->where('is_available', true)
            ->whereNotIn('student_id', UserBlock::blockedUserIdsQuery($request->user()->id))
            ->whereHas('student', fn ($student) => $student->where('account_status', 'active'))
            ->with([
                'student:id,name',
                'student.studentProfile:user_id,university,major,bio',
                'student.studentSkills:id,user_id,skill_name',
                'student.studentPortfolios:id,user_id,title,description,file_url,file_type,thumbnail_url',
            ])
            ->findOrFail($serviceOffer);

        return response()->json(['status' => true, 'data' => $this->offerPayload($offer, true)]);
    }

    public function studentOffers(Request $request)
    {
        $student = $this->requireRole($request, 'mahasiswa');
        $offers = ServiceOffer::query()
            ->where('student_id', $student->id)
            ->withCount('orders')
            ->with('student:id,name')
            ->orderByDesc('updated_at')
            ->get();

        return response()->json([
            'status' => true,
            'data' => $offers->map(fn (ServiceOffer $offer) => $this->offerPayload($offer) + [
                'orders_count' => $offer->orders_count,
            ])->values(),
        ]);
    }

    public function studentOfferDetail(Request $request, int $serviceOffer)
    {
        $student = $this->requireRole($request, 'mahasiswa');
        $offer = ServiceOffer::query()
            ->withCount('orders')
            ->with('student:id,name')
            ->where('student_id', $student->id)
            ->findOrFail($serviceOffer);

        return response()->json([
            'status' => true,
            'data' => $this->offerPayload($offer, true) + [
                'orders_count' => $offer->orders_count,
            ],
        ]);
    }

    public function storeOffer(Request $request)
    {
        $student = $this->requireRole($request, 'mahasiswa');
        $validated = $this->validateOffer($request);
        $offer = ServiceOffer::create($validated + [
            'student_id' => $student->id,
            'is_available' => true,
        ]);
        $offer->load('student:id,name');
        $this->notify(
            $student->id,
            'Penawaran jasa berhasil ditambahkan',
            "Penawaran {$offer->title} telah diterbitkan dan dapat dilihat merchant.",
            'service_offer',
        );

        return response()->json([
            'status' => true,
            'message' => 'Penawaran jasa berhasil dibuat.',
            'data' => $this->offerPayload($offer),
        ], 201);
    }

    public function updateOffer(Request $request, int $serviceOffer)
    {
        $student = $this->requireRole($request, 'mahasiswa');
        $offer = ServiceOffer::query()
            ->where('student_id', $student->id)
            ->findOrFail($serviceOffer);
        $offer->update($this->validateOffer($request));
        $offer->load('student:id,name');
        $this->notify(
            $student->id,
            'Penawaran jasa berhasil diperbarui',
            "Informasi penawaran {$offer->title} telah diperbarui.",
            'service_offer',
        );

        return response()->json([
            'status' => true,
            'message' => 'Penawaran jasa berhasil diperbarui.',
            'data' => $this->offerPayload($offer),
        ]);
    }

    public function disableOffer(Request $request, int $serviceOffer)
    {
        $student = $this->requireRole($request, 'mahasiswa');
        $offer = ServiceOffer::query()
            ->where('student_id', $student->id)
            ->findOrFail($serviceOffer);
        $offer->update(['is_available' => false]);
        $this->notify(
            $student->id,
            'Penawaran jasa ditarik',
            "Penawaran {$offer->title} telah ditarik dan tidak lagi tersedia di katalog.",
            'service_offer',
        );

        return response()->json([
            'status' => true,
            'message' => 'Penawaran jasa dinonaktifkan dan tidak dapat dipesan lagi.',
        ]);
    }

    public function activateOffer(Request $request, int $serviceOffer)
    {
        $student = $this->requireRole($request, 'mahasiswa');
        $offer = ServiceOffer::query()
            ->where('student_id', $student->id)
            ->findOrFail($serviceOffer);
        $offer->update(['is_available' => true]);
        $this->notify(
            $student->id,
            'Penawaran jasa diaktifkan',
            "Penawaran {$offer->title} kembali tersedia di katalog.",
            'service_offer',
        );

        return response()->json([
            'status' => true,
            'message' => 'Penawaran kembali tersedia.',
            'data' => $this->offerPayload($offer),
        ]);
    }

    public function deleteOffer(Request $request, int $serviceOffer)
    {
        $student = $this->requireRole($request, 'mahasiswa');
        $offer = ServiceOffer::query()
            ->where('student_id', $student->id)
            ->findOrFail($serviceOffer);

        if ($offer->orders()->whereIn('status', ['pending', 'accepted', 'in_progress'])->exists()) {
            throw ValidationException::withMessages([
                'offer' => 'Penawaran tidak dapat dihapus permanen karena masih memiliki pesanan aktif. Tarik penawaran sebagai gantinya.',
            ]);
        }

        $title = $offer->title;
        $offer->delete();
        $this->notify(
            $student->id,
            'Penawaran jasa berhasil dihapus',
            "Penawaran {$title} telah dihapus permanen dari akunmu.",
            'service_offer',
        );

        return response()->json([
            'status' => true,
            'message' => 'Penawaran jasa berhasil dihapus permanen.',
        ]);
    }

    public function merchantOrders(Request $request)
    {
        $merchant = $this->requireRole($request, 'merchant');
        $validated = $request->validate([
            'status' => ['nullable', 'string', Rule::in(['all', ...array_keys(ServiceOrder::STATUSES)])],
        ]);

        $orders = ServiceOrder::query()
            ->where('merchant_id', $merchant->id)
            ->with(['merchant:id,name', 'merchant.merchantProfile:user_id,merchant_name', 'student:id,name'])
            ->when(
                ! empty($validated['status']) && $validated['status'] !== 'all',
                fn ($query) => $query->where('status', $validated['status'])
            )
            ->orderByDesc('created_at')
            ->limit(100)
            ->get();

        return response()->json([
            'status' => true,
            'data' => $orders->map(fn (ServiceOrder $order) => $this->orderPayload($order))->values(),
            'meta' => ['total' => $orders->count()],
        ]);
    }

    public function studentOrders(Request $request)
    {
        $student = $this->requireRole($request, 'mahasiswa');
        $validated = $request->validate([
            'status' => ['nullable', 'string', Rule::in(['all', ...array_keys(ServiceOrder::STATUSES)])],
        ]);

        $orders = ServiceOrder::query()
            ->where('student_id', $student->id)
            ->with(['merchant:id,name', 'merchant.merchantProfile:user_id,merchant_name', 'student:id,name'])
            ->when(
                ! empty($validated['status']) && $validated['status'] !== 'all',
                fn ($query) => $query->where('status', $validated['status'])
            )
            ->orderByDesc('created_at')
            ->limit(100)
            ->get();

        return response()->json([
            'status' => true,
            'data' => $orders->map(fn (ServiceOrder $order) => $this->orderPayload($order))->values(),
            'meta' => ['total' => $orders->count()],
        ]);
    }

    public function merchantOrderDetail(Request $request, int $serviceOrder)
    {
        $merchant = $this->requireRole($request, 'merchant');
        $order = ServiceOrder::query()
            ->where('merchant_id', $merchant->id)
            ->with(['merchant:id,name', 'merchant.merchantProfile:user_id,merchant_name', 'student:id,name'])
            ->findOrFail($serviceOrder);

        return response()->json(['status' => true, 'data' => $this->orderPayload($order)]);
    }

    public function studentOrderDetail(Request $request, int $serviceOrder)
    {
        $student = $this->requireRole($request, 'mahasiswa');
        $order = ServiceOrder::query()
            ->where('student_id', $student->id)
            ->with(['merchant:id,name', 'merchant.merchantProfile:user_id,merchant_name', 'student:id,name'])
            ->findOrFail($serviceOrder);

        return response()->json(['status' => true, 'data' => $this->orderPayload($order)]);
    }

    public function storeOrder(Request $request)
    {
        $merchant = $this->requireRole($request, 'merchant');
        $validated = $request->validate([
            'service_offer_id' => 'required|integer|exists:service_offers,id',
            'requirements' => 'required|string|max:3000',
            'quantity' => 'nullable|integer|min:1|max:100',
            'additional_info' => 'nullable|string|max:2000',
        ]);

        $order = DB::transaction(function () use ($validated, $merchant) {
            $offer = ServiceOffer::query()
                ->whereKey($validated['service_offer_id'])
                ->lockForUpdate()
                ->first();

            if (! $offer || ! $offer->is_available || $offer->student_id === $merchant->id) {
                throw ValidationException::withMessages([
                    'service_offer_id' => 'Penawaran jasa sudah tidak tersedia.',
                ]);
            }

            if ($offer->student?->account_status !== 'active') {
                throw ValidationException::withMessages([
                    'service_offer_id' => 'Penawaran jasa tidak dapat dipesan saat ini.',
                ]);
            }

            $quantity = $validated['quantity'] ?? 1;
            $total = (float) $offer->price * $quantity;
            $wallet = ServiceWallet::firstOrCreate(
                ['user_id' => $merchant->id],
                ['balance' => 0, 'held_balance' => 0, 'part_time_balance' => 0],
            );
            $wallet = ServiceWallet::whereKey($wallet->id)->lockForUpdate()->firstOrFail();
            if ((float) $wallet->balance < $total) {
                throw ValidationException::withMessages([
                    'saldo' => 'Saldo ParuhKita tidak mencukupi. Lakukan top up minimal '.number_format($total, 0, ',', '.').' sebelum membuat pesanan.',
                ]);
            }

            $order = ServiceOrder::create([
                'merchant_id' => $merchant->id,
                'student_id' => $offer->student_id,
                'service_offer_id' => $offer->id,
                'service_title' => $offer->title,
                'service_category' => $offer->category,
                'unit_price' => $offer->price,
                'duration_days' => $offer->duration_days,
                'quantity' => $quantity,
                'requirements' => $validated['requirements'],
                'additional_info' => $validated['additional_info'] ?? null,
                'status' => 'pending',
                'response_deadline_at' => now()->addDays(5),
            ]);
            $wallet->decrement('balance', $total);
            $wallet->increment('held_balance', $total);
            ServiceWalletTransaction::create([
                'wallet_id' => $wallet->id,
                'type' => 'hold',
                'source' => 'service',
                'amount' => $total,
                'reference' => 'HOLD-ORDER-' . $order->id,
                'description' => "Saldo ditangguhkan untuk pesanan {$offer->title}",
            ]);

            $this->notify(
                $offer->student_id,
                'Pesanan jasa baru',
                "{$merchant->name} memesan jasa {$offer->title}.",
            );

            return $order;
        });

        $order->load(['merchant:id,name', 'merchant.merchantProfile:user_id,merchant_name', 'student:id,name']);

        return response()->json([
            'status' => true,
            'message' => 'Pesanan jasa berhasil dikirim ke mahasiswa.',
            'data' => $this->orderPayload($order),
        ], 201);
    }

    public function updateOrder(Request $request, int $serviceOrder)
    {
        $merchant = $this->requireRole($request, 'merchant');
        $validated = $request->validate([
            'requirements' => 'sometimes|required|string|max:3000',
            'quantity' => 'sometimes|required|integer|min:1|max:100',
            'additional_info' => 'sometimes|nullable|string|max:2000',
        ]);

        if ($validated === []) {
            throw ValidationException::withMessages([
                'order' => 'Isi minimal satu detail pesanan yang ingin diubah.',
            ]);
        }

        $order = DB::transaction(function () use ($merchant, $serviceOrder, $validated) {
            $order = ServiceOrder::query()
                ->where('merchant_id', $merchant->id)
                ->lockForUpdate()
                ->findOrFail($serviceOrder);

            if ($order->status !== 'pending') {
                throw ValidationException::withMessages([
                    'status' => 'Pesanan hanya dapat diubah sebelum diterima mahasiswa.',
                ]);
            }

            if (array_key_exists('quantity', $validated)) {
                $wallet = ServiceWallet::where('user_id', $merchant->id)->lockForUpdate()->firstOrFail();
                $previousTotal = (float) $order->unit_price * (int) $order->quantity;
                $updatedTotal = (float) $order->unit_price * (int) $validated['quantity'];
                $difference = $updatedTotal - $previousTotal;
                if ($difference > 0) {
                    if ((float) $wallet->balance < $difference) {
                        throw ValidationException::withMessages([
                            'quantity' => 'Saldo ParuhKita tidak mencukupi untuk menambah jumlah pesanan.',
                        ]);
                    }
                    $wallet->decrement('balance', $difference);
                    $wallet->increment('held_balance', $difference);
                } elseif ($difference < 0) {
                    $wallet->decrement('held_balance', abs($difference));
                    $wallet->increment('balance', abs($difference));
                }
                if ($difference !== 0.0) {
                    ServiceWalletTransaction::create([
                        'wallet_id' => $wallet->id,
                        'type' => $difference > 0 ? 'hold' : 'release',
                        'source' => 'service',
                        'amount' => abs($difference),
                        'reference' => 'ADJUST-ORDER-' . $order->id . '-' . now()->timestamp,
                        'description' => "Penyesuaian saldo untuk pesanan {$order->service_title}",
                    ]);
                }
            }

            $order->update($validated);
            $this->notify(
                $order->student_id,
                'Detail pesanan diperbarui',
                "Merchant memperbarui detail pesanan {$order->service_title}.",
            );

            return $order;
        });
        $order->load(['merchant:id,name', 'merchant.merchantProfile:user_id,merchant_name', 'student:id,name']);

        return response()->json([
            'status' => true,
            'message' => 'Detail pesanan berhasil diperbarui.',
            'data' => $this->orderPayload($order),
        ]);
    }

    public function cancelOrder(Request $request, int $serviceOrder)
    {
        $merchant = $this->requireRole($request, 'merchant');
        DB::transaction(function () use ($merchant, $serviceOrder) {
            $order = ServiceOrder::query()
                ->where('merchant_id', $merchant->id)
                ->lockForUpdate()
                ->findOrFail($serviceOrder);

            if ($order->status !== 'pending') {
                throw ValidationException::withMessages([
                    'status' => 'Pesanan hanya dapat dibatalkan sebelum diterima mahasiswa.',
                ]);
            }

            $order->update(['status' => 'cancelled']);
            $this->refundHeldOrder($order);
            $this->notify(
                $order->student_id,
                'Pesanan jasa dibatalkan',
                "Merchant membatalkan pesanan {$order->service_title}.",
            );
        });

        return response()->json(['status' => true, 'message' => 'Pesanan jasa berhasil dibatalkan.']);
    }

    public function updateOrderStatus(Request $request, int $serviceOrder)
    {
        $student = $this->requireRole($request, 'mahasiswa');
        if ($request->input('status') === 'rejected' && is_string($request->input('student_note'))) {
            $request->merge(['student_note' => trim($request->input('student_note'))]);
        }
        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(['accepted', 'rejected', 'in_progress'])],
            'student_note' => ['required_if:status,rejected', 'nullable', 'string', 'max:1000'],
        ], [
            'student_note.required_if' => 'Alasan penolakan wajib diisi.',
        ]);

        $order = DB::transaction(function () use ($student, $serviceOrder, $validated) {
            $order = ServiceOrder::query()
                ->where('student_id', $student->id)
                ->lockForUpdate()
                ->findOrFail($serviceOrder);

            $allowedTransitions = [
                'pending' => ['accepted', 'rejected'],
                'accepted' => ['in_progress'],
            ];
            $nextStatus = $validated['status'];

            if (! in_array($nextStatus, $allowedTransitions[$order->status] ?? [], true)) {
                throw ValidationException::withMessages([
                    'status' => 'Perubahan status pesanan tidak valid.',
                ]);
            }

            $data = ['status' => $nextStatus];
            if ($nextStatus === 'accepted') {
                $data['accepted_at'] = now();
                $data['response_deadline_at'] = null;
            }
            if ($nextStatus === 'in_progress') {
                $data['delivery_deadline_at'] = now()->addDays(10);
            }
            if ($nextStatus === 'rejected') {
                $data['student_note'] = $validated['student_note'] ?? null;
            }

            $order->update($data);
            if ($nextStatus === 'rejected') {
                $this->refundHeldOrder($order);
            }
            $notificationMessage = "{$student->name} memperbarui status {$order->service_title} menjadi ".ServiceOrder::STATUSES[$nextStatus].'.';
            if ($nextStatus === 'rejected') {
                $notificationMessage .= " Alasan: {$validated['student_note']}";
            }
            $this->notify(
                $order->merchant_id,
                'Status pesanan jasa diperbarui',
                $notificationMessage,
            );

            return $order;
        });
        $order->load(['merchant:id,name', 'merchant.merchantProfile:user_id,merchant_name', 'student:id,name']);

        return response()->json([
            'status' => true,
            'message' => 'Status pesanan jasa berhasil diperbarui.',
            'data' => $this->orderPayload($order),
        ]);
    }

    public function workspace(Request $request, int $serviceOrder)
    {
        $user = $request->user();
        $order = $this->ownedServiceOrder($user, $serviceOrder);
        $thread = ServiceThread::firstOrCreate(['service_order_id' => $order->id]);

        $messages = $thread->messages()
            ->with('sender:id,name')
            ->oldest()
            ->get()
            ->map(fn ($message) => [
                'id' => $message->id,
                'body' => $message->body,
                'sender_id' => $message->sender_id,
                'sender_name' => $message->sender?->name,
                'attachment_name' => $message->attachment_name,
                'attachment_mime' => $message->attachment_mime,
                'attachment_url' => $message->attachment_path ? Storage::disk('public')->url($message->attachment_path) : null,
                'created_at' => $message->created_at?->toISOString(),
                'read_at' => null,
            ]);

        $deliveries = ServiceDelivery::where('service_order_id', $order->id)
            ->with('revisions')
            ->latest()
            ->get()
            ->map(fn (ServiceDelivery $delivery) => [
                'id' => $delivery->id,
                'description' => $delivery->description,
                'attachment_name' => $delivery->attachment_name,
                'attachment_url' => $delivery->attachment_path ? Storage::disk('public')->url($delivery->attachment_path) : null,
                'status' => $delivery->status,
                'created_at' => $delivery->created_at?->toISOString(),
                'revisions' => $delivery->revisions->map(fn ($revision) => [
                    'id' => $revision->id,
                    'note' => $revision->note,
                    'status' => $revision->status,
                    'created_at' => $revision->created_at?->toISOString(),
                ]),
            ]);

        return response()->json([
            'status' => true,
            'data' => [
                'order_id' => $order->id,
                'order_status' => $order->status,
                'is_blocked' => $this->isBlockedBetween(
                    $user,
                    $user->id === $order->student_id ? $order->merchant_id : $order->student_id,
                ),
                'messages' => $messages,
                'deliveries' => $deliveries,
                'escrow_status' => in_array($order->status, ['cancelled', 'rejected'], true)
                    ? 'refunded'
                    : ($order->status === 'completed' ? 'settled' : 'held'),
                'escrow_amount' => (float) $order->unit_price * (int) $order->quantity,
            ],
        ]);
    }

    public function sendWorkspaceMessage(Request $request, int $serviceOrder)
    {
        $user = $request->user();
        $order = $this->ownedServiceOrder($user, $serviceOrder);
        $otherUserId = $user->id === $order->student_id ? $order->merchant_id : $order->student_id;
        abort_if(
            $this->isBlockedBetween($user, $otherUserId),
            403,
            'Pesan tidak dapat dikirim karena komunikasi dengan akun ini dibatasi oleh pemblokiran.',
        );
        $validated = $request->validate([
            'body' => 'nullable|string|max:5000',
            'attachment' => 'nullable|file|mimes:pdf,doc,docx,jpg,jpeg,png,zip|max:10240',
        ]);
        if (trim($validated['body'] ?? '') === '' && !$request->hasFile('attachment')) {
            throw ValidationException::withMessages(['body' => 'Pesan atau lampiran wajib diisi.']);
        }

        $thread = ServiceThread::firstOrCreate(['service_order_id' => $order->id]);
        $attachment = $request->file('attachment');
        $path = $attachment?->store('service-workspace', 'public');
        $message = $thread->messages()->create([
            'sender_id' => $user->id,
            'body' => trim($validated['body'] ?? '') ?: null,
            'attachment_path' => $path,
            'attachment_name' => $attachment?->getClientOriginalName(),
            'attachment_mime' => $attachment?->getMimeType(),
        ]);

        $this->notify(
            $user->id === $order->student_id ? $order->merchant_id : $order->student_id,
            'Pesan baru pada pesanan jasa',
            "{$user->name} mengirim pesan pada pesanan {$order->service_title}.",
        );

        $message->load('sender:id,name');
        return response()->json([
            'status' => true,
            'data' => [
                'id' => $message->id,
                'sender_id' => $message->sender_id,
                'sender_name' => $message->sender?->name,
                'body' => $message->body,
                'attachment_name' => $message->attachment_name,
                'attachment_mime' => $message->attachment_mime,
                'attachment_url' => $message->attachment_path ? Storage::disk('public')->url($message->attachment_path) : null,
                'created_at' => $message->created_at?->toISOString(),
                'read_at' => null,
            ],
        ], 201);
    }

    public function submitDelivery(Request $request, int $serviceOrder)
    {
        $student = $this->requireRole($request, 'mahasiswa');
        $order = ServiceOrder::where('student_id', $student->id)->findOrFail($serviceOrder);
        abort_unless(in_array($order->status, ['accepted', 'in_progress'], true), 422, 'Hasil hanya dapat dikirim saat pesanan sedang dikerjakan.');
        $validated = $request->validate([
            'description' => 'nullable|string|max:5000',
            'attachment' => 'nullable|file|mimes:pdf,doc,docx,jpg,jpeg,png,zip|max:20480',
        ]);
        if (trim($validated['description'] ?? '') === '' && !$request->hasFile('attachment')) {
            throw ValidationException::withMessages(['description' => 'Isi teks hasil atau lampirkan dokumen.']);
        }
        $attachment = $request->file('attachment');
        $delivery = ServiceDelivery::create([
            'service_order_id' => $order->id,
            'student_id' => $student->id,
            'description' => trim($validated['description'] ?? '') ?: null,
            'attachment_path' => $attachment?->store('service-deliveries', 'public'),
            'attachment_name' => $attachment?->getClientOriginalName(),
            'status' => 'submitted',
        ]);
        $order->update(['delivery_deadline_at' => now()->addDays(10)]);
        $this->notify($order->merchant_id, 'Hasil pekerjaan jasa dikirim', "{$student->name} mengirim hasil untuk {$order->service_title}.", 'service_order');

        return response()->json(['status' => true, 'message' => 'Hasil pekerjaan berhasil dikirim.', 'data' => $delivery], 201);
    }

    public function requestRevision(Request $request, int $serviceOrder, int $delivery)
    {
        $merchant = $this->requireRole($request, 'merchant');
        $order = ServiceOrder::where('merchant_id', $merchant->id)->findOrFail($serviceOrder);
        $item = ServiceDelivery::where('service_order_id', $order->id)->findOrFail($delivery);
        abort_unless(
            in_array($order->status, ['accepted', 'in_progress'], true) && in_array($item->status, ['submitted', 'revision_requested'], true),
            422,
            'Revisi hanya dapat diminta untuk hasil yang menunggu tinjauan.',
        );
        $validated = $request->validate(['note' => 'required|string|max:3000']);
        ServiceRevisionRequest::create([
            'service_delivery_id' => $item->id,
            'merchant_id' => $merchant->id,
            'note' => $validated['note'],
            'status' => 'open',
        ]);
        $item->update(['status' => 'revision_requested']);
        $order->update(['status' => 'in_progress']);
        $order->update(['delivery_deadline_at' => now()->addDays(10)]);
        $this->notify($order->student_id, 'Permintaan revisi diterima', "Merchant meminta revisi untuk {$order->service_title}.", 'service_order');

        return response()->json(['status' => true, 'message' => 'Permintaan revisi berhasil dikirim.']);
    }

    public function approveDelivery(Request $request, int $serviceOrder, int $delivery)
    {
        $merchant = $this->requireRole($request, 'merchant');
        $order = DB::transaction(function () use ($merchant, $serviceOrder, $delivery) {
            $order = ServiceOrder::query()
                ->where('merchant_id', $merchant->id)
                ->lockForUpdate()
                ->findOrFail($serviceOrder);
            $item = ServiceDelivery::query()
                ->where('service_order_id', $order->id)
                ->lockForUpdate()
                ->findOrFail($delivery);
            abort_unless(
                in_array($order->status, ['accepted', 'in_progress'], true) && in_array($item->status, ['submitted', 'revision_requested'], true),
                422,
                'Hasil ini tidak dapat disetujui lagi.',
            );
            $item->update(['status' => 'approved']);
            $order->update(['status' => 'completed', 'completed_at' => now()]);
            $this->settleHeldOrder($order);

            return $order;
        });
        $this->notify($order->student_id, 'Hasil pekerjaan disetujui', "Merchant menyetujui hasil {$order->service_title}.", 'service_order');

        return response()->json(['status' => true, 'message' => 'Hasil pekerjaan disetujui.', 'data' => $this->orderPayload($order)]);
    }

    public function wallet(Request $request)
    {
        $user = $request->user();
        $wallet = ServiceWallet::firstOrCreate(['user_id' => $user->id], ['balance' => 0]);
        $transactions = ServiceWalletTransaction::where('wallet_id', $wallet->id)->latest()->limit(50)->get()
            ->map(fn (ServiceWalletTransaction $transaction) => [
                'id' => $transaction->id,
                'type' => $transaction->type,
                'source' => $transaction->source,
                'amount' => (float) $transaction->amount,
                'reference' => $transaction->reference,
                'description' => $transaction->description,
                'created_at' => $transaction->created_at?->toISOString(),
            ]);
        return response()->json([
            'status' => true,
            'data' => [
                'balance' => (float) $wallet->balance,
                'held_balance' => (float) $wallet->held_balance,
                'service_balance' => (float) $wallet->balance,
                'part_time_balance' => (float) $wallet->part_time_balance,
                'transactions' => $transactions,
                'pending_topups' => ServiceWalletTopUp::query()
                    ->where('user_id', $user->id)
                    ->where('status', 'pending')
                    ->latest()
                    ->get(['id', 'amount', 'reference', 'virtual_account', 'bank_name', 'status', 'created_at']),
            ],
        ]);
    }

    public function topUpWallet(Request $request)
    {
        $merchant = $this->requireRole($request, 'merchant');
        $validated = $request->validate([
            'amount' => 'required|numeric|min:10000',
        ]);
        $account = ServiceBankAccount::where('user_id', $merchant->id)->first();
        if (! $account || ! $account->account_type) {
            throw ValidationException::withMessages([
                'account' => 'Lengkapi dan simpan rekening merchant sebelum membuat top up.',
            ]);
        }
        $reference = 'TOP-' . strtoupper(bin2hex(random_bytes(5)));
        $topUp = ServiceWalletTopUp::create([
            'user_id' => $merchant->id,
            'amount' => $validated['amount'],
            'reference' => $reference,
            'virtual_account' => '88000' . str_pad((string) $merchant->id, 8, '0', STR_PAD_LEFT) . random_int(100000, 999999),
            'bank_name' => $account->bank_name,
            'status' => 'pending',
        ]);
        return response()->json([
            'status' => true,
            'message' => 'Instruksi Virtual Account berhasil dibuat. Saldo bertambah setelah pembayaran dikonfirmasi.',
            'data' => [
                'id' => $topUp->id,
                'amount' => (float) $topUp->amount,
                'reference' => $topUp->reference,
                'virtual_account' => $topUp->virtual_account,
                'bank_name' => $topUp->bank_name,
                'status' => $topUp->status,
            ],
        ], 201);
    }

    public function confirmWalletTopUp(Request $request, int $topUp)
    {
        $user = $request->user();
        $wallet = DB::transaction(function () use ($user, $topUp) {
            $intent = ServiceWalletTopUp::query()
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->findOrFail($topUp);
            if ($intent->status !== 'pending') {
                throw ValidationException::withMessages([
                    'topup' => 'Top up ini sudah pernah dikonfirmasi.',
                ]);
            }

            $intent->update(['status' => 'paid', 'paid_at' => now()]);
            $wallet = ServiceWallet::firstOrCreate(
                ['user_id' => $user->id],
                ['balance' => 0, 'held_balance' => 0, 'part_time_balance' => 0],
            );
            $wallet->increment('balance', $intent->amount);
            ServiceWalletTransaction::create([
                'wallet_id' => $wallet->id,
                'type' => 'topup',
                'source' => 'service',
                'amount' => $intent->amount,
                'reference' => $intent->reference,
                'description' => "Top up Virtual Account {$intent->virtual_account}",
            ]);

            return $wallet;
        });

        return response()->json([
            'status' => true,
            'message' => 'Pembayaran Virtual Account dikonfirmasi. Saldo berhasil ditambahkan.',
            'data' => ['balance' => (float) $wallet->fresh()->balance],
        ]);
    }

    public function bankAccount(Request $request)
    {
        $user = $request->user();
        abort_unless(in_array($user->role, ['mahasiswa', 'merchant'], true), 403);
        $account = ServiceBankAccount::where('user_id', $user->id)->first();
        return response()->json(['status' => true, 'data' => $account]);
    }

    public function saveBankAccount(Request $request)
    {
        $user = $request->user();
        abort_unless(in_array($user->role, ['mahasiswa', 'merchant'], true), 403);
        $validated = $request->validate([
            'bank_name' => 'required|string|max:100',
            'account_number' => 'required|string|max:50',
            'account_name' => 'required|string|max:150',
            'account_type' => [$user->role === 'merchant' ? 'required' : 'nullable', Rule::in(['savings', 'current', 'other'])],
        ]);
        $account = ServiceBankAccount::updateOrCreate(['user_id' => $user->id], $validated);
        $message = $user->role === 'merchant'
            ? 'Rekening merchant berhasil disimpan.'
            : 'Rekening penarikan berhasil disimpan.';
        return response()->json(['status' => true, 'message' => $message, 'data' => $account]);
    }

    public function withdrawWallet(Request $request)
    {
        $student = $this->requireRole($request, 'mahasiswa');
        $validated = $request->validate([
            'amount' => 'required|numeric|min:10000',
            'source' => 'sometimes|in:service,part_time',
        ]);
        $source = $validated['source'] ?? 'service';
        $account = ServiceBankAccount::where('user_id', $student->id)->first();
        if (!$account) {
            throw ValidationException::withMessages(['account' => 'Tambahkan rekening bank terlebih dahulu.']);
        }
        $wallet = ServiceWallet::firstOrCreate(['user_id' => $student->id], ['balance' => 0]);
        $availableBalance = $source === 'part_time'
            ? (float) $wallet->part_time_balance
            : (float) $wallet->balance;
        if ($availableBalance < (float) $validated['amount']) {
            throw ValidationException::withMessages(['amount' => 'Saldo ParuhKita tidak mencukupi.']);
        }
        DB::transaction(function () use ($wallet, $validated, $account, $source) {
            if ($source === 'part_time') {
                $wallet->decrement('part_time_balance', $validated['amount']);
            } else {
                $wallet->decrement('balance', $validated['amount']);
            }
            ServiceWalletTransaction::create([
                'wallet_id' => $wallet->id,
                'type' => 'withdraw',
                'source' => $source,
                'amount' => $validated['amount'],
                'reference' => 'WD-' . strtoupper(substr(md5((string) now()->timestamp . $wallet->id), 0, 10)),
                'description' => "Penarikan ke {$account->bank_name} {$account->account_number}",
            ]);
        });
        return response()->json(['status' => true, 'message' => 'Permintaan penarikan berhasil dibuat.', 'data' => ['balance' => (float) $wallet->fresh()->balance]]);
    }

    private function refundHeldOrder(ServiceOrder $order): void
    {
        $amount = (float) $order->unit_price * (int) $order->quantity;
        DB::transaction(function () use ($amount, $order) {
            $reference = 'REFUND-' . $order->id;
            if (ServiceWalletTransaction::where('reference', $reference)->exists()) {
                return;
            }
            $merchantWallet = ServiceWallet::where('user_id', $order->merchant_id)
                ->lockForUpdate()
                ->firstOrFail();
            if ((float) $merchantWallet->held_balance < $amount) {
                throw ValidationException::withMessages([
                    'escrow' => 'Saldo yang ditahan merchant tidak mencukupi untuk pengembalian pesanan.',
                ]);
            }

            $merchantWallet->decrement('held_balance', $amount);
            $merchantWallet->increment('balance', $amount);
            ServiceWalletTransaction::create([
                'wallet_id' => $merchantWallet->id,
                'type' => 'refund',
                'source' => 'service',
                'amount' => $amount,
                'reference' => $reference,
                'description' => "Saldo dikembalikan dari pesanan {$order->service_title}",
            ]);
        });
    }

    private function settleHeldOrder(ServiceOrder $order): void
    {
        $amount = (float) $order->unit_price * (int) $order->quantity;
        DB::transaction(function () use ($amount, $order) {
            $reference = 'SETTLE-' . $order->id;
            if (ServiceWalletTransaction::where('reference', $reference)->exists()) {
                return;
            }
            $merchantWallet = ServiceWallet::where('user_id', $order->merchant_id)
                ->lockForUpdate()
                ->firstOrFail();
            $studentWallet = ServiceWallet::firstOrCreate(
                ['user_id' => $order->student_id],
                ['balance' => 0, 'held_balance' => 0, 'part_time_balance' => 0],
            );
            $studentWallet = ServiceWallet::whereKey($studentWallet->id)->lockForUpdate()->firstOrFail();
            if ((float) $merchantWallet->held_balance < $amount) {
                throw ValidationException::withMessages([
                    'escrow' => 'Saldo yang ditahan merchant tidak mencukupi untuk menyelesaikan pencairan.',
                ]);
            }

            $merchantWallet->decrement('held_balance', $amount);
            $studentWallet->increment('balance', $amount);
            ServiceWalletTransaction::create([
                'wallet_id' => $studentWallet->id,
                'type' => 'payment',
                'source' => 'service',
                'amount' => $amount,
                'reference' => $reference,
                'description' => "Pencairan hasil pesanan {$order->service_title}",
            ]);
        });
    }

    private function ownedServiceOrder(User $user, int $serviceOrder): ServiceOrder
    {
        if ($user->role === 'merchant') {
            return ServiceOrder::where('merchant_id', $user->id)->findOrFail($serviceOrder);
        }

        if ($user->role === 'mahasiswa') {
            return ServiceOrder::where('student_id', $user->id)->findOrFail($serviceOrder);
        }
        abort(403);
    }

    private function isBlockedBetween(User $user, int $otherUserId): bool
    {
        return UserBlock::query()
            ->where(function ($query) use ($user, $otherUserId) {
                $query->where('blocker_id', $user->id)->where('blocked_user_id', $otherUserId);
            })
            ->orWhere(function ($query) use ($user, $otherUserId) {
                $query->where('blocker_id', $otherUserId)->where('blocked_user_id', $user->id);
            })
            ->exists();
    }

    private function validateOffer(Request $request): array
    {
        $validated = $request->validate([
            'title' => 'required|string|max:150',
            'category' => 'required|string|max:100',
            'description' => 'required|string|max:3000',
            'offered_skills' => 'sometimes|array|max:30',
            'offered_skills.*' => 'string|max:100',
            'supporting_info' => 'sometimes|nullable|string|max:3000',
            'portfolio_ids' => 'sometimes|array|max:20',
            'portfolio_ids.*' => 'integer',
            'price' => 'required|numeric|min:1|max:1000000000',
            'duration_days' => 'required|integer|min:1|max:365',
            'is_available' => 'sometimes|boolean',
        ]);

        if (isset($validated['portfolio_ids'])) {
            $studentId = $request->user()->id;
            $validIds = StudentPortfolio::where('user_id', $studentId)
                ->whereIn('id', $validated['portfolio_ids'])
                ->pluck('id')
                ->all();
            if (count(array_unique($validated['portfolio_ids'])) !== count($validIds)) {
                throw ValidationException::withMessages([
                    'portfolio_ids' => 'Portofolio yang dipilih harus milik akun mahasiswa ini.',
                ]);
            }
        }

        return $validated;
    }

    private function offerPayload(ServiceOffer $offer, bool $includeDetails = false): array
    {
        $student = $offer->student;
        $profile = $student?->studentProfile;

        return [
            'id' => $offer->id,
            'student_id' => $offer->student_id,
            'title' => $offer->title,
            'category' => $offer->category,
            'description' => $offer->description,
            'offered_skills' => $offer->offered_skills ?: [],
            'supporting_info' => $offer->supporting_info,
            'portfolio_ids' => $offer->portfolio_ids ?: [],
            'price' => (float) $offer->price,
            'duration_days' => $offer->duration_days,
            'is_available' => (bool) $offer->is_available,
            'updated_at' => $offer->updated_at?->toISOString(),
            'student' => $student ? [
                'id' => $student->id,
                'name' => $student->name,
                'university' => $profile?->university,
                'major' => $profile?->major,
                'bio' => $includeDetails ? $profile?->bio : null,
                'skills' => $includeDetails
                    ? ($offer->offered_skills ?: $student->studentSkills->pluck('skill_name')->values()->all())
                    : [],
                'portfolios' => $includeDetails
                    ? (empty($offer->portfolio_ids)
                        ? $student->studentPortfolios
                            ->take(4)
                        : $student->studentPortfolios
                            ->whereIn('id', $offer->portfolio_ids)
                    )->map(fn ($portfolio) => [
                        'id' => $portfolio->id,
                        'title' => $portfolio->title,
                        'description' => $portfolio->description,
                        'file_url' => $portfolio->file_url,
                        'file_type' => $portfolio->file_type,
                        'thumbnail_url' => $portfolio->thumbnail_url,
                    ])->values()
                    : [],
            ] : null,
        ];
    }

    private function orderPayload(ServiceOrder $order): array
    {
        return [
            'id' => $order->id,
            'service_offer_id' => $order->service_offer_id,
            'service_title' => $order->service_title,
            'service_category' => $order->service_category,
            'unit_price' => (float) $order->unit_price,
            'quantity' => $order->quantity,
            'total_price' => (float) $order->unit_price * $order->quantity,
            'duration_days' => $order->duration_days,
            'requirements' => $order->requirements,
            'additional_info' => $order->additional_info,
            'student_note' => $order->student_note,
            'status' => $order->status,
            'status_label' => ServiceOrder::STATUSES[$order->status] ?? $order->status,
            'accepted_at' => $order->accepted_at?->toISOString(),
            'completed_at' => $order->completed_at?->toISOString(),
            'created_at' => $order->created_at?->toISOString(),
            'merchant' => $order->merchant ? [
                'id' => $order->merchant->id,
                'name' => $order->merchant->merchantProfile?->merchant_name ?? $order->merchant->name,
            ] : null,
            'student' => $order->student ? [
                'id' => $order->student->id,
                'name' => $order->student->name,
            ] : null,
        ];
    }

    private function notify(int $userId, string $title, string $message, string $type = 'service_order'): void
    {
        Notification::create([
            'user_id' => $userId,
            'title' => $title,
            'message' => $message,
            'type' => $type,
        ]);
    }

    private function requireRole(Request $request, string $role): User
    {
        $user = $request->user();
        abort_unless($user && $user->role === $role, 403, 'Akses ditolak untuk peran akun ini.');

        return $user;
    }
}
