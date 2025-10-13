import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { InvoiceData } from '../types'
import toast from 'react-hot-toast'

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
            // Create canvas to convert SVG to PNG
            const canvas = document.createElement('canvas')
            canvas.width = 200
            canvas.height = 100
            const ctx = canvas.getContext('2d')
            if (ctx) {
              ctx.drawImage(img, 0, 0, 200, 100)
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
    doc.text(`Faktura #: ${invoiceData.invoiceNumber}`, 135, detailsY)
    doc.text(`Kvartal: ${invoiceData.quarter}. kvartal`, 135, detailsY + 8)
    doc.text(`Udstedelsesdato: ${formatDate(invoiceData.issueDate)}`, 135, detailsY + 16)
    doc.text(`Forfaldsdato: ${formatDate(invoiceData.dueDate)}`, 135, detailsY + 24)

    // Customer Info
    const customerY = headerY + 25
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text(invoiceData.customerName, 20, customerY)
    doc.setFont('helvetica', 'normal')
    doc.text(invoiceData.customerEmail, 20, customerY + 8)

    // Handle multi-line address
    const addressLines = invoiceData.customerAddress.split('\n')
    addressLines.forEach((line, index) => {
      doc.text(line, 20, customerY + 16 + (index * 6))
    })

    // Line Items Table
    const tableY = customerY + 40 + (addressLines.length * 6)
    const tableData = invoiceData.items.map(item => [
      item.description,
      `${item.amount.toFixed(2)} kr`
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

    // Totals
    const finalY = (doc as any).lastAutoTable.finalY + 15

    doc.setFontSize(11)
    doc.setTextColor(107, 114, 128)
    doc.text('Subtotal:', 130, finalY)
    doc.setTextColor(17, 24, 39)
    doc.text(`${invoiceData.subtotal.toFixed(2)} kr`, 180, finalY, { align: 'right' })

    doc.setTextColor(107, 114, 128)
    doc.text('Moms (25%):', 130, finalY + 8)
    doc.setTextColor(17, 24, 39)
    doc.text(`${invoiceData.tax.toFixed(2)} kr`, 180, finalY + 8, { align: 'right' })

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.setTextColor(107, 114, 128)
    doc.text('Total:', 130, finalY + 20)
    doc.setTextColor(59, 130, 246)
    doc.text(`${invoiceData.total.toFixed(2)} kr`, 180, finalY + 20, { align: 'right' })

    // Bank Details section - "Modtagers bankoplysninger"
    const footerY = finalY + 40

    doc.setTextColor(107, 114, 128)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)

    doc.text('Modtagers bankoplysninger:', 20, footerY)
    doc.setFontSize(9)
    doc.text(`Kontonummer: ${invoiceData.bankDetails.accountNumber}`, 20, footerY + 7)
    doc.text(`Bank: ${invoiceData.bankDetails.bankName}`, 20, footerY + 14)
    doc.text(`IBAN: ${invoiceData.bankDetails.iban}`, 20, footerY + 21)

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
