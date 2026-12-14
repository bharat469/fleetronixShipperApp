import * as XLSX from 'xlsx';
import BlobUtil from 'react-native-blob-util';
import { Alert, Platform } from 'react-native';
import { DriverEarningsRecordViewModel } from '../types/loads/driverEarnings';

export interface ExportDriverExpenseOptions {
  fileName?: string;
  records: DriverEarningsRecordViewModel[];
}

/**
 * Generates and downloads/opens a real .xlsx file from Driver Expense records.
 */
export const exportDriverExpenseToExcel = async ({
  fileName = 'independent_driver_expense.xlsx',
  records = [],
}: ExportDriverExpenseOptions): Promise<string | null> => {
  try {
    if (!records || records.length === 0) {
      Alert.alert('Export Warning', 'No driver expense records available to export.');
      return null;
    }

    // 1. Prepare structured sheet rows matching the required columns
    const sheetData = records.map((r) => ({
      Driver: r.driverName,
      Mobile: r.mobile,
      Earning: r.earning,
      'Trip Number': r.tripNumber,
      'Load Number': r.loadNumber,
      Vehicle: r.vehicle,
      Route: r.route,
      'Completed At': r.formattedCompletedAt || r.completedAt,
    }));

    // 2. Generate XLSX Workbook & Worksheet
    const worksheet = XLSX.utils.json_to_sheet(sheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Driver Expenses');

    // 3. Write workbook as base64 string
    const base64Data = XLSX.write(workbook, {
      type: 'base64',
      bookType: 'xlsx',
    });

    // 4. Save to device storage via react-native-blob-util
    const sanitizedFileName = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;
    const targetDir =
      Platform.OS === 'android'
        ? BlobUtil.fs.dirs.DownloadDir || BlobUtil.fs.dirs.DocumentDir
        : BlobUtil.fs.dirs.DocumentDir;

    const filePath = `${targetDir}/${sanitizedFileName}`;

    await BlobUtil.fs.writeFile(filePath, base64Data, 'base64');

    // 5. Open / View the exported file
    if (Platform.OS === 'android') {
      try {
        await BlobUtil.android.actionViewIntent(
          filePath,
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
      } catch (intentError) {
        Alert.alert(
          'File Saved',
          `Driver expense file successfully saved to:\n${filePath}`
        );
      }
    } else {
      try {
        await BlobUtil.ios.openDocument(filePath);
      } catch (iosError) {
        Alert.alert(
          'File Saved',
          `Driver expense file successfully saved to Documents directory.`
        );
      }
    }

    return filePath;
  } catch (error: any) {
    console.error('[excelExport] Failed to export driver expenses:', error);
    Alert.alert(
      'Export Failed',
      error?.message || 'Unable to generate Excel file. Please try again.'
    );
    return null;
  }
};

export default exportDriverExpenseToExcel;
