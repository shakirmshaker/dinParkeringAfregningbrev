import React, { useState } from 'react'
import { Toaster, toast } from 'react-hot-toast'
import FileUpload, { UploadState } from './components/FileUpload'
import InvoiceForm from './components/InvoiceForm'
import InvoicePreview from './components/InvoicePreview'
import { generateInvoicePDF } from './utils/pdfGenerator'
import { parseExcelFile } from './utils/excelParser'
import { InvoiceData } from './types'

// Helper function to calculate quarter from a date
const getQuarterFromDate = (dateString: string): string => {
  const date = new Date(dateString)
  const month = date.getMonth() + 1 // getMonth() returns 0-11

  if (month >= 1 && month <= 3) return '1'
  if (month >= 4 && month <= 6) return '2'
  if (month >= 7 && month <= 9) return '3'
  return '4' // months 10-12
}

function App() {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const todayDate = new Date().toISOString().split('T')[0]
  const [invoiceData, setInvoiceData] = useState<InvoiceData>({
    customerName: '',
    customerEmail: '',
    customerAddress: '',
    invoiceNumber: '',
    quarter: getQuarterFromDate(todayDate),
    issueDate: todayDate,
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    items: [
      { description: 'Parkeringsafgift', unitPrice: 0, amount: 0 }
    ],
    subtotal: 0,
    tax: 0,
    total: 0,
    paidCapital: 0,
    percentageDeducted: 50,
    dpCommission: 50,
    vatOption: 'remove',
    recipientEmail: '',
    bankDetails: {
      accountNumber: '',
      bankName: '',
      iban: ''
    }
  })
  const [currentStep, setCurrentStep] = useState<'upload' | 'form' | 'preview'>('upload')
  const [hasExtractedData, setHasExtractedData] = useState(false)

  // Persistent state for FileUpload component
  const [uploadState, setUploadState] = useState<UploadState>({
    paidCapital: 0,
    percentageDeducted: 0,
    dpCommission: 0,
    isFileUploaded: false,
    availablePladsnummerOptions: [],
    selectedPladsnummerList: [],
    pladsnummer: null
  })

  const handleFileUpload = async (file: File, additionalData: { paidCapital: number; percentageDeducted: number; dpCommission: number }) => {
    setUploadedFile(file)
    
    try {
      // Show loading state
      toast.loading('Analyserer Excel-fil og udtrækker data...', { id: 'excel-parsing' })

      // Parse Excel file and extract data
      const { extractedData } = await parseExcelFile(file)

      // Calculate the final amount after deductions
      const deductedAmount = (additionalData.paidCapital * additionalData.percentageDeducted) / 100
      const amountAfterDeduction = additionalData.paidCapital - deductedAmount
      const commissionAmount = (amountAfterDeduction * additionalData.dpCommission) / 100
      const finalAmount = amountAfterDeduction - commissionAmount

      // Merge extracted data with default values
      const issueDateValue = extractedData.issueDate || new Date().toISOString().split('T')[0]
      const quarterValue = extractedData.quarter || getQuarterFromDate(issueDateValue)
      const yearValue = new Date(issueDateValue).getFullYear()
      const mergedData: InvoiceData = {
        customerName: extractedData.customerName || '',
        customerEmail: extractedData.customerEmail || '',
        customerAddress: extractedData.customerAddress || '',
        invoiceNumber: extractedData.invoiceNumber || `INV-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`,
        quarter: quarterValue,
        issueDate: issueDateValue,
        dueDate: extractedData.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        items: [{
          description: `Afregning ${quarterValue}. kvartal ${yearValue}`,
          unitPrice: finalAmount,
          amount: finalAmount
        }],
        subtotal: extractedData.subtotal || 0,
        tax: extractedData.tax || 0,
        total: extractedData.total || 0,
        paidCapital: additionalData.paidCapital,
        percentageDeducted: additionalData.percentageDeducted,
        dpCommission: additionalData.dpCommission,
        vatOption: extractedData.vatOption || 'remove',
        logo: extractedData.logo,
        recipientEmail: extractedData.recipientEmail || '',
        pladsnummer: extractedData.pladsnummer,
        bankDetails: extractedData.bankDetails || invoiceData.bankDetails
      }

      setInvoiceData(mergedData)

      // Dismiss loading toast and show success
      toast.dismiss('excel-parsing')
      toast.success('Excel-data udtrukket med succes! Gennemgå de udtrukne data nedenfor og fortsæt når du er klar.')

      // Mark that we have extracted data so the continue button shows
      setHasExtractedData(true)
      
      // Don't automatically proceed to form step - user stays on upload page
    } catch (error) {
      toast.dismiss('excel-parsing')
      toast.error('Kunne ikke parse Excel-filen. Prøv venligst igen.')
      console.error('Error parsing Excel file:', error)
    }
  }

  const handleFormSubmit = (data: InvoiceData) => {
    setInvoiceData(data)
    setCurrentStep('preview')
  }

  const handleGeneratePDF = async () => {
    try {
      await generateInvoicePDF(invoiceData)
    } catch (error) {
      console.error('Error generating PDF:', error)
    }
  }

  const handleContinue = (additionalData: { paidCapital: number; percentageDeducted: number; dpCommission: number }) => {
    // Update invoice data with current values from FileUpload inputs
    setInvoiceData(prevData => {
      // Recalculate the final amount with the current values
      const deductedAmount = (additionalData.paidCapital * additionalData.percentageDeducted) / 100
      const amountAfterDeduction = additionalData.paidCapital - deductedAmount
      const commissionAmount = (amountAfterDeduction * additionalData.dpCommission) / 100
      const finalAmount = amountAfterDeduction - commissionAmount

      return {
        ...prevData,
        paidCapital: additionalData.paidCapital,
        percentageDeducted: additionalData.percentageDeducted,
        dpCommission: additionalData.dpCommission,
        items: prevData.items.map((item, index) =>
          index === 0
            ? { ...item, unitPrice: finalAmount, amount: finalAmount }
            : item
        )
      }
    })
    setCurrentStep('form')
  }

  const handleBack = () => {
    if (currentStep === 'preview') {
      setCurrentStep('form')
    } else if (currentStep === 'form') {
      setCurrentStep('upload')
      // Don't reset hasExtractedData - keep the file uploaded
    }
  }

  const handlePladsnummerChange = (pladsnummer: string, customerName: string, invoiceNumber: string, paidCapital: number, customerAddress: string) => {
    // Update invoice data when pladsnummer changes
    setInvoiceData(prevData => ({
      ...prevData,
      pladsnummer,
      customerName,
      invoiceNumber,
      paidCapital,
      customerAddress
    }))
  }

  const handleUploadStateChange = (newUploadState: UploadState, allGroups: Array<{ pladsnummer: string, totalAmount: number, pladsNavn?: string }>) => {
    setUploadState(newUploadState)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <Toaster position="top-right" />
      
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">DP</span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Din Parkering</h1>
            </div>
            <div className="text-sm text-gray-500">
              Fakturagenerator
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-center space-x-4">
            <div className={`flex items-center ${currentStep === 'upload' ? 'text-primary-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                currentStep === 'upload' ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-600'
              }`}>
                1
              </div>
              <span className="ml-2 font-medium">Upload Excel</span>
            </div>
            <div className="w-8 h-0.5 bg-gray-300"></div>
                         <div className={`flex items-center ${currentStep === 'form' || currentStep === 'preview' ? 'text-primary-600' : 'text-gray-400'}`}>
               <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                 currentStep === 'form' ? 'bg-primary-600 text-white' : currentStep === 'preview' ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-600'
               }`}>
                 2
               </div>
               <span className="ml-2 font-medium">Bekræft/Rediger</span>
             </div>
            <div className="w-8 h-0.5 bg-gray-300"></div>
            <div className={`flex items-center ${currentStep === 'preview' ? 'text-primary-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                currentStep === 'preview' ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-600'
              }`}>
                3
              </div>
              <span className="ml-2 font-medium">Generer</span>
            </div>
          </div>
        </div>

        {/* Step Content */}
        <div className="animate-fade-in">
          {currentStep === 'upload' && (
            <FileUpload
              onFileUpload={handleFileUpload}
              onContinue={handleContinue}
              onPladsnummerChange={handlePladsnummerChange}
              onUploadStateChange={handleUploadStateChange}
              hasExtractedData={hasExtractedData}
              initialUploadState={uploadState}
            />
          )}
          
          {currentStep === 'form' && (
            <InvoiceForm 
              invoiceData={invoiceData}
              onSubmit={handleFormSubmit}
              onBack={handleBack}
            />
          )}
          
          {currentStep === 'preview' && (
            <InvoicePreview 
              invoiceData={invoiceData}
              onGeneratePDF={handleGeneratePDF}
              onBack={handleBack}
            />
          )}
        </div>
      </main>
    </div>
  )
}

export default App
