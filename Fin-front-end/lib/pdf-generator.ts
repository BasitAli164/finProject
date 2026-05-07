import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { getHotelInfo } from '@/lib/hotel';

interface TableColumn {
  header: string;
  dataKey: string;
}

interface ChartDataPoint {
  [key: string]: string | number;
}

interface HotelInfo {
  name: string;
  address: string;
  phone: string;
  email: string;
  website?: string;
  logo?: string;
}

// Cache hotel info to avoid multiple API calls
let hotelInfoCache: HotelInfo | null = null;

// Function to get hotel info with caching
const getCachedHotelInfo = async (): Promise<HotelInfo> => {
  if (hotelInfoCache) {
    return hotelInfoCache;
  }
  
  try {
    const hotelInfo = await getHotelInfo();
    hotelInfoCache = hotelInfo as HotelInfo;
    return hotelInfoCache;
  } catch (error: unknown) {
    console.error('Failed to fetch hotel info:', error);
    // Return default values if API call fails
    return {
      name: 'Grand Hotel',
      address: 'BDA Building, Hammed Ghar',
      phone: '153456789',
      email: 'hotel@mail.com',
      website: 'hotel.com',
      logo: '/netbots.png' // Default logo path in public folder
    };
  }
};

// Function to get image dimensions
const getImageDimensions = async (url: string): Promise<{width: number, height: number}> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.width, height: img.height });
    };
    img.onerror = reject;
    img.src = url;
  });
};

// Function to convert image URL to base64
const getImageBase64 = async (url: string): Promise<string> => {
  try {
    // For public folder images, we need to use the full path
    const fullUrl = url.startsWith('http') ? url : `${window.location.origin}${url}`;
    
    const response = await fetch(fullUrl);
    const blob = await response.blob();
    
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error('Failed to convert image to base64:', error);
    throw error;
  }
};

// Function to add logo to PDF with auto width calculation
const addLogo = async (doc: jsPDF, logoUrl: string, x: number, y: number, maxWidth: number = 30, maxHeight: number = 30) => {
  try {
    let imageData: string;
    
    // Check if logoUrl is a data URL
    if (logoUrl.startsWith('data:image/')) {
      imageData = logoUrl;
    } 
    // Check if logoUrl is a URL that needs to be fetched
    else if (logoUrl.startsWith('http') || logoUrl.startsWith('/')) {
      imageData = await getImageBase64(logoUrl);
    }
    // Fallback to default logo in public folder
    else {
      imageData = await getImageBase64('/netbots.png');
    }
    
    // Get image dimensions to maintain aspect ratio
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = imageData;
    });
    
    const aspectRatio = img.width / img.height;
    
    // Calculate dimensions to fit within maxWidth and maxHeight while maintaining aspect ratio
    let width = maxWidth;
    let height = width / aspectRatio;
    
    if (height > maxHeight) {
      height = maxHeight;
      width = height * aspectRatio;
    }
    
    // Add the image to the PDF
    doc.addImage(imageData, 'PNG', x, y, width, height);
    
    return { width, height };
    
  } catch (error) {
    console.error('Failed to add logo:', error);
    // Fallback to text if logo fails
    doc.setFont("Arial", "bold");
    doc.setFontSize(16);
    doc.setTextColor(0);
    const text = hotelInfoCache?.name || 'Hotel';
    const textWidth = doc.getTextWidth(text);
    doc.text(text, x + (maxWidth/2) - (textWidth/2), y + (maxHeight/2), { 
      baseline: 'middle' 
    });
    
    return { width: maxWidth, height: maxHeight };
  }
};

const addHeader = async (doc: jsPDF, isFirstPage: boolean = true) => {
  const hotel = await getCachedHotelInfo();
  
  // Add logo with auto width calculation
  const logoX = 14;
  const logoY = 10;
  const maxLogoWidth = 30;
  const maxLogoHeight = 30;
  
  const logoDimensions = await addLogo(doc, hotel.logo || '/netbots.png', logoX, logoY, maxLogoWidth, maxLogoHeight);
  
  // Calculate vertical center position for text alignment with logo
  const textBaseY = logoY + (logoDimensions.height / 2);
  
  // Add contact info to the right of the logo, vertically centered
  doc.setFont("Arial", "normal");
  doc.setFontSize(12); // Footnotes size
  doc.setTextColor(80);
  
  // Build contact info string
  let contactInfo = `${hotel.address} | ${hotel.phone} | ${hotel.email}`;
  if (hotel.website) {
    contactInfo += ` | ${hotel.website}`;
  }
  
  const contactInfoX = logoX + logoDimensions.width + 10;
  
  // Check if contact info fits on the same line
  const availableWidth = doc.internal.pageSize.width - contactInfoX - 14;
  const contactInfoWidth = doc.getTextWidth(contactInfo);
  
  if (contactInfoWidth > availableWidth) {
    // If contact info is too long, move it to the next line
    // but keep it vertically aligned with the rest of the content
    doc.text(contactInfo, contactInfoX, textBaseY + 8);
  } else {
    // If it fits, keep it on the same line, vertically centered with logo
    doc.text(contactInfo, contactInfoX, textBaseY);
  }
  
  // Add separator line below the header content
  const lineY = Math.max(
    logoY + logoDimensions.height,
    textBaseY + 8 // Add some padding below the text
  ) + 5;
  
  doc.setDrawColor(200);
  doc.line(14, lineY, doc.internal.pageSize.width - 14, lineY);
  
  return lineY + 15; // Return the Y position after the header
};

