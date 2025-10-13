import { InvoiceData, InvoiceItem } from '../types'
import * as XLSX from 'xlsx'
import Papa from 'papaparse'

interface ParkingRecord {
  Nummer?: string
  Pladsnummer?: string
  'Plads navn'?: string
  Dokumentdato?: string
  Registreringsdato?: string
  Bogføringsdato?: string
  Transaktionskode?: string
  Beløb?: string
}

export interface GroupedData {
  pladsnummer: string
  totalAmount: number
  pladsNavn?: string
}

// Parse CSV or Excel file and extract data with all pladsnummer options
export const parseExcelFile = async (file: File): Promise<{ extractedData: Partial<InvoiceData>, allGroups: GroupedData[] }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = async (e) => {
      try {
        const data = e.target?.result
        let parsedRecords: ParkingRecord[] = []

        // Determine file type and parse accordingly
        const isCSV = file.name.toLowerCase().endsWith('.csv')

        if (isCSV) {
          // Parse CSV
          const text = data as string
          const parseResult = Papa.parse<ParkingRecord>(text, {
            header: true,
            skipEmptyLines: true,
            transformHeader: (header) => header.trim()
          })
          parsedRecords = parseResult.data
        } else {
          // Parse Excel
          const workbook = XLSX.read(data, { type: 'array' })
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
          parsedRecords = XLSX.utils.sheet_to_json<ParkingRecord>(firstSheet)
        }

        // Group by Pladsnummer and sum Beløb
        const groupedData = groupByPladsnummer(parsedRecords)

        // Pick the first Pladsnummer if multiple exist
        const firstGroup = groupedData.length > 0 ? groupedData[0] : null

        if (!firstGroup) {
          reject(new Error('No data found in file'))
          return
        }

        // Calculate paid capital (sum of all amounts for the first Pladsnummer)
        const paidCapital = firstGroup.totalAmount

        // Create extracted data
        const extractedData: Partial<InvoiceData> = {
          customerName: `Kunde nr: ${firstGroup.pladsnummer}`,
          customerEmail: '',
          customerAddress: firstGroup.pladsNavn || `Pladsnummer ${firstGroup.pladsnummer}`,
          invoiceNumber: `AFR-2025-${firstGroup.pladsnummer}`,
          // Don't set quarter here - let it be calculated from issueDate in App.tsx
          paidCapital: paidCapital,
          pladsnummer: firstGroup.pladsnummer,
          percentageDeducted: 0,
          dpCommission: 0,
          vatOption: 'remove' as const,
          recipientEmail: '',
          bankDetails: {
            accountNumber: '1234 56 78901',
            bankName: 'Nordea',
            iban: 'NO93 8601 1117 947'
          },
          items: [
            {
              description: `Parkeringsafgift - Pladsnummer ${firstGroup.pladsnummer}`,
              unitPrice: paidCapital,
              amount: paidCapital
            }
          ]
        }

        // Calculate totals
        const subtotal = extractedData.items?.reduce((sum, item) => sum + item.amount, 0) || 0
        const tax = 0
        const total = subtotal

        resolve({
          extractedData: {
            ...extractedData,
            subtotal,
            tax,
            total
          },
          allGroups: groupedData
        })
      } catch (error) {
        reject(error)
      }
    }

    reader.onerror = () => reject(new Error('Failed to read file'))

    // Read file based on type
    if (file.name.toLowerCase().endsWith('.csv')) {
      reader.readAsText(file)
    } else {
      reader.readAsArrayBuffer(file)
    }
  })
}

// Group records by Pladsnummer and sum Beløb
function groupByPladsnummer(records: ParkingRecord[]): GroupedData[] {
  const groupMap = new Map<string, { total: number; pladsNavn?: string }>()

  for (const record of records) {
    const pladsnummer = record.Pladsnummer?.trim()
    const beløbStr = record.Beløb?.trim()

    if (!pladsnummer || !beløbStr) continue

    // Parse Beløb (handle both comma and period as decimal separator)
    let beløb = parseFloat(beløbStr.replace(',', '.'))

    if (isNaN(beløb)) continue

    // Convert negative amounts to 910
    if (beløb < 0) {
      beløb = 910
    }

    // Get or create group
    const existing = groupMap.get(pladsnummer)
    if (existing) {
      existing.total += beløb
    } else {
      groupMap.set(pladsnummer, {
        total: beløb,
        pladsNavn: record['Plads navn']
      })
    }
  }

  // Convert to array and sort by pladsnummer
  return Array.from(groupMap.entries())
    .map(([pladsnummer, data]) => ({
      pladsnummer,
      totalAmount: data.total,
      pladsNavn: data.pladsNavn
    }))
    .sort((a, b) => a.pladsnummer.localeCompare(b.pladsnummer))
}

// Function to validate file structure
export const validateExcelStructure = (): Promise<boolean> => {
  return new Promise((resolve) => {
    // In a real implementation, you would check if the file has the expected columns
    // For now, we'll assume all files are valid
    setTimeout(() => {
      resolve(true)
    }, 500)
  })
}

// Function to extract specific data patterns
export const extractCustomerInfo = (): Partial<InvoiceData> => {
  // This would contain logic to extract customer information from rows
  // For now, returning mock data
  return {
    customerName: 'Extracted Customer Name',
    customerEmail: 'customer@extracted.com',
    customerAddress: 'Extracted Address\nCity, Country'
  }
}

// Function to extract line items
export const extractLineItems = (): InvoiceItem[] => {
  // This would contain logic to extract line items from rows
  // For now, returning mock data
  return [
    {
      description: 'Extracted Service 1',
      unitPrice: 1000,
      amount: 1000
    },
    {
      description: 'Extracted Service 2',
      unitPrice: 500,
      amount: 500
    }
  ]
}
