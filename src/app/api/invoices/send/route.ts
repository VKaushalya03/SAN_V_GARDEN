export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { renderToStream } from '@react-pdf/renderer'
import { Readable } from 'stream'
import { createElement, type ReactElement } from 'react'
import type { DocumentProps } from '@react-pdf/renderer'
import { createClient } from '@/lib/supabase/server'
import InvoicePDF from '@/components/admin/InvoicePDF'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(req: NextRequest) {
  try {
    const { invoiceId, guestEmail } = await req.json()

    const supabase = await createClient()

    // Fetch invoice with booking and menus
    const { data: invoice, error } = await supabase
      .from('invoices')
      .select(`
        *,
        booking: bookings (
          *,
          booking_menus (
            *,
            menu: menus (*)
          )
        )
      `)
      .eq('id', invoiceId)
      .single()

    if (error || !invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    }

    const booking = invoice.booking

    // Generate PDF
    const pdfStream = await renderToStream(
      createElement(InvoicePDF, { invoice, booking }) as ReactElement<DocumentProps>
    )
    
    const chunks: Buffer[] = []
    for await (const chunk of pdfStream as Readable) {
      chunks.push(chunk)
    }
    const pdfBuffer = Buffer.concat(chunks)

    // Send email via Resend
    const { error: emailError, data } = await resend.emails.send({
      from: 'onboarding@resend.dev',
      to: guestEmail,
      subject: `Invoice from SAN V GARDEN – ${new Date(booking.booking_date).toLocaleDateString('en-GB')}`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; color: #1c1917;">
          <h2 style="color: #14532d;">SAN V GARDEN</h2>
          <p>Dear ${booking.customer_name},</p>
          <p>Thank you for visiting SAN V GARDEN. Please find your invoice attached.</p>
          <table style="width:100%; border-collapse:collapse; margin: 24px 0;">
            <tr style="background:#f5f5f4;">
              <td style="padding:8px 12px; font-size:12px; color:#78716c;">Visit date</td>
              <td style="padding:8px 12px; font-size:12px; font-weight:600;">
                ${new Date(booking.booking_date).toLocaleDateString('en-GB', { day:'2-digit', month:'long', year:'numeric' })}
              </td>
            </tr>
            <tr>
              <td style="padding:8px 12px; font-size:12px; color:#78716c;">Persons</td>
              <td style="padding:8px 12px; font-size:12px; font-weight:600;">${booking.number_of_persons}</td>
            </tr>
            <tr style="background:#f5f5f4;">
              <td style="padding:8px 12px; font-size:12px; color:#78716c;">Total amount</td>
              <td style="padding:8px 12px; font-size:12px; font-weight:600; color:#14532d;">
                Rs. ${invoice.total.toLocaleString()}
              </td>
            </tr>
          </table>
          <p style="font-size:13px; color:#78716c;">
            We hope you had a wonderful experience. We look forward to welcoming you again.
          </p>
          <p style="font-size:13px; color:#78716c;">— SAN V GARDEN Team</p>
        </div>
      `,
      attachments: [
        {
          filename: `invoice-${invoice.id.slice(0, 8)}.pdf`,
          content: pdfBuffer.toString('base64'),
        },
      ],
    })

    console.log('Email send result:', { data, error: emailError })

    if (emailError) {
      console.error('Resend error:', emailError)
      return NextResponse.json({ error: `Failed to send email: ${emailError.message || 'Unknown error'}` }, { status: 500 })
    }

    // Mark invoice as sent
    await supabase
      .from('invoices')
      .update({ sent_at: new Date().toISOString() })
      .eq('id', invoiceId)

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Invoice send error:', err)
    const errorMessage = err instanceof Error ? err.message : 'Unknown server error'
    return NextResponse.json({ error: `Server error: ${errorMessage}` }, { status: 500 })
  }
}