const addFooter = (doc: jsPDF) => {
  const pageHeight = doc.internal.pageSize.height;
  const pageWidth = doc.internal.pageSize.width;
  
  doc.setDrawColor(200);
  doc.line(14, pageHeight - 20, pageWidth - 14, pageHeight - 20);
  
  doc.setFont("Arial", "normal");
  doc.setFontSize(8); // Captions/Table notes size
  doc.setTextColor(80);
  
  const centerX = pageWidth / 2;
  const footerText = 'Developed by Netbots  |  Website: https://netbots.io  |  Contact: +92 343 375 7372  |  Email: info@netbots.io';
  
  doc.text(footerText, centerX, pageHeight - 15, { 
    align: 'center',
    maxWidth: pageWidth - 28
  });
};

// Dynamic footer function that accepts custom content
const addDynamicFooter = (doc: jsPDF, footerContent?: string) => {
  const pageHeight = doc.internal.pageSize.height;
  const pageWidth = doc.internal.pageSize.width;
  
  doc.setDrawColor(200);
  doc.line(14, pageHeight - 20, pageWidth - 14, pageHeight - 20);
  
  doc.setFont("Arial", "normal");
  doc.setFontSize(8); // Captions/Table notes size
  doc.setTextColor(80);
  
  const centerX = pageWidth / 2;
  const footerText = footerContent || 'Developed by Netbots  |  Website: https://netbots.io  |  Contact: +92 343 375 7372  |  Email: info@netbots.io';
  
  doc.text(footerText, centerX, pageHeight - 15, { 
    align: 'center',
    maxWidth: pageWidth - 28
  });
};

const formatDateForPDF = (value: any): string => {
  if (!value) return '';
  
  if (value instanceof Date) {
    return format(value, 'MMM dd, yyyy');
  }
  
  if (typeof value === 'string') {
    try {
      const date = new Date(value);
      if (!isNaN(date.getTime())) {
        return format(date, 'MMM dd, yyyy');
      }
    } catch (e) {
      // If date parsing fails, return as is
    }
  }
  
  if (typeof value === 'number' && value > 1000000000000) {
    try {
      const date = new Date(value);
      return format(date, 'MMM dd, yyyy');
    } catch (e) {
      // If date parsing fails, return as is
    }
  }
  
  return value.toString();
};

const truncateText = (text: string, maxLength: number = 30): string => {
  if (!text) return '';
  const str = text.toString();
  if (str.length <= maxLength) return str;
  return str.substring(0, maxLength - 3) + '...';
};

const needsLandscape = (columns: TableColumn[], data: ChartDataPoint[]): boolean => {
  if (columns.length > 10) return true;
  
  const hasLongText = data.some(item => 
    Object.values(item).some(value => 
      value && value.toString().length > 50
    )
  );
  
  const mediumLengthColumns = columns.filter(col => {
    const maxContentLength = Math.max(
      col.header.length,
      ...data.map(item => {
        const value = item[col.dataKey];
        return value ? value.toString().length : 0;
      })
    );
    return maxContentLength > 20;
  });
  
  if (mediumLengthColumns.length > 4) return true;
  
  return hasLongText;
};

