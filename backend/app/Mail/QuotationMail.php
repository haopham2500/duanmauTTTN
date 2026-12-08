<?php

namespace App\Mail;

use App\Models\Quotation;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class QuotationMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public Quotation $quotation,
        public ?string $customSubject = null,
        public ?string $customMessage = null
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->customSubject
                ?: "[SEW-CRM] Báo giá thiết bị may mặc {$this->quotation->quote_code} (v{$this->quotation->version})",
        );
    }

    public function content(): Content
    {
        $this->quotation->loadMissing(['opportunity.customer', 'creator', 'items.product']);

        return new Content(
            view: 'emails.quotation',
            with: [
                'quotation' => $this->quotation,
                'customMessage' => $this->customMessage,
            ],
        );
    }

    public function attachments(): array
    {
        $this->quotation->loadMissing(['opportunity.customer', 'creator', 'items.product']);

        $pdfBinary = Pdf::loadView('pdf.quotation', [
            'quotation' => $this->quotation,
        ])->setPaper('a4')->output();

        $filename = "{$this->quotation->quote_code}-v{$this->quotation->version}.pdf";

        return [
            Attachment::fromData(fn () => $pdfBinary, $filename)
                ->withMime('application/pdf'),
        ];
    }
}
