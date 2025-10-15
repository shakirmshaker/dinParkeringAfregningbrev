import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { InvoiceData } from '../types'
import toast from 'react-hot-toast'
import { formatDanishCurrency, formatDanishNumber, formatDanishPercentage } from './formatNumber'

export const generateInvoicePDF = async (invoiceData: InvoiceData): Promise<void> => {
  try {
    const doc = new jsPDF()

    // Set font
    doc.setFont('helvetica')

    // Add Din Parkering SVG logo
    try {
      const response = await fetch('/dinParkering.svg')
      const svgText = await response.text()
      // Convert SVG to data URL
      const svgBlob = new Blob([svgText], { type: 'image/svg+xml' })
      const url = URL.createObjectURL(svgBlob)
      const img = new Image()

      await new Promise<void>((resolve, reject) => {
        img.onload = () => {
          try {
            // Create high-resolution canvas to convert SVG to PNG
            // Using 4x scale for crisp rendering
            const scale = 4
            const canvas = document.createElement('canvas')
            canvas.width = 200 * scale
            canvas.height = 100 * scale
            const ctx = canvas.getContext('2d')
            if (ctx) {
              // Enable image smoothing for better quality
              ctx.imageSmoothingEnabled = true
              ctx.imageSmoothingQuality = 'high'
              ctx.drawImage(img, 0, 0, 200 * scale, 100 * scale)
              const pngDataUrl = canvas.toDataURL('image/png')
              doc.addImage(pngDataUrl, 'PNG', 20, 15, 60, 20)
            }
            URL.revokeObjectURL(url)
            resolve()
          } catch (error) {
            console.error('Error converting SVG to PNG:', error)
            URL.revokeObjectURL(url)
            reject(error)
          }
        }
        img.onerror = reject
        img.src = url
      })
    } catch (error) {
      console.error('Error loading logo:', error)
      // Continue without logo if there's an error
    }

    // Company Header
    const headerY = 45

    // Invoice Title - moved to right side
    doc.setFontSize(24)
    doc.setTextColor(59, 130, 246)
    doc.text('Afregningsbrev', 135, headerY)

    // Invoice Details
    const detailsY = headerY + 12
    doc.setFontSize(11)
    doc.setTextColor(107, 114, 128)
    doc.text(`${invoiceData.invoiceNumber}`, 135, detailsY)
    doc.text(`Periode: ${invoiceData.quarter}. kvartal`, 135, detailsY + 8)
    doc.text(`Startdato: ${formatDate(invoiceData.issueDate)}`, 135, detailsY + 16)
    doc.text(`Slutdato: ${formatDate(invoiceData.dueDate)}`, 135, detailsY + 24)
    doc.text(`${invoiceData.customerEmail}`, 135, detailsY + 32)

    // Customer Info
    const customerY = headerY + 25
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text(invoiceData.customerName, 20, customerY)
    doc.setFont('helvetica', 'normal')

    // Handle multi-line address
    const addressLines = invoiceData.customerAddress.split('\n')
    addressLines.forEach((line, index) => {
      doc.text(line, 20, customerY + 16 + (index * 6))
    })

    // Line Items Table
    const tableY = customerY + 40 + (addressLines.length * 6)
    const tableData = invoiceData.items.map(item => [
      item.description,
      formatDanishCurrency(item.amount)
    ])

    autoTable(doc, {
      startY: tableY,
      head: [['Beskrivelse', 'Beløb']],
      body: tableData,
      theme: 'grid',
      headStyles: {
        fillColor: [59, 130, 246],
        textColor: 255,
        fontStyle: 'bold',
        fontSize: 11
      },
      styles: {
        fontSize: 11,
        cellPadding: 5
      },
      margin: { left: 20, right: 20 },
      tableWidth: 'auto',
      columnStyles: {
        0: { cellWidth: 120 },
        1: { halign: 'right', cellWidth: 50 }
      }
    })

    // Calculation Information Section
    const calcInfoY = (doc as any).lastAutoTable.finalY + 15

    // Draw individual boxes for each calculation field
    const boxY = calcInfoY
    const boxHeight = 22
    const boxWidth = 54
    const boxSpacing = 4

    // Align boxes with the table width (same left margin as table)
    const startX = 20  // Same as table left margin

    // Box 1: Inbetalt kapital
    doc.setFillColor(249, 250, 251)
    doc.setDrawColor(229, 231, 235)
    doc.setLineWidth(0.5)
    doc.roundedRect(startX, boxY, boxWidth, boxHeight, 2, 2, 'FD')
    doc.setFontSize(9)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(107, 114, 128)
    doc.text('Inbetalt kapital', startX + 3, boxY + 6)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(17, 24, 39)
    const displayedPaidCapital = invoiceData.paidCapital - (invoiceData.paidCapital * invoiceData.percentageDeducted / 100)
    doc.text(formatDanishCurrency(displayedPaidCapital, 0), startX + 3, boxY + 15)

    // Box 2: Samarbejdspartners andel
    const box2X = startX + boxWidth + boxSpacing
    doc.setFillColor(249, 250, 251)
    doc.setDrawColor(229, 231, 235)
    doc.setLineWidth(0.5)
    doc.roundedRect(box2X, boxY, boxWidth, boxHeight, 2, 2, 'FD')
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(107, 114, 128)
    doc.text('Samarbejdspartners andel', box2X + 3, boxY + 6)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(17, 24, 39)
    doc.text(formatDanishPercentage(100 - invoiceData.dpCommission), box2X + 3, boxY + 15)

    // Box 3: DP kommision
    const box3X = box2X + boxWidth + boxSpacing
    doc.setFillColor(249, 250, 251)
    doc.setDrawColor(229, 231, 235)
    doc.setLineWidth(0.5)
    doc.roundedRect(box3X, boxY, boxWidth, boxHeight, 2, 2, 'FD')
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(107, 114, 128)
    doc.text('DP kommision', box3X + 3, boxY + 6)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(17, 24, 39)
    doc.text(formatDanishPercentage(invoiceData.dpCommission), box3X + 3, boxY + 15)

    // Bank Details and Totals section - on the same row, centered
    const footerY = boxY + boxHeight + 35

    // Calculate center position for the footer row
    const footerLeftMargin = 30
    const footerRightMargin = 30

    // Bank Details on the left
    doc.setTextColor(107, 114, 128)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)

    doc.text('Modtagers bankoplysninger:', footerLeftMargin, footerY)
    doc.setFontSize(9)
    doc.text(`Kontonummer: ${invoiceData.bankDetails.accountNumber}`, footerLeftMargin, footerY + 7)
    doc.text(`Bank: ${invoiceData.bankDetails.bankName}`, footerLeftMargin, footerY + 14)
    doc.text(`IBAN: ${invoiceData.bankDetails.iban}`, footerLeftMargin, footerY + 21)

    // Totals on the right - same row as bank details
    const totalsRightX = 210 - footerRightMargin
    const totalsLabelX = totalsRightX - 50

    doc.setFontSize(11)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(107, 114, 128)
    doc.text('Subtotal:', totalsLabelX, footerY)
    doc.setTextColor(17, 24, 39)
    doc.text(formatDanishCurrency(invoiceData.subtotal), totalsRightX, footerY, { align: 'right' })

    doc.setTextColor(107, 114, 128)
    doc.text('Moms (25%):', totalsLabelX, footerY + 8)
    doc.setTextColor(17, 24, 39)
    doc.text(formatDanishCurrency(invoiceData.tax), totalsRightX, footerY + 8, { align: 'right' })

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.setTextColor(107, 114, 128)
    doc.text('Total:', totalsLabelX, footerY + 20)
    doc.setTextColor(59, 130, 246)
    doc.text(formatDanishCurrency(invoiceData.total), totalsRightX, footerY + 20, { align: 'right' })

    // Payment note under Total
    doc.setFont('helvetica', 'italic')
    doc.setFontSize(9)
    doc.setTextColor(107, 114, 128)
    doc.text('Beløb udbetales til samarbejdspartner', totalsRightX, footerY + 28, { align: 'right' })

    // Save the PDF
    const fileName = `faktura-${invoiceData.invoiceNumber}-${new Date().toISOString().split('T')[0]}.pdf`
    doc.save(fileName)

    toast.success('PDF-faktura genereret med succes!')
  } catch (error) {
    console.error('Error generating PDF:', error)
    toast.error('Kunne ikke generere PDF. Prøv venligst igen.')
    throw error
  }
}

const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('da-DK', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}