export const generatePDF = async (
  title: string,
  data: ChartDataPoint[],
  columns: TableColumn[],
  fileName: string,
  customFooter?: string
) => {
  const useLandscape = needsLandscape(columns, data);
  const doc = useLandscape ? new jsPDF('landscape') : new jsPDF();
  
  // Set Arial as default font
  doc.setFont("Arial");
  
  // Add header with hotel info and get the Y position after header
  const startY = await addHeader(doc);
  
  // Title/Heading 1: 16pt Bold
  doc.setFontSize(16);
  doc.setFont("Arial", "bold");
  doc.setTextColor(0);
  doc.text(title, 14, startY + 10);
  
  // Subheading: 12pt Normal
  doc.setFontSize(12);
  doc.setFont("Arial", "normal");
  doc.setTextColor(100);
  doc.text(
    `Generated on: ${format(new Date(), 'PPpp')}`,
    14,
    startY + 17
  );

  const pageWidth = doc.internal.pageSize.width;
  const availableWidth = pageWidth - 28;
  const minColumnWidth = useLandscape ? 25 : 20;
  const maxColumnWidth = useLandscape ? 80 : 60;
  
  // Calculate optimal column widths
  const columnWidths = columns.map(col => {
    const maxContentLength = Math.max(
      col.header.length,
      ...data.map(item => {
        const value = item[col.dataKey];
        return value ? value.toString().length : 0;
      })
    );
    
    // Calculate base width based on content
    let baseWidth = maxContentLength * (useLandscape ? 2.2 : 1.8);
    
    // Adjust for specific column types
    if (col.dataKey.toLowerCase().includes('date') || col.dataKey.toLowerCase().includes('month')) {
      baseWidth = Math.max(minColumnWidth, Math.min(maxColumnWidth, baseWidth * 1.2));
    } else if (col.dataKey.toLowerCase().includes('amount') || col.dataKey.toLowerCase().includes('value') || 
               col.dataKey.toLowerCase().includes('revenue') || col.dataKey.toLowerCase().includes('expenses') || 
               col.dataKey.toLowerCase().includes('profit')) {
      baseWidth = Math.max(minColumnWidth, Math.min(maxColumnWidth, baseWidth * 1.3));
    } else if (col.dataKey.toLowerCase().includes('description') || 
               col.dataKey.toLowerCase().includes('comment') || 
               col.dataKey.toLowerCase().includes('note')) {
      baseWidth = Math.max(minColumnWidth, Math.min(maxColumnWidth, baseWidth * 1.5));
    } else {
      baseWidth = Math.max(minColumnWidth, Math.min(maxColumnWidth, baseWidth));
    }
    
    return baseWidth;
  });
  
  const totalWidth = columnWidths.reduce((sum, width) => sum + width, 0);
  
  // Only scale down if necessary, but allow extra space if available
  if (totalWidth > availableWidth) {
    const scaleFactor = availableWidth / totalWidth;
    columnWidths.forEach((width, index) => {
      columnWidths[index] = Math.max(minColumnWidth, width * scaleFactor);
    });
  } else {
    // If there's extra space, distribute it proportionally
    const extraSpace = availableWidth - totalWidth;
    const extraPerColumn = extraSpace / columns.length;
    columnWidths.forEach((width, index) => {
      columnWidths[index] = width + extraPerColumn;
    });
  }

  autoTable(doc, {
    startY: startY + 25, // Start table after title and generation date
    head: [columns.map(col => col.header)],
    body: data.map(item => 
      columns.map(col => {
        const value = formatDateForPDF(item[col.dataKey]);
        // Only truncate if the column width is too narrow
        const colIndex = columns.findIndex(c => c.dataKey === col.dataKey);
        const estimatedCharsPerLine = Math.floor(columnWidths[colIndex] / (useLandscape ? 1.8 : 1.5));
        return truncateText(value, estimatedCharsPerLine * 2); // Allow 2 lines
      })
    ),
    columnStyles: columns.reduce((styles, col, index) => {
      styles[index] = {
        cellWidth: columnWidths[index],
        cellPadding: 3,
        overflow: 'linebreak',
        halign: 'center',
        valign: 'middle'
      };
      return styles;
    }, {} as any),
    styles: {
      font: "Arial",
      fontSize: useLandscape ? 9 : 10, // Body text: 10-12pt
      cellPadding: 3,
      overflow: 'linebreak',
      halign: 'center',
      valign: 'middle'
    },
    headStyles: {
      font: "Arial",
      fontSize: useLandscape ? 10 : 12, // Subheadings: 12-14pt
      fillColor: [71, 85, 105],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle'
    },
    alternateRowStyles: {
      fillColor: [241, 245, 249],
    },
    margin: { top: startY + 30, bottom: 35, left: 14, right: 14 },
    didDrawPage: function(data) {
      // Only add header for subsequent pages (not the first page)
      if (data.pageNumber > 1) {
        addHeader(doc, false);
      }
      
      // Use dynamic footer with custom content if provided
      addDynamicFooter(doc, customFooter);
    },
    didParseCell: function(data) {
      // Only apply special formatting for very long text
      if (data.cell.text && data.cell.text.length > 50) {
        data.cell.styles.fontSize = useLandscape ? 8 : 9; // Smaller font for long text
      }
    },
    pageBreak: 'auto',
    showFoot: 'lastPage'
  });

  doc.save(`${fileName}-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
};

export const convertChartDataToTable = (
  chartData: any[],
  metrics: string[]
): {
  columns: TableColumn[];
  data: ChartDataPoint[];
} => {
  const columns: TableColumn[] = metrics.map(metric => ({
    header: metric.charAt(0).toUpperCase() + metric.slice(1),
    dataKey: metric,
  }));

  return {
    columns,
    data: chartData,
  };
};