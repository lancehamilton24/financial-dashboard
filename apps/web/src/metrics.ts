import type { FinancialStatement, FinancialStatementType } from "@financial-dashboard/api-contracts/market-data";

export type Statements = Partial<Record<FinancialStatementType, FinancialStatement>>;
export type Period = "annualReports" | "quarterlyReports";
type Value = number | null | undefined;

function ratio(a: Value, b: Value) {
  return a != null && b != null && b > 0 && Number.isFinite(a / b) ? a / b : null;
}

function growth(current: Value, previous: Value) {
  const change = ratio(current, previous);
  return change == null ? null : change - 1;
}

function outflow(value: Value) {
  return value == null ? null : Math.abs(value);
}

export function calculateMetrics(cache: Statements, period: Period) {
  const annual = period === "annualReports";
  const income = cache["income-statement"]?.[period] ?? [];
  const balance = cache["balance-sheet"]?.[period] ?? [];
  const cash = cache["cash-flow"]?.[period] ?? [];
  const dates = [...new Set([...income, ...balance, ...cash].map(r => r.fiscalDateEnding))].sort().reverse();
  const rows = dates.map(date => {
    const atDate = (reports: typeof income) => reports.find(r => r.fiscalDateEnding === date);
    const i = atDate(income), b = atDate(balance), c = atDate(cash);
    const currency = (i ?? b ?? c)?.reportedCurrency;
    const values = (report: typeof i) => currency && report?.reportedCurrency === currency ? report.values : {};
    const inc = values(i), bs = values(b), cf = values(c);
    const capex = outflow(cf.capitalExpenditures);
    const operating = cf.operatingCashflow;
    const free = operating != null && capex != null ? operating - capex : null;
    return {date, currency, inc, bs, operating, capex, free};
  });
  return rows.slice(0, annual ? 10 : 5).map((row, index) => {
    const {date, currency, inc, bs, operating, capex, free} = row;
    const daysBefore = (other: typeof row) => (Date.parse(date) - Date.parse(other.date)) / 86400000;
    // Allow fiscal calendars with 52 or 53 weeks.
    const prior = rows.find(r => r.currency === currency && Math.abs(daysBefore(r) - 365) <= 10);
    const quarters = rows.slice(index, index + 4);
    const earnings = annual ? inc.netIncome :
      quarters.length === 4 && quarters.every((r, j) =>
        r.currency === currency && r.inc.netIncome != null && Math.abs(daysBefore(r) - j * 91) <= 12
      ) ? quarters.reduce((sum, r) => sum + r.inc.netIncome!, 0) : null;
    return {date, currency, values: {
      gross: ratio(inc.grossProfit, inc.totalRevenue),
      sga: ratio(inc.sellingGeneralAndAdministrative, inc.grossProfit),
      interest: ratio(outflow(inc.interestExpense), inc.operatingIncome),
      net: ratio(inc.netIncome, inc.totalRevenue),
      eps: growth(inc.eps, prior?.inc.eps),
      roa: ratio(inc.netIncome, bs.totalAssets),
      roe: ratio(inc.netIncome, bs.totalShareholderEquity),
      leverage: ratio(bs.totalLiabilities, bs.totalShareholderEquity),
      years: ratio(bs.longTermDebt, earnings),
      retained: growth(bs.retainedEarnings, prior?.bs.retainedEarnings),
      free,
      margin: ratio(free, inc.totalRevenue),
      conversion: ratio(operating, inc.netIncome),
      spending: ratio(capex, operating),
      freeGrowth: growth(free, prior?.free),
    }};
  });
}
