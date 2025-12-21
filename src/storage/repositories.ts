import { executeSql } from './database';
import { Budget, Expense, SavingsBucket, PortfolioHolding, GoldAlert, IncomeSource, GoldWatchZone } from '@/models/finance';

const rowsToArray = <T>(rows: any): T[] => {
  const list: T[] = [];
  for (let i = 0; i < rows.length; i += 1) list.push(rows.item(i));
  return list;
};

export const BudgetRepository = {
  async list(): Promise<Budget[]> {
    const result = await executeSql<any>('SELECT * FROM budgets ORDER BY created_at ASC');
    return rowsToArray<any>(result.rows).map(row => ({
      id: row.id,
      categoryId: row.category_id,
      cadence: row.cadence,
      limit: row.limit,
      spent: row.spent,
      rolloverEnabled: !!row.rollover_enabled,
      rolloverAmount: row.rollover_amount,
      periodStart: row.period_start,
      periodEnd: row.period_end,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
  },
  async upsert(budget: Budget) {
    await executeSql(
      `INSERT OR REPLACE INTO budgets 
      (id, category_id, cadence, "limit", spent, rollover_enabled, rollover_amount, period_start, period_end, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [
        budget.id,
        budget.categoryId,
        budget.cadence,
        budget.limit,
        budget.spent,
        budget.rolloverEnabled ? 1 : 0,
        budget.rolloverAmount,
        budget.periodStart,
        budget.periodEnd,
        budget.createdAt,
        new Date().toISOString()
      ]
    );
  },
  async allocateSpend(budgetId: string, delta: number) {
    await executeSql(`UPDATE budgets SET spent = spent + ?, updated_at = ? WHERE id = ?`, [
      delta,
      new Date().toISOString(),
      budgetId
    ]);
  }
};

export const ExpenseRepository = {
  async list(limit = 100): Promise<Expense[]> {
    const result = await executeSql<any>('SELECT * FROM expenses ORDER BY occurred_at DESC LIMIT ?', [
      limit
    ]);
    return rowsToArray<any>(result.rows).map(row => ({
      id: row.id,
      categoryId: row.category_id,
      amount: row.amount,
      merchant: row.merchant,
      notes: row.notes ?? undefined,
      occurredAt: row.occurred_at,
      location:
        row.latitude && row.longitude
          ? { latitude: row.latitude, longitude: row.longitude, placeName: row.place_name ?? undefined }
          : undefined,
      receiptUri: row.receipt_uri ?? undefined,
      ocrText: row.ocr_text ?? undefined,
      isRecurring: !!row.is_recurring,
      recurrenceRule: row.recurrence_rule ? JSON.parse(row.recurrence_rule) : undefined,
      createdAt: row.created_at
    }));
  },
  async create(expense: Expense) {
    await executeSql(
      `INSERT INTO expenses (id, category_id, amount, merchant, notes, occurred_at, latitude, longitude, place_name, receipt_uri, ocr_text, is_recurring, recurrence_rule, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        expense.id,
        expense.categoryId,
        expense.amount,
        expense.merchant,
        expense.notes ?? null,
        expense.occurredAt,
        expense.location?.latitude ?? null,
        expense.location?.longitude ?? null,
        expense.location?.placeName ?? null,
        expense.receiptUri ?? null,
        expense.ocrText ?? null,
        expense.isRecurring ? 1 : 0,
        expense.recurrenceRule ? JSON.stringify(expense.recurrenceRule) : null,
        expense.createdAt
      ]
    );
  }
};

export const SavingsRepository = {
  async list(): Promise<SavingsBucket[]> {
    const result = await executeSql<any>('SELECT * FROM savings_buckets ORDER BY target_amount DESC');
    return rowsToArray<any>(result.rows).map(bucket => ({
      id: bucket.id,
      name: bucket.name,
      targetAmount: bucket.target_amount,
      currentAmount: bucket.current_amount,
      dueDate: bucket.due_date ?? undefined,
      milestonePercents: bucket.milestone_percents ? JSON.parse(bucket.milestone_percents) : [25, 50, 75, 100]
    }));
  },
  async update(bucket: SavingsBucket) {
    await executeSql(
      `INSERT OR REPLACE INTO savings_buckets (id, name, target_amount, current_amount, due_date, milestone_percents)
       VALUES (?,?,?,?,?,?)`,
      [
        bucket.id,
        bucket.name,
        bucket.targetAmount,
        bucket.currentAmount,
        bucket.dueDate ?? null,
        JSON.stringify(bucket.milestonePercents)
      ]
    );
  }
};

export const PortfolioRepository = {
  async list(): Promise<PortfolioHolding[]> {
    const result = await executeSql<any>('SELECT * FROM portfolio_holdings');
    return rowsToArray<any>(result.rows).map(row => ({
      id: row.id,
      symbol: row.symbol,
      assetType: row.asset_type,
      quantity: row.quantity,
      costBasis: row.cost_basis,
      currentPrice: row.current_price,
      goalAllocation: row.goal_allocation
    }));
  },
  async upsert(holding: PortfolioHolding) {
    await executeSql(
      `INSERT OR REPLACE INTO portfolio_holdings (id, symbol, asset_type, quantity, cost_basis, current_price, goal_allocation)
       VALUES (?,?,?,?,?,?,?)`,
      [
        holding.id,
        holding.symbol,
        holding.assetType,
        holding.quantity,
        holding.costBasis,
        holding.currentPrice,
        holding.goalAllocation
      ]
    );
  }
};

export const AlertRepository = {
  async list(): Promise<GoldAlert[]> {
    const result = await executeSql<any>('SELECT * FROM gold_alerts WHERE is_active = 1');
    return rowsToArray<any>(result.rows).map(row => ({
      id: row.id,
      type: row.type,
      thresholdPercent: row.threshold_percent ?? undefined,
      thresholdPrice: row.threshold_price ?? undefined,
      averageWindowDays: row.average_window_days ?? undefined,
      purchasePrice: row.purchase_price ?? undefined,
      isActive: !!row.is_active,
      lastTriggeredAt: row.last_triggered_at ?? undefined
    }));
  },
  async upsert(alert: GoldAlert) {
    await executeSql(
      `INSERT OR REPLACE INTO gold_alerts (id, type, threshold_percent, threshold_price, average_window_days, purchase_price, is_active, last_triggered_at)
       VALUES (?,?,?,?,?,?,?,?)`,
      [
        alert.id,
        alert.type,
        alert.thresholdPercent ?? null,
        alert.thresholdPrice ?? null,
        alert.averageWindowDays ?? null,
        alert.purchasePrice ?? null,
        alert.isActive ? 1 : 0,
        alert.lastTriggeredAt ?? null
      ]
    );
  }
};

export const IncomeRepository = {
  async list(): Promise<IncomeSource[]> {
    const result = await executeSql<any>('SELECT * FROM income_sources ORDER BY created_at DESC');
    return rowsToArray<any>(result.rows).map(row => ({
      id: row.id,
      name: row.name,
      type: row.type,
      amount: row.amount,
      cadence: row.cadence,
      lastPaidAt: row.last_paid_at ?? undefined,
      notes: row.notes ?? undefined,
      createdAt: row.created_at
    }));
  },
  async upsert(source: IncomeSource) {
    await executeSql(
      `INSERT OR REPLACE INTO income_sources (id, name, type, amount, cadence, last_paid_at, notes, created_at)
       VALUES (?,?,?,?,?,?,?,?)`,
      [source.id, source.name, source.type, source.amount, source.cadence, source.lastPaidAt ?? null, source.notes ?? null, source.createdAt]
    );
  },
  async remove(id: string) {
    await executeSql('DELETE FROM income_sources WHERE id = ?', [id]);
  }
};

export const GoldWatchRepository = {
  async list(): Promise<GoldWatchZone[]> {
    const result = await executeSql<any>('SELECT * FROM gold_watch_zones ORDER BY created_at DESC');
    return rowsToArray<any>(result.rows).map(row => ({
      id: row.id,
      label: row.label,
      direction: row.direction,
      thresholdPrice: row.threshold_price,
      notes: row.notes ?? undefined,
      createdAt: row.created_at
    }));
  },
  async upsert(zone: GoldWatchZone) {
    await executeSql(
      `INSERT OR REPLACE INTO gold_watch_zones (id, label, direction, threshold_price, notes, created_at)
       VALUES (?,?,?,?,?,?)`,
      [zone.id, zone.label, zone.direction, zone.thresholdPrice, zone.notes ?? null, zone.createdAt]
    );
  },
  async remove(id: string) {
    await executeSql('DELETE FROM gold_watch_zones WHERE id = ?', [id]);
  }
};
