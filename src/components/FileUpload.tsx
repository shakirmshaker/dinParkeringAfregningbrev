import React, { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, FileSpreadsheet, AlertCircle, Settings, Check } from 'lucide-react'
import toast from 'react-hot-toast'

interface FileUploadProps {
  onFileUpload: (file: File, additionalData: { paidCapital: number; percentageDeducted: number; dpCommission: number }) => void
  onContinue: () => void
  hasExtractedData: boolean
}

const FileUpload: React.FC<FileUploadProps> = ({ onFileUpload, onContinue, hasExtractedData }) => {
  const [paidCapital, setPaidCapital] = useState(0)
  const [percentageDeducted, setPercentageDeducted] = useState(0)
  const [dpCommission, setDpCommission] = useState(0)
  const [isPaidCapitalExtracted, setIsPaidCapitalExtracted] = useState(false)
  const [isFileUploaded, setIsFileUploaded] = useState(false)
  const [pladsnummer, setPladsnummer] = useState<string | null>(null)
  const [availablePladsnummerOptions, setAvailablePladsnummerOptions] = useState<Array<{ pladsnummer: string, totalAmount: number, pladsNavn?: string }>>([])
  const [selectedPladsnummer, setSelectedPladsnummer] = useState<string>('')

  // Calculate amounts step by step
  const deductedAmount = (paidCapital * percentageDeducted) / 100
  const amountAfterDeduction = paidCapital - deductedAmount
  const commissionAmount = (amountAfterDeduction * dpCommission) / 100
  const finalAmount = amountAfterDeduction - commissionAmount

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

          // Store all available pladsnummer options
          setAvailablePladsnummerOptions(allGroups)

          // Update the paid capital with extracted value and mark as extracted
          if (extractedData.paidCapital && extractedData.paidCapital > 0) {
            setPaidCapital(extractedData.paidCapital)
            setIsPaidCapitalExtracted(true)

            // Remove the extracted highlight after 3 seconds
            setTimeout(() => {
              setIsPaidCapitalExtracted(false)
            }, 3000)
          }

          // Store the pladsnummer and set it as selected
          if (extractedData.pladsnummer) {
            setPladsnummer(extractedData.pladsnummer)
            setSelectedPladsnummer(extractedData.pladsnummer)
          }

          onFileUpload(file, { paidCapital: extractedData.paidCapital || paidCapital, percentageDeducted, dpCommission })
          setIsFileUploaded(true)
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

      {/* Pladsnummer Selection Dropdown */}
      {availablePladsnummerOptions.length > 0 && (
        <div className="mt-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Vælg Pladsnummer
          </label>
          <select
            value={selectedPladsnummer}
            onChange={(e) => {
              const selected = e.target.value
              setSelectedPladsnummer(selected)

              // Find the selected group and update paid capital
              const selectedGroup = availablePladsnummerOptions.find(g => g.pladsnummer === selected)
              if (selectedGroup) {
                const newPaidCapital = selectedGroup.totalAmount
                setPaidCapital(newPaidCapital)
                setPladsnummer(selected)
                setIsPaidCapitalExtracted(true)

                // Remove highlight after 3 seconds
                setTimeout(() => {
                  setIsPaidCapitalExtracted(false)
                }, 3000)
              }
            }}
            className="input-field w-full"
          >
            {availablePladsnummerOptions.map((group) => (
              <option key={group.pladsnummer} value={group.pladsnummer}>
                {group.pladsnummer} - {group.pladsNavn || 'Ingen navn'} (Beløb: {group.totalAmount.toFixed(2)})
              </option>
            ))}
          </select>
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
              onChange={(e) => setPaidCapital(Number(e.target.value))}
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
              onChange={(e) => setPercentageDeducted(Number(e.target.value))}
              className="input-field"
              placeholder="0"
              max="100"
              step="0.01"
            />
            <p className="text-xs text-gray-600 mt-1">
              Fratrukket beløb: <span className="font-semibold">{deductedAmount.toFixed(2)}</span>
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              DP kommision
            </label>
            <input
              type="number"
              value={dpCommission}
              onChange={(e) => setDpCommission(Number(e.target.value))}
              className="input-field"
              placeholder="0"
              max="100"
              step="0.01"
            />
            <p className="text-xs text-gray-600 mt-1">
              Kommision beløb: <span className="font-semibold">{commissionAmount.toFixed(2)}</span>
            </p>
          </div>
        </div>

        {/* Display final amount after deductions */}
        {paidCapital > 0 && (
          <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-blue-900">Endeligt beløb:</span>
              <span className="text-lg font-bold text-blue-900">{finalAmount.toFixed(2)} kr</span>
            </div>
            <div className="mt-2 text-xs text-blue-700">
              {paidCapital.toFixed(2)} - {deductedAmount.toFixed(2)} - {commissionAmount.toFixed(2)} = {finalAmount.toFixed(2)}
            </div>
          </div>
        )}
      </div>

      {/* Continue Button */}
      <div className="mt-6 flex justify-center">
        <button
          onClick={onContinue}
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
