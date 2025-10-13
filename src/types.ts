export interface InvoiceItem {
  description: string
  unitPrice: number
  amount: number
}

export interface InvoiceData {
  customerName: string
  customerEmail: string
  customerAddress: string
  invoiceNumber: string
  quarter: string
  issueDate: string
  dueDate: string
  items: InvoiceItem[]
  subtotal: number
  tax: number
  total: number
  paidCapital: number
  percentageDeducted: number
  dpCommission: number
  vatOption: 'remove' | 'keep'
  logo?: string
  recipientEmail?: string
  pladsnummer?: string
  bankDetails: {
    accountNumber: string
    bankName: string
    iban: string
  }
}
