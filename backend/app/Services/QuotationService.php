<?php

namespace App\Services;

use App\Mail\QuotationMail;
use App\Models\Opportunity;
use App\Models\Product;
use App\Models\Quotation;
use App\Models\User;
use App\Notifications\DiscountApprovalRequestedNotification;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Symfony\Component\HttpKernel\Exception\HttpException;

class QuotationService
{
    public function listQuotations(User $user, array $filters = []): LengthAwarePaginator
    {
        $query = Quotation::with([
            'opportunity.customer:id,company_name,contact_person,contact_phone,contact_email',
            'creator:id,name,email,max_discount_percent',
            'approver:id,name,email',
            'items.product:id,sku,name,brand,list_price,floor_price,warranty_months',
            'order:id,quotation_id,order_code,status',
        ])->latest();

        if ($user->hasRole('sales') && ! $user->hasAnyRole(['admin', 'manager'])) {
            $query->where(function ($q) use ($user) {
                $q->where('created_by', $user->id)
                    ->orWhereHas('opportunity', fn ($oq) => $oq->where('assigned_to', $user->id));
            });
        }

        if (! empty($filters['status']) && $filters['status'] !== 'all') {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['opportunity_id'])) {
            $query->where('opportunity_id', (int) $filters['opportunity_id']);
        }

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('quote_code', 'like', "%{$search}%")
                    ->orWhereHas('opportunity', fn ($oq) => $oq->where('title', 'like', "%{$search}%")
                        ->orWhere('code', 'like', "%{$search}%"))
                    ->orWhereHas('opportunity.customer', fn ($cq) => $cq->where('company_name', 'like', "%{$search}%"));
            });
        }

        $paginator = $query->paginate((int) ($filters['per_page'] ?? 15));
        $paginator->getCollection()->transform(fn (Quotation $q) => $this->decorateQuotation($q));

        return $paginator;
    }

    public function getDetail(User $user, int $id): array
    {
        $quotation = Quotation::with([
            'opportunity.customer',
            'creator:id,name,email,phone,max_discount_percent',
            'approver:id,name,email',
            'items.product',
            'order',
        ])->findOrFail($id);

        Gate::forUser($user)->authorize('view', $quotation);

        $versions = Quotation::query()
            ->select('id', 'quote_code', 'version', 'status', 'total_amount', 'discount_percent', 'created_at')
            ->where('quote_code', $quotation->quote_code)
            ->orderByDesc('version')
            ->get();

        return [
            'quotation' => $this->decorateQuotation($quotation),
            'versions' => $versions,
        ];
    }

    public function createQuotation(User $user, array $data): Quotation
    {
        Gate::forUser($user)->authorize('create', Quotation::class);

        $opportunity = Opportunity::with('customer')->findOrFail((int) $data['opportunity_id']);
        Gate::forUser($user)->authorize('view', $opportunity);

        $submit = (bool) ($data['submit'] ?? true);

        return DB::transaction(function () use ($user, $opportunity, $data, $submit) {
            $calculated = $this->calculateTotalsAndFlags($user, $data);

            $status = 'draft';
            $approvedBy = null;
            $approvedAt = null;

            if ($submit) {
                if ($calculated['needs_approval']) {
                    $status = 'pending_approval';
                } else {
                    $status = 'approved';
                    $approvedBy = $user->id;
                    $approvedAt = now();
                }
            }

            $quotation = Quotation::create([
                'opportunity_id' => $opportunity->id,
                'created_by' => $user->id,
                'quote_code' => $this->generateUniqueCode(),
                'version' => 1,
                'subtotal' => $calculated['subtotal'],
                'discount_percent' => $calculated['discount_percent'],
                'discount_amount' => $calculated['discount_amount'],
                'vat_percent' => $calculated['vat_percent'],
                'total_amount' => $calculated['total_amount'],
                'status' => $status,
                'approved_by' => $approvedBy,
                'approved_at' => $approvedAt,
                'rejection_reason' => null,
                'valid_until' => $data['valid_until'],
                'terms_and_conditions' => $data['terms_and_conditions'] ?? null,
            ]);

            foreach ($calculated['items'] as $item) {
                $quotation->items()->create($item);
            }

            if ($status === 'pending_approval') {
                $this->notifyManagersForApproval($quotation);
            }

            return $this->decorateQuotation(
                $quotation->load(['opportunity.customer', 'creator', 'approver', 'items.product', 'order'])
            );
        });
    }

    public function updateQuotation(User $user, int $id, array $data): Quotation
    {
        $quotation = Quotation::with(['opportunity', 'items'])->findOrFail($id);
        Gate::forUser($user)->authorize('update', $quotation);

        if (! in_array($quotation->status, ['draft', 'rejected'], true)) {
            throw new HttpException(422, 'Chỉ có thể chỉnh sửa báo giá ở trạng thái Bản nháp hoặc Đã từ chối. Hãy tạo phiên bản mới nếu cần điều chỉnh.');
        }

        $submit = (bool) ($data['submit'] ?? true);

        return DB::transaction(function () use ($user, $quotation, $data, $submit) {
            $calculated = $this->calculateTotalsAndFlags($user, $data);

            $status = 'draft';
            $approvedBy = null;
            $approvedAt = null;

            if ($submit) {
                if ($calculated['needs_approval']) {
                    $status = 'pending_approval';
                } else {
                    $status = 'approved';
                    $approvedBy = $user->id;
                    $approvedAt = now();
                }
            }

            $quotation->update([
                'subtotal' => $calculated['subtotal'],
                'discount_percent' => $calculated['discount_percent'],
                'discount_amount' => $calculated['discount_amount'],
                'vat_percent' => $calculated['vat_percent'],
                'total_amount' => $calculated['total_amount'],
                'status' => $status,
                'approved_by' => $approvedBy,
                'approved_at' => $approvedAt,
                'rejection_reason' => null,
                'valid_until' => $data['valid_until'],
                'terms_and_conditions' => $data['terms_and_conditions'] ?? null,
            ]);

            $quotation->items()->delete();
            foreach ($calculated['items'] as $item) {
                $quotation->items()->create($item);
            }

            if ($status === 'pending_approval') {
                $this->notifyManagersForApproval($quotation);
            }

            return $this->decorateQuotation(
                $quotation->load(['opportunity.customer', 'creator', 'approver', 'items.product', 'order'])
            );
        });
    }

    public function createNewVersion(User $user, int $id): Quotation
    {
        $source = Quotation::with(['opportunity', 'items'])->findOrFail($id);
        Gate::forUser($user)->authorize('createVersion', $source);

        if (! in_array($source->status, ['sent', 'rejected', 'expired'], true)) {
            throw new HttpException(422, 'Chỉ có thể tạo phiên bản mới từ báo giá đã gửi (sent), đã từ chối hoặc hết hạn.');
        }

        return DB::transaction(function () use ($user, $source) {
            $maxVersion = (int) Quotation::where('quote_code', $source->quote_code)
                ->lockForUpdate()
                ->max('version');

            $newQuotation = Quotation::create([
                'opportunity_id' => $source->opportunity_id,
                'created_by' => $user->id,
                'quote_code' => $source->quote_code,
                'version' => $maxVersion + 1,
                'subtotal' => $source->subtotal,
                'discount_percent' => $source->discount_percent,
                'discount_amount' => $source->discount_amount,
                'vat_percent' => $source->vat_percent,
                'total_amount' => $source->total_amount,
                'status' => 'draft',
                'approved_by' => null,
                'approved_at' => null,
                'rejection_reason' => null,
                'valid_until' => now()->addDays(15)->toDateString(),
                'terms_and_conditions' => $source->terms_and_conditions,
            ]);

            foreach ($source->items as $item) {
                $newQuotation->items()->create([
                    'product_id' => $item->product_id,
                    'quantity' => $item->quantity,
                    'unit_price' => $item->unit_price,
                    'line_total' => $item->line_total,
                    'note' => $item->note,
                ]);
            }

            return $this->decorateQuotation(
                $newQuotation->load(['opportunity.customer', 'creator', 'approver', 'items.product', 'order'])
            );
        });
    }

    public function deleteQuotation(User $user, int $id): void
    {
        $quotation = Quotation::with('opportunity')->findOrFail($id);
        Gate::forUser($user)->authorize('delete', $quotation);

        if (! in_array($quotation->status, ['draft', 'rejected'], true)) {
            throw new HttpException(422, 'Chỉ có thể xóa báo giá ở trạng thái Bản nháp hoặc Đã từ chối.');
        }

        $quotation->delete();
    }

    public function generatePdf(User $user, int $id): array
    {
        $quotation = Quotation::with([
            'opportunity.customer',
            'creator',
            'approver',
            'items.product',
        ])->findOrFail($id);

        if (! Gate::forUser($user)->allows('view', $quotation)) {
            throw new HttpException(403, 'Bạn không có quyền truy cập báo giá này.');
        }

        if (! Gate::forUser($user)->allows('exportPdf', $quotation)) {
            throw new HttpException(403, 'Không thể xuất PDF: báo giá chỉ được phép xuất PDF khi đã được phê duyệt (approved) hoặc đã gửi (sent).');
        }

        $binary = Pdf::loadView('pdf.quotation', [
            'quotation' => $quotation,
        ])->setPaper('a4')->output();

        return [
            'binary' => $binary,
            'filename' => "{$quotation->quote_code}-v{$quotation->version}.pdf",
        ];
    }

    public function sendEmail(User $user, int $id, array $data): Quotation
    {
        $quotation = Quotation::with([
            'opportunity.customer',
            'creator',
            'items.product',
        ])->findOrFail($id);

        if (! Gate::forUser($user)->allows('view', $quotation)) {
            throw new HttpException(403, 'Bạn không có quyền truy cập báo giá này.');
        }

        if (! Gate::forUser($user)->allows('sendEmail', $quotation)) {
            throw new HttpException(403, 'Không thể gửi Email: báo giá phải ở trạng thái Đã phê duyệt (approved) hoặc Đã gửi (sent).');
        }

        return DB::transaction(function () use ($quotation, $data) {
            Mail::to($data['recipient_email'])->queue(
                new QuotationMail(
                    $quotation,
                    $data['subject'] ?? null,
                    $data['message'] ?? null
                )
            );

            if ($quotation->status === 'approved') {
                $quotation->update(['status' => 'sent']);
            }

            if ($quotation->opportunity && in_array($quotation->opportunity->stage, ['lead', 'survey'], true)) {
                $quotation->opportunity->update(['stage' => 'quoted']);
            }

            return $this->decorateQuotation(
                $quotation->load(['opportunity.customer', 'creator', 'approver', 'items.product', 'order'])
            );
        });
    }

    public function summaryCounts(User $user): array
    {
        $query = Quotation::query();
        if ($user->hasRole('sales') && ! $user->hasAnyRole(['admin', 'manager'])) {
            $query->where(function ($q) use ($user) {
                $q->where('created_by', $user->id)
                    ->orWhereHas('opportunity', fn ($oq) => $oq->where('assigned_to', $user->id));
            });
        }

        $counts = $query
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        return [
            'all' => (int) $counts->sum(),
            'draft' => (int) ($counts['draft'] ?? 0),
            'pending_approval' => (int) ($counts['pending_approval'] ?? 0),
            'approved' => (int) ($counts['approved'] ?? 0),
            'rejected' => (int) ($counts['rejected'] ?? 0),
            'sent' => (int) ($counts['sent'] ?? 0),
            'accepted' => (int) ($counts['accepted'] ?? 0),
            'expired' => (int) ($counts['expired'] ?? 0),
        ];
    }

    private function calculateTotalsAndFlags(User $user, array $data): array
    {
        $productIds = collect($data['items'])->pluck('product_id')->unique()->values();
        $products = Product::whereIn('id', $productIds)->get()->keyBy('id');

        $preparedItems = [];
        $subtotal = 0.0;
        $hasBelowFloor = false;

        foreach ($data['items'] as $rawItem) {
            $productId = (int) $rawItem['product_id'];
            $product = $products->get($productId);

            if (! $product) {
                throw new HttpException(422, "Sản phẩm #{$productId} không tồn tại.");
            }

            $quantity = (int) $rawItem['quantity'];
            $unitPrice = round((float) $rawItem['unit_price'], 2);
            $lineTotal = round($quantity * $unitPrice, 2);
            $subtotal += $lineTotal;

            if ((float) $product->floor_price > 0 && $unitPrice < (float) $product->floor_price) {
                $hasBelowFloor = true;
            }

            $preparedItems[] = [
                'product_id' => $productId,
                'quantity' => $quantity,
                'unit_price' => $unitPrice,
                'line_total' => $lineTotal,
                'note' => $rawItem['note'] ?? null,
            ];
        }

        $subtotal = round($subtotal, 2);
        $discountPercent = round((float) $data['discount_percent'], 2);
        $discountAmount = round($subtotal * ($discountPercent / 100), 2);
        $afterDiscount = max(0.0, $subtotal - $discountAmount);
        $vatPercent = round((float) $data['vat_percent'], 2);
        $vatAmount = round($afterDiscount * ($vatPercent / 100), 2);
        $totalAmount = round($afterDiscount + $vatAmount, 2);

        $maxDiscount = (float) ($user->max_discount_percent ?? 5.00);
        $exceedsDiscount = $discountPercent > $maxDiscount;

        return [
            'items' => $preparedItems,
            'subtotal' => $subtotal,
            'discount_percent' => $discountPercent,
            'discount_amount' => $discountAmount,
            'vat_percent' => $vatPercent,
            'total_amount' => $totalAmount,
            'needs_approval' => $exceedsDiscount || $hasBelowFloor,
        ];
    }

    private function notifyManagersForApproval(Quotation $quotation): void
    {
        $managers = User::role('manager')
            ->where('is_active', true)
            ->get();

        if ($managers->isNotEmpty()) {
            Notification::send($managers, new DiscountApprovalRequestedNotification($quotation));
        }
    }

    private function decorateQuotation(Quotation $quotation): Quotation
    {
        $maxDiscount = (float) ($quotation->creator?->max_discount_percent ?? 5.00);
        $exceedsDiscount = (float) $quotation->discount_percent > $maxDiscount;

        $belowFloorItems = [];
        foreach ($quotation->items as $item) {
            $floorPrice = (float) ($item->product?->floor_price ?? 0);
            $isBelowFloor = $floorPrice > 0 && (float) $item->unit_price < $floorPrice;
            $item->setAttribute('is_below_floor', $isBelowFloor);
            if ($isBelowFloor) {
                $belowFloorItems[] = $item->product?->name ?? "SP #{$item->product_id}";
            }
        }

        $canExportOrSend = in_array($quotation->status, ['approved', 'sent'], true);

        $quotation->setAttribute('approval_flags', [
            'creator_max_discount' => $maxDiscount,
            'exceeds_discount_limit' => $exceedsDiscount,
            'has_below_floor_price' => count($belowFloorItems) > 0,
            'below_floor_products' => $belowFloorItems,
        ]);

        $quotation->setAttribute('permissions', [
            'can_edit' => in_array($quotation->status, ['draft', 'rejected'], true),
            'can_export_pdf' => $canExportOrSend,
            'can_send_email' => $canExportOrSend,
            'can_create_version' => in_array($quotation->status, ['sent', 'rejected', 'expired'], true),
            'can_convert_to_order' => $canExportOrSend && $quotation->order === null,
        ]);

        return $quotation;
    }

    private function generateUniqueCode(): string
    {
        $year = now()->format('Y');
        $prefix = "BG-{$year}-";

        $lastCode = Quotation::query()
            ->where('quote_code', 'like', "{$prefix}%")
            ->orderByDesc('quote_code')
            ->value('quote_code');

        $nextNumber = 1;
        if ($lastCode) {
            $suffix = (int) substr($lastCode, strlen($prefix));
            $nextNumber = $suffix + 1;
        }

        return $prefix . str_pad((string) $nextNumber, 4, '0', STR_PAD_LEFT);
    }
}
