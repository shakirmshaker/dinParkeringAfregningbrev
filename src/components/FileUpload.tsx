import React, { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, FileSpreadsheet, AlertCircle, Settings, Check, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'
import { formatDanishCurrency, formatDanishNumber } from '../utils/formatNumber'

export interface UploadState {
  paidCapital: number
  percentageDeducted: number
  dpCommission: number
  isFileUploaded: boolean
  availablePladsnummerOptions: Array<{ pladsnummer: string, totalAmount: number, pladsNavn?: string }>
  selectedPladsnummerList: string[]
  pladsnummer: string | null
}

interface FileUploadProps {
  onFileUpload: (file: File, additionalData: { paidCapital: number; percentageDeducted: number; dpCommission: number }) => void
  onContinue: (additionalData: { paidCapital: number; percentageDeducted: number; dpCommission: number }) => void
  onPladsnummerChange?: (pladsnummer: string, customerName: string, invoiceNumber: string, paidCapital: number, customerAddress: string) => void
  onUploadStateChange?: (uploadState: UploadState, allGroups: Array<{ pladsnummer: string, totalAmount: number, pladsNavn?: string }>) => void
  hasExtractedData: boolean
  initialUploadState?: UploadState
}

const FileUpload: React.FC<FileUploadProps> = ({
  onFileUpload,
  onContinue,
  onPladsnummerChange,
  onUploadStateChange,
  hasExtractedData,
  initialUploadState
}) => {
  const [paidCapital, setPaidCapital] = useState(initialUploadState?.paidCapital ?? 0)
  const [percentageDeducted, setPercentageDeducted] = useState(initialUploadState?.percentageDeducted ?? 0)
  const [dpCommission, setDpCommission] = useState(initialUploadState?.dpCommission ?? 0)
  const [isPaidCapitalExtracted, setIsPaidCapitalExtracted] = useState(false)
  const [isFileUploaded, setIsFileUploaded] = useState(initialUploadState?.isFileUploaded ?? false)
  const [pladsnummer, setPladsnummer] = useState<string | null>(initialUploadState?.pladsnummer ?? null)
  const [availablePladsnummerOptions, setAvailablePladsnummerOptions] = useState<Array<{ pladsnummer: string, totalAmount: number, pladsNavn?: string }>>(initialUploadState?.availablePladsnummerOptions ?? [])
  const [selectedPladsnummerList, setSelectedPladsnummerList] = useState<string[]>(initialUploadState?.selectedPladsnummerList ?? [])
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

  // Calculate amounts step by step
  const deductedAmount = (paidCapital * percentageDeducted) / 100
  const amountAfterDeduction = paidCapital - deductedAmount
  const commissionAmount = (amountAfterDeduction * dpCommission) / 100
  const finalAmount = amountAfterDeduction - commissionAmount

  // Handler for toggling pladsnummer selection
  const handlePladsnummerToggle = (pladsnummerValue: string) => {
    let newSelectedList: string[]

    if (selectedPladsnummerList.includes(pladsnummerValue)) {
      // Remove from selection
      newSelectedList = selectedPladsnummerList.filter(p => p !== pladsnummerValue)
    } else {
      // Add to selection
      newSelectedList = [...selectedPladsnummerList, pladsnummerValue]
    }

    setSelectedPladsnummerList(newSelectedList)

    // Calculate sum of all selected amounts and collect addresses
    let totalSum = 0
    const addresses: string[] = []

    newSelectedList.forEach(pladsnr => {
      const group = availablePladsnummerOptions.find(g => g.pladsnummer === pladsnr)
      if (group) {
        totalSum += group.totalAmount
        if (group.pladsNavn) {
          addresses.push(group.pladsNavn)
        }
      }
    })

    // Update paid capital with the sum
    setPaidCapital(totalSum)

    // Update pladsnummer display (join all selected)
    const pladsnummerDisplay = newSelectedList.join(', ')
    setPladsnummer(pladsnummerDisplay)

    // Generate customer name, invoice number, and address based on selected pladsnummer
    const customerName = `Kunde nr: ${pladsnummerDisplay}`
    const invoiceNumber = `AFR-2025-${pladsnummerDisplay.replace(', ', '-')}`
    const customerAddress = addresses.length > 0 ? addresses.join('\n') : `Pladsnummer ${pladsnummerDisplay}`

    // Notify parent component about the change
    if (onPladsnummerChange) {
      onPladsnummerChange(pladsnummerDisplay, customerName, invoiceNumber, totalSum, customerAddress)
    }

    // Save upload state to parent
    if (onUploadStateChange) {
      onUploadStateChange({
        paidCapital: totalSum,
        percentageDeducted,
        dpCommission,
        isFileUploaded,
        availablePladsnummerOptions,
        selectedPladsnummerList: newSelectedList,
        pladsnummer: pladsnummerDisplay
      }, availablePladsnummerOptions)
    }

    // Show extraction highlight
    setIsPaidCapitalExtracted(true)
    setTimeout(() => {
      setIsPaidCapitalExtracted(false)
    }, 3000)
  }

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (file) {
      // Check if it's an Excel or CSV file
      const isExcel = file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
                     file.type === 'application/vnd.ms-excel' ||
                     file.name.endsWith('.xlsx') ||
                     file.name.endsWith('.xls')

      const isCSV = file.type === 'text/csv' || file.name.endsWith('.csv')

      if (isExcel || isCSV) {
        try {
          // Import the parseExcelFile function (works for both Excel and CSV)
          const { parseExcelFile } = await import('../utils/excelParser')

          // Parse the file to extract data
          const { extractedData, allGroups } = await parseExcelFile(file)

          // Store all available pladsnummer options, sorted numerically
          const sortedGroups = [...allGroups].sort((a, b) => {
            // Try to parse as pure numbers first
            const numA = parseInt(a.pladsnummer, 10)
            const numB = parseInt(b.pladsnummer, 10)

            // If both are valid numbers, compare numerically
            if (!isNaN(numA) && !isNaN(numB)) {
              return numA - numB
            }

            // Otherwise fall back to string comparison
            return a.pladsnummer.localeCompare(b.pladsnummer, undefined, { numeric: true })
          })
          setAvailablePladsnummerOptions(sortedGroups)

          // Don't auto-select pladsnummer - user must choose manually
          // Only set if extracted data has paidCapital but no pladsnummer
          if (extractedData.paidCapital && extractedData.paidCapital > 0 && !extractedData.pladsnummer) {
            setPaidCapital(extractedData.paidCapital)
            setIsPaidCapitalExtracted(true)

            // Remove the extracted highlight after 3 seconds
            setTimeout(() => {
              setIsPaidCapitalExtracted(false)
            }, 3000)
          }

          onFileUpload(file, { paidCapital: extractedData.paidCapital || paidCapital, percentageDeducted, dpCommission })
          setIsFileUploaded(true)

          // Save upload state to parent
          if (onUploadStateChange) {
            onUploadStateChange({
              paidCapital: extractedData.paidCapital || paidCapital,
              percentageDeducted,
              dpCommission,
              isFileUploaded: true,
              availablePladsnummerOptions: sortedGroups,
              selectedPladsnummerList: [],
              pladsnummer: null
            }, sortedGroups)
          }

          const fileType = isCSV ? 'CSV' : 'Excel'
          toast.success(`${fileType} file uploaded successfully! Data extracted and ready for review.`)
        } catch (error) {
          console.error('Error parsing file:', error)
          onFileUpload(file, { paidCapital, percentageDeducted, dpCommission })
          setIsFileUploaded(true)
          toast.error(`Error parsing file: ${error instanceof Error ? error.message : 'Unknown error'}`)
        }
      } else {
        toast.error('Please upload a valid Excel (.xlsx, .xls) or CSV (.csv) file')
      }
    }
  }, [onFileUpload, paidCapital, percentageDeducted, dpCommission])

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
      'text/csv': ['.csv']
    },
    multiple: false
  })

  return (
    <div className="card max-w-2xl mx-auto">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Upload Data-fil</h2>
        <p className="text-gray-600">Upload din parkeringsdata (Excel eller CSV) for at generere en faktura</p>
      </div>

      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors duration-200 ${
          isDragActive
            ? 'border-primary-400 bg-primary-50'
            : isDragReject
            ? 'border-red-400 bg-red-50'
            : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
        }`}
      >
        <input {...getInputProps()} />
        
        <div className="flex flex-col items-center space-y-4">
          {isDragReject ? (
            <AlertCircle className="w-12 h-12 text-red-500" />
          ) : (
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
              {isDragActive ? (
                <Upload className="w-8 h-8 text-primary-600" />
              ) : isFileUploaded ? (
                <Check className="w-8 h-8 text-green-600" />
              ) : (
                <FileSpreadsheet className="w-8 h-8 text-primary-600" />
              )}
            </div>
          )}
          
          <div>
            {isDragActive ? (
              <p className="text-lg font-medium text-primary-600">Slip Excel-filen her</p>
            ) : isDragReject ? (
              <p className="text-lg font-medium text-red-600">Ugyldig filtype</p>
            ) : isFileUploaded ? (
              <div>
                <p className="text-lg font-medium text-green-600 mb-2">
                  Fil uploadet med succes!
                </p>
                <p className="text-gray-500">Klik for at uploade en anden fil</p>
              </div>
            ) : (
              <div>
                <p className="text-lg font-medium text-gray-900 mb-2">
                  Træk & slip din fil her
                </p>
                <p className="text-gray-500">eller klik for at browse</p>
              </div>
            )}
          </div>

          {!isDragActive && !isDragReject && (
            <p className="text-sm text-gray-400">
              Understøtter .xlsx, .xls og .csv filer
            </p>
          )}
        </div>
      </div>

      {/* Pladsnummer Multi-Selection Dropdown */}
      {availablePladsnummerOptions.length > 0 && (
        <div className="mt-6 relative">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Vælg Pladsnummer (vælg flere for at summere beløb)
          </label>

          {/* Dropdown Button */}
          <button
            type="button"
            onClick={() => {
              setIsDropdownOpen(!isDropdownOpen)
              if (!isDropdownOpen) {
                setSearchTerm('') // Clear search when opening
              }
            }}
            className="w-full flex items-center justify-between px-4 py-3 bg-white border border-gray-300 rounded-lg hover:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
          >
            <span className="text-gray-900">
              {selectedPladsnummerList.length === 0 ? (
                <span className="text-gray-500">Vælg pladsnummer...</span>
              ) : selectedPladsnummerList.length === 1 ? (
                <span>
                  {selectedPladsnummerList[0]}
                  {(() => {
                    const group = availablePladsnummerOptions.find(g => g.pladsnummer === selectedPladsnummerList[0])
                    return group?.pladsNavn ? ` - ${group.pladsNavn}` : ''
                  })()}
                </span>
              ) : (
                <span className="font-medium">
                  {selectedPladsnummerList.length} pladser valgt
                  <span className="text-gray-500 font-normal ml-2">
                    ({selectedPladsnummerList.join(', ')})
                  </span>
                </span>
              )}
            </span>
            <ChevronDown
              className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${
                isDropdownOpen ? 'transform rotate-180' : ''
              }`}
            />
          </button>

          {/* Dropdown Content */}
          {isDropdownOpen && (
            <div className="absolute z-10 w-full mt-2 bg-white border border-gray-300 rounded-lg shadow-lg">
              {/* Search Input */}
              <div className="p-2 border-b border-gray-200">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Søg pladsnummer..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>

              {/* Options List */}
              <div className="max-h-60 overflow-y-auto p-2">
                {availablePladsnummerOptions
                  .filter((group) => {
                    const search = searchTerm.toLowerCase()
                    return (
                      group.pladsnummer.toLowerCase().includes(search) ||
                      (group.pladsNavn && group.pladsNavn.toLowerCase().includes(search))
                    )
                  })
                  .map((group) => (
                    <label
                      key={group.pladsnummer}
                      className="flex items-center p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedPladsnummerList.includes(group.pladsnummer)}
                        onChange={() => handlePladsnummerToggle(group.pladsnummer)}
                        className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                      />
                      <span className="ml-3 flex-1">
                        <span className="font-medium text-gray-900">{group.pladsnummer}</span>
                        {group.pladsNavn && (
                          <span className="text-gray-600"> - {group.pladsNavn}</span>
                        )}
                        <span className="text-gray-500 ml-2">(Beløb: {formatDanishCurrency(group.totalAmount)})</span>
                      </span>
                    </label>
                  ))}
                {availablePladsnummerOptions.filter((group) => {
                  const search = searchTerm.toLowerCase()
                  return (
                    group.pladsnummer.toLowerCase().includes(search) ||
                    (group.pladsNavn && group.pladsNavn.toLowerCase().includes(search))
                  )
                }).length === 0 && (
                  <div className="p-3 text-center text-gray-500">
                    Ingen resultater fundet
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Selected Count Indicator */}
          {selectedPladsnummerList.length > 1 && (
            <p className="text-xs text-blue-600 mt-2 flex items-center">
              <span className="w-2 h-2 bg-blue-500 rounded-full mr-1"></span>
              {selectedPladsnummerList.length} pladser valgt - beløb summeret
            </p>
          )}
        </div>
      )}

      {/* Additional Fields */}
      <div className="mt-6">

        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Inbetalt kapital
            </label>
            <input
              type="number"
              value={paidCapital}
              onChange={(e) => {
                const newPaidCapital = Number(e.target.value)
                setPaidCapital(newPaidCapital)
                if (onUploadStateChange) {
                  onUploadStateChange({
                    paidCapital: newPaidCapital,
                    percentageDeducted,
                    dpCommission,
                    isFileUploaded,
                    availablePladsnummerOptions,
                    selectedPladsnummerList,
                    pladsnummer
                  }, availablePladsnummerOptions)
                }
              }}
              className={`input-field transition-all duration-300 ${
                isPaidCapitalExtracted
                  ? 'bg-green-50 border-green-300 hover:bg-green-100 hover:border-green-400 shadow-sm'
                  : ''
              }`}
              placeholder="0"
              step="1"
            />
            {isPaidCapitalExtracted && (
              <p className="text-xs text-green-600 mt-1 flex items-center">
                <span className="w-2 h-2 bg-green-500 rounded-full mr-1 animate-pulse"></span>
                Beløb udtrukket
              </p>
            )}
            {pladsnummer && (
              <p className="text-xs text-gray-600 mt-1">
                Pladsnummer: <span className="font-semibold">{pladsnummer}</span>
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Procent fratrukket
            </label>
            <input
              type="number"
              value={percentageDeducted}
              onChange={(e) => {
                const newPercentage = Number(e.target.value)
                setPercentageDeducted(newPercentage)
                if (onUploadStateChange) {
                  onUploadStateChange({
                    paidCapital,
                    percentageDeducted: newPercentage,
                    dpCommission,
                    isFileUploaded,
                    availablePladsnummerOptions,
                    selectedPladsnummerList,
                    pladsnummer
                  }, availablePladsnummerOptions)
                }
              }}
              className="input-field"
              placeholder="0"
              max="100"
              step="0.01"
            />
            <p className="text-xs text-gray-600 mt-1">
              Fratrukket beløb: <span className="font-semibold">{formatDanishNumber(deductedAmount)}</span>
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              DP kommision
            </label>
            <input
              type="number"
              value={dpCommission}
              onChange={(e) => {
                const newCommission = Number(e.target.value)
                setDpCommission(newCommission)
                if (onUploadStateChange) {
                  onUploadStateChange({
                    paidCapital,
                    percentageDeducted,
                    dpCommission: newCommission,
                    isFileUploaded,
                    availablePladsnummerOptions,
                    selectedPladsnummerList,
                    pladsnummer
                  }, availablePladsnummerOptions)
                }
              }}
              className="input-field"
              placeholder="0"
              max="100"
              step="0.01"
            />
            <p className="text-xs text-gray-600 mt-1">
              Kommision beløb: <span className="font-semibold">{formatDanishNumber(commissionAmount)}</span>
            </p>
          </div>
        </div>

        {/* Display final amount after deductions */}
        {paidCapital > 0 && (
          <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-blue-900">Endeligt beløb:</span>
              <span className="text-lg font-bold text-blue-900">{formatDanishCurrency(finalAmount)}</span>
            </div>
            <div className="mt-2 text-xs text-blue-700">
              {formatDanishNumber(paidCapital)} - {formatDanishNumber(deductedAmount)} - {formatDanishNumber(commissionAmount)} = {formatDanishNumber(finalAmount)}
            </div>
          </div>
        )}
      </div>

      {/* Continue Button */}
      <div className="mt-6 flex justify-center">
        <button
          onClick={() => onContinue({ paidCapital, percentageDeducted, dpCommission })}
          disabled={!hasExtractedData}
          className={`px-8 py-3 text-lg rounded-lg font-medium transition-all duration-200 ${
            hasExtractedData
              ? 'btn-primary hover:bg-primary-700 focus:ring-2 focus:ring-primary-500 focus:ring-offset-2'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          Fortsæt til Gennemgang & Redigering
        </button>
      </div>

      {/* <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <h3 className="font-medium text-blue-900 mb-2">What happens next?</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Your Excel file will be analyzed for parking data</li>
          <li>• Customer details and line items will be auto-filled</li>
          <li>• Review and edit the extracted information</li>
          <li>• Generate a professional PDF invoice</li>
        </ul>
      </div> */}
    </div>
  )
}

export default FileUpload
