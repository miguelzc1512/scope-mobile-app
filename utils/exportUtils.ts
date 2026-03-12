import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useAppStore } from '../store/appStore';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { Alert } from 'react-native';
// @ts-ignore - Local library
const XLSX = require('./xlsx.js');

/**
 * Utility to export application data to a real Excel (.xlsx) file using SheetJS
 */
export const exportDataToExcel = async () => {
  try {
    const state = useAppStore.getState();
    const { incomes, commitments, groups, user } = state;

    // Get clean username for filename
    const rawName = user?.displayName || user?.email?.split('@')[0] || 'usuario';
    const userName = rawName.replace(/[^a-z0-9]/gi, '_').toLowerCase();

    // 1. Create a new Workbook
    const wb = XLSX.utils.book_new();

    // --- Format definitions ---
    const FMT_CURRENCY = '$#,##0.00';
    
    // 2. Prepare "Resumen Ejecutivo" Sheet
    const totalIncomes = incomes.reduce((sum, inc) => sum + (inc.amount || 0), 0);
    const totalCommitments = commitments.reduce((sum, comm) => sum + (comm.monthlyAmount || 0), 0);
    
    // Monthly stats
    const monthlySummary: Record<string, number> = {};
    groups.forEach(group => {
      group.expenses?.forEach(expense => {
        const monthKey = format(expense.date ? new Date(expense.date) : new Date(), 'MMMM yyyy', { locale: es });
        monthlySummary[monthKey] = (monthlySummary[monthKey] || 0) + (expense.totalPaid || 0);
      });
    });

    const summaryData = [
      ['RESUMEN EJECUTIVO DE SCOPE', ''],
      ['Usuario:', rawName],
      ['Fecha de Exportación:', format(new Date(), 'dd/MM/yyyy HH:mm')],
      ['', ''],
      ['TABLA DE BALANCE MENSUAL', ''],
      ['Concepto', 'Monto'],
      ['(+) Ingresos Totales', totalIncomes],
      ['(-) Compromisos Totales (Suscripciones/Deudas)', totalCommitments],
      ['(=) Disponible para Gastos Variables', totalIncomes - totalCommitments],
      ['', ''],
      ['GASTOS POR MES', '']
    ];

    Object.entries(monthlySummary).forEach(([month, total]) => {
      summaryData.push([month, total]);
    });

    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    
    // Apply currency formatting to specific cells in Summary
    // We iterate over the cells that should be numbers
    const numRows = [7, 8, 9]; // Concepto Rows (1-indexed in our mind, 0-indexed in JS) -> 6, 7, 8
    numRows.forEach(row => {
      const cellRef = XLSX.utils.encode_cell({ r: row - 1, c: 1 });
      if (wsSummary[cellRef]) wsSummary[cellRef].z = FMT_CURRENCY;
    });

    // Apply currency to monthly totals (starting from row 12)
    for (let r = 11; r < summaryData.length; r++) {
      const cellRef = XLSX.utils.encode_cell({ r, c: 1 });
      if (wsSummary[cellRef]) wsSummary[cellRef].z = FMT_CURRENCY;
    }

    wsSummary['!cols'] = [{ wch: 45 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen');

    // 3. Prepare "Configuración Actual" Sheet
    const configData = [
      ['TIPO', 'NOMBRE', 'MONTO', 'DETALLE/FRECUENCIA', 'ESTADO'],
      ...incomes.map(inc => ['Ingreso', inc.name, inc.amount || 0, inc.frequency, 'Activo']),
      ...commitments.map(comm => [
        comm.type === 'debt' ? 'Deuda' : 'Suscripción',
        comm.name,
        comm.monthlyAmount || 0,
        comm.type === 'debt' ? `Falta: ${(comm.totalAmount || 0) - (comm.totalAmountPaid || 0)}` : 'Mensual',
        comm.active !== false ? 'Activo' : 'Inactivo'
      ])
    ];

    const wsConfig = XLSX.utils.aoa_to_sheet(configData);
    
    // Format "Monto" column (Column C / Index 2)
    for (let r = 1; r < configData.length; r++) {
      const cellRef = XLSX.utils.encode_cell({ r, c: 2 });
      if (wsConfig[cellRef]) wsConfig[cellRef].z = FMT_CURRENCY;
    }

    wsConfig['!cols'] = [{ wch: 15 }, { wch: 25 }, { wch: 15 }, { wch: 30 }, { wch: 12 }];
    wsConfig['!autofilter'] = { ref: `A1:E1` };
    wsConfig['!freeze'] = { xSplit: 0, ySplit: 1 };

    XLSX.utils.book_append_sheet(wb, wsConfig, 'Vijos y Suscripciones');

    // 4. Prepare Monthly Sheets (Expenses)
    const expensesByMonth: Record<string, any[]> = {};
    groups.forEach(group => {
      group.expenses?.forEach(expense => {
        const dateKey = format(expense.date ? new Date(expense.date) : new Date(), 'yyyy-MM');
        if (!expensesByMonth[dateKey]) expensesByMonth[dateKey] = [];
        expensesByMonth[dateKey].push({ ...expense, groupName: group.name });
      });
    });

    const months = Object.keys(expensesByMonth).sort().reverse();

    months.forEach(monthKey => {
      const monthDate = parseISO(`${monthKey}-01`);
      const sheetNameRaw = format(monthDate, 'MMMM yyyy', { locale: es }).replace(/^\w/, c => c.toUpperCase());
      const sheetName = sheetNameRaw.substring(0, 31);
      const monthExpenses = expensesByMonth[monthKey];
      const monthTotal = monthExpenses.reduce((sum, exp) => sum + (exp.totalPaid || 0), 0);

      const expenseData = [
        ['FECHA', 'GASTO', 'PAGADO POR', 'MONTO', 'GRUPO'],
        ...monthExpenses.map(exp => [
          format(new Date(exp.date), 'dd/MM/yyyy'),
          exp.name,
          exp.paidBy,
          exp.totalPaid || 0,
          exp.groupName
        ]),
        ['', '', 'TOTAL MENSUAL:', monthTotal, '']
      ];

      const wsMonth = XLSX.utils.aoa_to_sheet(expenseData);
      
      // Format "Monto" column (Column D / Index 3) + Total row
      for (let r = 1; r < expenseData.length; r++) {
        const cellRef = XLSX.utils.encode_cell({ r, c: 3 });
        if (wsMonth[cellRef]) wsMonth[cellRef].z = FMT_CURRENCY;
      }
      
      wsMonth['!cols'] = [{ wch: 12 }, { wch: 25 }, { wch: 15 }, { wch: 15 }, { wch: 20 }];
      wsMonth['!autofilter'] = { ref: `A1:E1` };
      wsMonth['!freeze'] = { xSplit: 0, ySplit: 1 };

      XLSX.utils.book_append_sheet(wb, wsMonth, sheetName);
    });

    // 5. Generate and Export
    if (!XLSX || !XLSX.write) throw new Error('Excel library error');

    const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx', compression: true });
    if (!FileSystem || !FileSystem.documentDirectory) throw new Error('FileSystem error');

    const fileName = `Scope_data_${userName}_${format(new Date(), 'dd-MM-yyyy_HHmm')}.xlsx`;
    const fileUri = FileSystem.documentDirectory + fileName;

    await FileSystem.writeAsStringAsync(fileUri, wbout, { encoding: FileSystem.EncodingType.Base64 });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        dialogTitle: 'Exportar mis datos de Scope',
        UTI: 'org.openxmlformats.spreadsheetml.sheet',
      });
    } else {
      Alert.alert('Error', 'No disponible.');
    }

  } catch (error) {
    console.error('Export Error:', error);
    Alert.alert('Error', 'Hubo un problema al exportar.');
  }
};

