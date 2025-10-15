import React from 'react'
import { Download, ArrowLeft, FileText } from 'lucide-react'
import { InvoiceData } from '../types'
import { formatDanishCurrency, formatDanishNumber, formatDanishPercentage } from '../utils/formatNumber'

interface InvoicePreviewProps {
  invoiceData: InvoiceData
  onGeneratePDF: () => void
  onBack: () => void
}

const InvoicePreview: React.FC<InvoicePreviewProps> = ({ invoiceData, onGeneratePDF, onBack }) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('da-DK', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Fakturaforhåndsvisning</h2>
        <p className="text-gray-600">Gennemgå din faktura før generering af PDF</p>
      </div>

      {/* Invoice Preview */}
      <div className="card mb-6">
        <div className="bg-white border border-gray-200 rounded-lg p-8">
          {/* Invoice Header */}
          <div className="flex justify-between items-start mb-8">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <img src="/dinParkering.svg" alt="Din Parkering Logo" className="h-16 object-contain" />
              </div>
            </div>

            <div className="text-right">
              <h2 className="text-3xl font-bold text-primary-600 mb-2">Afregningsbrev</h2>
              <div className="text-sm text-gray-600 space-y-1">
                <p>{invoiceData.invoiceNumber}</p>
                <p><strong>Periode:</strong> {invoiceData.quarter}. kvartal</p>
                <p><strong>Startdato:</strong> {formatDate(invoiceData.issueDate)}</p>
                <p><strong>Slutdato:</strong> {formatDate(invoiceData.dueDate)}</p>
              </div>
            </div>
          </div>

          <div className="mb-8">
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="font-medium text-gray-900">{invoiceData.customerName}</p>
              <p className="text-gray-600">{invoiceData.customerEmail}</p>
              <p className="text-gray-600 whitespace-pre-line">{invoiceData.customerAddress}</p>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="mb-8">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b-2 border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-900 w-1/2">Beskrivelse</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-900 w-1/4">Enhedspris</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-900 w-1/4">Beløb</th>
                </tr>
              </thead>
              <tbody>
                {invoiceData.items.map((item, index) => (
                  <tr key={index} className="border-b border-gray-100">
                    <td className="py-3 px-4 text-gray-900">{item.description}</td>
                    <td className="py-3 px-4 text-right text-gray-600">{formatDanishCurrency(item.unitPrice)}</td>
                    <td className="py-3 px-4 text-right font-medium text-gray-900 min-w-[120px]">{formatDanishCurrency(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Calculation Information */}
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Beregningsoplysninger</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm font-medium text-gray-700 mb-1">Inbetalt kapital</p>
                <p className="text-lg font-semibold text-gray-900">{formatDanishCurrency(invoiceData.paidCapital - (invoiceData.paidCapital * invoiceData.percentageDeducted / 100), 0)}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm font-medium text-gray-700 mb-1">Samarbejdspartners andel</p>
                <p className="text-lg font-semibold text-gray-900">{formatDanishPercentage(100 - invoiceData.dpCommission)}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm font-medium text-gray-700 mb-1">DP kommision</p>
                <p className="text-lg font-semibold text-gray-900">{formatDanishPercentage(invoiceData.dpCommission)}</p>
              </div>
            </div>
          </div>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-96 space-y-3">
              <div className="flex justify-between text-sm py-1">
                <span className="text-gray-600">Subtotal:</span>
                <span className="font-medium min-w-[100px] text-right">{formatDanishCurrency(invoiceData.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm py-1">
                <span className="text-gray-600">Moms (25%):</span>
                <span className="font-medium min-w-[100px] text-right">{formatDanishCurrency(invoiceData.tax)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold border-t-2 border-gray-200 pt-3">
                <span>Total:</span>
                <span className="text-primary-600 min-w-[100px] text-right">{formatDanishCurrency(invoiceData.total)}</span>
              </div>
              <div className="text-sm text-gray-600 italic pt-2">
                Beløb udbetales til samarbejdspartner
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <div className="text-sm text-gray-600">
              <h4 className="font-semibold text-gray-900 mb-2">Modtagers bankoplysninger:</h4>
              <p>Kontonummer: {invoiceData.bankDetails.accountNumber}</p>
              <p>Bank: {invoiceData.bankDetails.bankName}</p>
              <p>IBAN: {invoiceData.bankDetails.iban}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-between">
        <button
          onClick={onBack}
          className="btn-secondary flex items-center space-x-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Tilbage til Redigering</span>
        </button>

        <button
          onClick={onGeneratePDF}
          className="btn-primary flex items-center space-x-2"
        >
          <Download className="w-4 h-4" />
          <span>Generer PDF-faktura</span>
        </button>
      </div>

    </div>
  )
}

export default InvoicePreview
