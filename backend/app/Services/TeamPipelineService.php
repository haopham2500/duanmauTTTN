<?php

namespace App\Services;

use App\Models\Opportunity;

class TeamPipelineService
{
    public const STAGES = ['lead', 'survey', 'quoted', 'negotiation', 'won', 'lost'];

    public function getTeamPipeline(array $filters = []): array
    {
        $query = Opportunity::with([
            'customer:id,company_name,contact_person,contact_phone,factory_scale',
            'assignedSales:id,name,email',
        ])->withCount('quotations')->latest();

        if (! empty($filters['assigned_to'])) {
            $query->where('assigned_to', (int) $filters['assigned_to']);
        }

        if (! empty($filters['stage'])) {
            $query->where('stage', $filters['stage']);
        }

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('code', 'like', "%{$search}%")
                    ->orWhere('title', 'like', "%{$search}%")
                    ->orWhereHas('customer', fn ($cq) => $cq->where('company_name', 'like', "%{$search}%"))
                    ->orWhereHas('assignedSales', fn ($uq) => $uq->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
            });
        }

        if (! empty($filters['from_date'])) {
            $query->whereDate('created_at', '>=', $filters['from_date']);
        }

        if (! empty($filters['to_date'])) {
            $query->whereDate('created_at', '<=', $filters['to_date']);
        }

        $opportunities = $query->get();

        $stageSummary = [];
        foreach (self::STAGES as $stage) {
            $stageItems = $opportunities->where('stage', $stage);
            $stageSummary[$stage] = [
                'count' => $stageItems->count(),
                'total_value' => (float) $stageItems->sum('expected_value'),
            ];
        }

        return [
            'summary' => [
                'total_opportunities' => $opportunities->count(),
                'total_expected_value' => (float) $opportunities->sum('expected_value'),
                'open_value' => (float) $opportunities->whereNotIn('stage', ['won', 'lost'])->sum('expected_value'),
                'won_value' => (float) $opportunities->where('stage', 'won')->sum('expected_value'),
                'by_stage' => $stageSummary,
            ],
            'opportunities' => $opportunities->values(),
        ];
    }
}
