import React, { useState, useEffect } from 'react'
import { User, Mail, MapPin, Calendar, CheckCircle } from 'lucide-react'
import { InvoiceData } from '../types'
import { formatDanishCurrency } from '../utils/formatNumber'

interface InvoiceFormProps {
  invoiceData: InvoiceData
  onSubmit: (data: InvoiceData) => void
  onBack: () => void
}

const InvoiceForm: React.FC<InvoiceFormProps> = ({ invoiceData, onSubmit, onBack }) => {
  const [formData, setFormData] = useState<InvoiceData>(invoiceData)

  // Helper function to get date range for a quarter
  const getDateRangeForQuarter = (quarter: string, year: number): { startDate: string, endDate: string } => {
    const q = parseInt(quarter)
    let startMonth, endMonth, endDay

    switch (q) {
      case 1:
        startMonth = 1
        endMonth = 3
        endDay = 31
        break
      case 2:
        startMonth = 4
        endMonth = 6
        endDay = 30
        break
      case 3:
        startMonth = 7
        endMonth = 9
        endDay = 30
        break
      case 4:
        startMonth = 10
        endMonth = 12
        endDay = 31
        break
      default:
        startMonth = 1
        endMonth = 3
        endDay = 31
    }

    // Format dates as YYYY-MM-DD strings directly to avoid timezone issues
    const startDate = `${year}-${String(startMonth).padStart(2, '0')}-01`
    const endDate = `${year}-${String(endMonth).padStart(2, '0')}-${String(endDay).padStart(2, '0')}`

    return { startDate, endDate }
  }

  // Update dates when quarter changes
  useEffect(() => {
    if (formData.quarter && formData.issueDate) {
      const year = new Date(formData.issueDate).getFullYear()
      const { startDate, endDate } = getDateRangeForQuarter(formData.quarter, year)

      // Only update if different to avoid infinite loops
      if (formData.issueDate !== startDate || formData.dueDate !== endDate) {
        setFormData(prev => ({
          ...prev,
          issueDate: startDate,
          dueDate: endDate
        }))
      }
    }
  }, [formData.quarter])

  // Update item description based on quarter and year
  useEffect(() => {
    if (formData.issueDate && formData.quarter && formData.items.length > 0) {
      const year = new Date(formData.issueDate).getFullYear()
      const newDescription = `Afregning ${formData.quarter}. kvartal ${year}`

      // Only update if the description is different
      const needsUpdate = formData.items.some(item => item.description !== newDescription)

      if (needsUpdate) {
        const newItems = formData.items.map(item => ({
          ...item,
          description: newDescription
        }))

        setFormData(prev => ({ ...prev, items: newItems }))
      }
    }
  }, [formData.quarter, formData.issueDate, formData.items.length])

  const updateItem = (index: number, field: 'description', value: string) => {
    const newItems = [...formData.items]
    newItems[index] = { ...newItems[index], [field]: value }
    setFormData({ ...formData, items: newItems })
  }

  const calculateTotals = () => {
    // Sum of all items - this is the final amount from previous step (already includes deductions)
    const sumOfRows = formData.items.reduce((sum, item) => {
      return sum + item.amount
    }, 0)

    let subtotal = 0
    let tax = 0
    let total = 0

    // Handle VAT based on vatOption
    if (formData.vatOption === 'remove') {
      // When removing VAT:
      // - Subtotal shows the full amount (including VAT)
      // - Tax shows the VAT portion (amount * 0.2)
      // - Total shows amount without VAT (subtotal - tax)
      subtotal = sumOfRows
      tax = sumOfRows * 0.2  // VAT portion is 20% of the total amount with VAT
      total = subtotal - tax
    } else {
      // When keeping VAT:
      // - Subtotal shows amount without VAT
      // - Tax shows the VAT portion
      // - Total shows full amount with VAT
      subtotal = sumOfRows / 1.25  // Remove VAT to get base amount
      tax = sumOfRows - subtotal    // VAT amount
      total = sumOfRows
    }

    setFormData({
      ...formData,
      subtotal,
      tax,
      total
    })
  }

  useEffect(() => {
    calculateTotals()
  }, [formData.items, formData.vatOption, formData.percentageDeducted, formData.dpCommission])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }


  return (
    <div className="card max-w-4xl mx-auto">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Bekræft & Rediger fakturaoplysninger</h2>
        <p className="text-gray-600">Gennemgå og rediger de automatisk udfyldte oplysninger fra din Excel-fil</p>

        {/* Auto-fill indicator */}
        <div className="mt-4 inline-flex items-center space-x-2 px-4 py-2 bg-green-50 border border-green-200 rounded-lg">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <span className="text-sm font-medium text-green-800">Data auto-udfyldt fra Excel-fil</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Customer Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <User className="inline w-4 h-4 mr-1" />
              Kundenavn
            </label>
            <input
              type="text"
              value={formData.customerName}
              onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
              className="input-field border-red-300 focus:border-red-500 focus:ring-red-500"
              placeholder="Indtast kundenavn"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Mail className="inline w-4 h-4 mr-1" />
              Kunde-email
            </label>
            <input
              type="email"
              value={formData.customerEmail}
              onChange={(e) => setFormData({ ...formData, customerEmail: e.target.value })}
              className="input-field border-red-300 focus:border-red-500 focus:ring-red-500"
              placeholder="kunde@eksempel.dk"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <MapPin className="inline w-4 h-4 mr-1" />
              Kundeadresse
            </label>
            <textarea
              value={formData.customerAddress}
              onChange={(e) => setFormData({ ...formData, customerAddress: e.target.value })}
              className="input-field border-red-300 focus:border-red-500 focus:ring-red-500"
              rows={3}
              placeholder="Indtast kundeadresse"
              required
            />
          </div>
        </div>

        {/* Invoice Information */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Fakturanummer
            </label>
            <input
              type="text"
              value={formData.invoiceNumber}
              onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
              className="input-field"
              placeholder="INV-001"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Kvartal
            </label>
            <select
              value={formData.quarter}
              onChange={(e) => setFormData({ ...formData, quarter: e.target.value })}
              className="input-field"
              required
            >
              <option value="1">1. kvartal</option>
              <option value="2">2. kvartal</option>
              <option value="3">3. kvartal</option>
              <option value="4">4. kvartal</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="inline w-4 h-4 mr-1" />
              Startdato
            </label>
            <input
              type="date"
              value={formData.issueDate}
              onChange={(e) => setFormData({ ...formData, issueDate: e.target.value })}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="inline w-4 h-4 mr-1" />
              Slutdato
            </label>
            <input
              type="date"
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              className="input-field"
              required
            />
          </div>
        </div>

        {/* VAT Options */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Moms-håndtering
          </label>
          <select
            value={formData.vatOption}
            onChange={(e) => setFormData({ ...formData, vatOption: e.target.value as 'remove' | 'keep' })}
            className="input-field"
          >
            <option value="remove">Fjern moms (beløb inkluderer allerede moms)</option>
            <option value="keep">Behold moms (beløb inkluderer allerede moms)</option>
          </select>
        </div>

        {/* Bank Details */}
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Modtagers bankoplysninger</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Banknavn
              </label>
              <input
                type="text"
                value={formData.bankDetails.bankName}
                onChange={(e) => setFormData({
                  ...formData,
                  bankDetails: { ...formData.bankDetails, bankName: e.target.value }
                })}
                className="input-field border-red-300 focus:border-red-500 focus:ring-red-500"
                placeholder=""
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Kontonummer
              </label>
              <input
                type="text"
                value={formData.bankDetails.accountNumber}
                onChange={(e) => setFormData({
                  ...formData,
                  bankDetails: { ...formData.bankDetails, accountNumber: e.target.value }
                })}
                className="input-field border-red-300 focus:border-red-500 focus:ring-red-500"
                placeholder=""
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                IBAN
              </label>
              <input
                type="text"
                value={formData.bankDetails.iban}
                onChange={(e) => setFormData({
                  ...formData,
                  bankDetails: { ...formData.bankDetails, iban: e.target.value }
                })}
                className="input-field border-red-300 focus:border-red-500 focus:ring-red-500"
                placeholder=""
              />
            </div>
          </div>
        </div>

        {/* Line Items */}
        <div>
          <div className="mb-4">
            <h3 className="text-lg font-medium text-gray-900">Fakturalinjer</h3>
          </div>

          <div className="space-y-4">
            {formData.items.map((item, index) => (
              <div key={index} className="grid grid-cols-12 gap-4 items-end p-4 bg-gray-50 rounded-lg">
                <div className="col-span-9">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Beskrivelse
                  </label>
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => updateItem(index, 'description', e.target.value)}
                    className="input-field"
                    placeholder="Beskrivelse af afgift"
                    required
                  />
                </div>

                <div className="col-span-3">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Beløb
                  </label>
                  <div className="px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-900 font-medium">
                    {formatDanishCurrency(item.amount)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-64 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Subtotal:</span>
              <span className="font-medium">{formatDanishCurrency(formData.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Moms (25%):</span>
              <span className="font-medium">{formatDanishCurrency(formData.tax)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold border-t pt-2">
              <span>Total:</span>
              <span>{formatDanishCurrency(formData.total)}</span>
            </div>
            <div className="text-sm text-gray-600 italic pt-2">
              Beløb udbetales til samarbejdspartner
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex justify-between pt-6 border-t">
          <button
            type="button"
            onClick={onBack}
            className="btn-secondary"
          >
            Tilbage
          </button>
          <button
            type="submit"
            className="btn-primary"
          >
            Fortsæt til forhåndsvisning
          </button>
        </div>
      </form>
    </div>
  )
}

export default InvoiceForm
