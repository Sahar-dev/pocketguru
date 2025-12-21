import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import * as RNHTMLtoPDF from 'react-native-html-to-pdf';
import { Expense } from '@/models/finance';
import { BudgetRepository, ExpenseRepository, IncomeRepository, SavingsRepository } from '@/storage/repositories';

export const exportExpensesToCsv = async (expenses: Expense[]) => {
  const header = 'Date,Category,Merchant,Amount,Notes\n';
  const rows = expenses
    .map(exp => `${exp.occurredAt},${exp.categoryId},${exp.merchant},${exp.amount},${exp.notes ?? ''}`)
    .join('\n');
  const path = `${RNFS.DocumentDirectoryPath}/expenses.csv`;
  await RNFS.writeFile(path, header + rows, 'utf8');
  await Share.open({ url: 'file://' + path });
};

export const exportExpensesToPdf = async (expenses: Expense[]) => {
  const html = `
    <h1>Expenses</h1>
    <table>
      <thead><tr><th>Date</th><th>Category</th><th>Merchant</th><th>Amount</th></tr></thead>
      <tbody>
        ${expenses
          .map(
            exp =>
              `<tr><td>${exp.occurredAt}</td><td>${exp.categoryId}</td><td>${exp.merchant}</td><td>$${exp.amount.toFixed(
                2
              )}</td></tr>`
          )
          .join('')}
      </tbody>
    </table>`;
  const pdf = await RNHTMLtoPDF.generatePDF({ html, fileName: 'expenses', base64: false });
  if (pdf.filePath) {
    await Share.open({ url: pdf.filePath });
  }
};

export const exportFinanceSnapshot = async () => {
  const [budgets, expenses, incomes, savings] = await Promise.all([
    BudgetRepository.list(),
    ExpenseRepository.list(1000),
    IncomeRepository.list(),
    SavingsRepository.list()
  ]);
  const payload = {
    exportedAt: new Date().toISOString(),
    budgets,
    expenses,
    incomes,
    savings
  };
  const path = `${RNFS.DocumentDirectoryPath}/finance-snapshot-${Date.now()}.json`;
  await RNFS.writeFile(path, JSON.stringify(payload, null, 2), 'utf8');
  await Share.open({ url: 'file://' + path });
};
