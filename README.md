# Din Parkering - Invoice Generator

A modern, responsive web application for generating professional invoices from Excel files. Built with React, TypeScript, and Tailwind CSS.

## Features

- 🎯 **Modern UI/UX**: Clean, professional interface with smooth animations
- 📁 **Excel File Upload**: Drag-and-drop Excel file upload with validation
- 📝 **Dynamic Forms**: Comprehensive invoice form with customer details and line items
- 👀 **Live Preview**: Real-time invoice preview before PDF generation
- 📄 **PDF Generation**: Professional PDF invoices with company branding
- 📱 **Responsive Design**: Works perfectly on desktop, tablet, and mobile
- ⚡ **Fast Performance**: Built with Vite for lightning-fast development

## Tech Stack

- **Frontend**: React 18 + TypeScript
- **Styling**: Tailwind CSS
- **Build Tool**: Vite
- **File Upload**: React Dropzone
- **PDF Generation**: jsPDF + jsPDF-AutoTable
- **Icons**: Lucide React
- **Notifications**: React Hot Toast

## Getting Started

### Prerequisites

- Node.js 16+ 
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd dinParkeringFrontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:3000`

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint errors

## Usage

1. **Upload Excel File**: Drag and drop or click to upload your Excel file (.xlsx or .xls)
2. **Fill Invoice Details**: Enter customer information and invoice details
3. **Add Line Items**: Add, edit, or remove invoice line items
4. **Preview Invoice**: Review the invoice before generating PDF
5. **Generate PDF**: Download a professional PDF invoice

## Project Structure

```
src/
├── components/          # React components
│   ├── FileUpload.tsx   # Excel file upload component
│   ├── InvoiceForm.tsx  # Invoice form with customer details
│   └── InvoicePreview.tsx # Invoice preview component
├── utils/               # Utility functions
│   └── pdfGenerator.ts  # PDF generation logic
├── types.ts            # TypeScript type definitions
├── App.tsx             # Main application component
├── main.tsx            # Application entry point
└── index.css           # Global styles
```

## Features in Detail

### File Upload
- Drag-and-drop interface
- File type validation (.xlsx, .xls)
- Visual feedback for upload states
- Error handling for invalid files

### Invoice Form
- Customer information fields (name, email, address)
- Invoice details (number, issue date, due date)
- Dynamic line items with quantity and pricing
- Automatic calculation of totals and tax
- Form validation

### PDF Generation
- Professional invoice layout
- Company branding and details
- Line items table with proper formatting
- Totals calculation
- Payment terms and bank details
- Automatic file naming

## Customization

### Styling
The application uses Tailwind CSS for styling. You can customize colors, fonts, and other design elements in `tailwind.config.js`.

### Company Information
Update company details in:
- `src/utils/pdfGenerator.ts` - PDF header information
- `src/components/InvoicePreview.tsx` - Preview display

### Tax Rate
Modify the tax rate in `src/components/InvoiceForm.tsx` (currently set to 25%).

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support or questions, please contact the development team.
