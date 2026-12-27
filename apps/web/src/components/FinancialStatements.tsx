import { CalculatedMetrics } from "./CalculatedMetrics";
import { type ReactNode, useEffect, useState } from "react";
import type {
  FinancialStatement,
  FinancialStatementType,
} from "@financial-dashboard/api-contracts/market-data";
import { ApiError, fetchFinancialStatement } from "../api/market-data";
import { useSelectedProvider } from "../api/selected-provider";
import { StatusMessage } from "./StatusMessage";

const statements: {
  type: FinancialStatementType;
  label: string;
  metrics: [key: string, label: string, explanation: string][];
}[] = [
  {
    type: "income-statement",
    label: "Income statement",
    metrics: [
      ["totalRevenue", "Revenue", "Sales earned during the period. Compare revenue growth with earnings growth to see how much of each additional sales dollar reaches the bottom line."],
      ["costOfRevenue", "Cost of revenue", "Direct costs of delivering goods or services. When these costs rise faster than sales, the company keeps less gross profit per dollar sold."],
      ["grossProfit", "Gross profit", "Revenue less direct costs. Divide by revenue to get gross margin. The notes suggest looking for margins above 40% over at least ten years, then checking how much operating expenses consume."],
      ["researchAndDevelopment", "Research & development", "Spending on new products and technology. Consider how much gross profit the company must reinvest each year to keep its products competitive."],
      ["sellingGeneralAndAdministrative", "Selling, general & administrative", "Selling and administrative overhead. The notes favor a consistently low share of gross profit, especially below 30%. Even 30% to 80% can be compatible with an advantage."],
      ["depreciation", "Depreciation", "The portion of tangible asset costs charged to this period. Compare it with capital spending to understand how much cash goes back into physical assets."],
      ["depreciationAndAmortization", "Depreciation & amortization", "Allocates the cost of physical and intangible assets over their useful lives. This combined figure already includes depreciation, so avoid counting it twice."],
      ["operatingExpenses", "Operating expenses", "Costs of running the business beyond direct sales costs. A high gross margin can leave little operating profit when overhead and research absorb most of it."],
      ["operatingIncome", "Operating income", "Profit from core operations after operating expenses. Compare it with gross profit to see what remains after running the business."],
      ["interestExpense", "Interest expense", "The cost of borrowing. The notes favor interest below 15% of positive operating profit, with room for industry differences."],
      ["incomeBeforeTax", "Income before tax", "Earnings after interest and other nonoperating items, before income taxes. A sharp divergence from operating income can point to a one-time gain or loss."],
      ["incomeTaxExpense", "Income tax expense", "Tax expense recognized for the period. Timing differences can make this amount differ from the cash taxes paid."],
      ["eps", "Basic EPS", "Earnings available to common shareholders divided by weighted average common shares. Compare the long-term trend with net income to see how share count affects growth."],
      ["epsDiluted", "Diluted EPS", "Earnings per share allowing for potentially dilutive securities such as options. A widening gap from basic EPS can signal greater potential dilution."],
      ["netIncome", "Net income", "Profit remaining after expenses and taxes. Look for rising earnings over time. The notes flag net margins above 20% as a possible strength, but caution that high bank margins can carry additional risk."],
    ],
  },
  {
    type: "balance-sheet",
    label: "Balance sheet",
    metrics: [
      ["cashAndCashEquivalentsAtCarryingValue", "Cash & equivalents", "Funds available on short notice. The notes suggest reviewing seven years alongside debt, asset sales and share issuance to see how the cash accumulated."],
      ["currentNetReceivables", "Current receivables", "Amounts customers still owe after allowances. Compare with sales over time. Receivables growing faster than sales can signal slower collection."],
      ["inventory", "Inventory", "Goods and materials held for sale or production. For manufacturers, look for inventory and earnings rising together. Rising stock with falling earnings deserves a closer look."],
      ["totalCurrentAssets", "Current assets", "Assets expected to turn into cash or be used during the operating cycle or within a year. Check how much depends on selling inventory or collecting bills."],
      ["propertyPlantEquipment", "Property, plant & equipment", "Long-lived physical assets used in operations. Compare with capital spending to see how heavily the company invests in facilities and equipment."],
      ["totalAssets", "Total assets", "All resources on the balance sheet. Compare earnings with assets to assess returns. A large asset base can also make it expensive for a new competitor to enter."],
      ["currentAccountsPayable", "Accounts payable", "Amounts owed to suppliers. Rising payables can temporarily boost operating cash flow by delaying payments."],
      ["totalCurrentLiabilities", "Current liabilities", "Obligations due in the near term. Compare them with cash and other current assets to understand near-term funding needs."],
      ["shortTermDebt", "Short-term debt", "Borrowing due soon. The notes flag short-term debt exceeding long-term debt as a refinancing concern, especially for financial companies."],
      ["longTermDebt", "Long-term debt", "Borrowing due over longer periods. The notes ask whether three to four years of earnings could cover this balance, as a rough measure of borrowing dependence."],
      ["shortLongTermDebtTotal", "Total debt", "Combined borrowings. Compare with cash and recurring earnings to distinguish a large cash reserve from cash raised through borrowing."],
      ["totalLiabilities", "Total liabilities", "All obligations, including supplier bills and borrowing. Subtract these from total assets to find the equity left for shareholders."],
      ["preferredStock", "Preferred stock", "Equity with priority over common stock for dividends or liquidation. Check whether preferred dividends absorb earnings otherwise available to common shareholders."],
      ["treasuryStock", "Treasury stock", "The recorded value of repurchased shares held by the company. Check cash spent on buybacks and outstanding shares to see whether the share count actually fell."],
      ["retainedEarnings", "Retained earnings", "Accumulated profits kept after distributions and adjustments. The notes emphasize year-over-year growth. Check dividends and losses when the balance falls."],
      ["commonStockSharesOutstanding", "Common shares outstanding (millions)", "Common shares held by investors at the reporting date. Compare periods to see whether repurchases offset newly issued shares."],
      ["totalShareholderEquity", "Shareholders’ equity", "Assets less liabilities. Compare with earnings when assessing returns. Buybacks can reduce equity enough to make returns on equity difficult to interpret."],
    ],
  },
  {
    type: "cash-flow",
    label: "Cash flow",
    metrics: [
      ["netIncome", "Net income", "Accounting profit for the period. Compare it with operating cash flow to see how much of reported earnings turned into cash."],
      ["depreciationDepletionAndAmortization", "Depreciation & amortization", "Noncash expenses added back when reconciling earnings to operating cash flow. Read alongside capital spending to see the cash cost of investing in assets."],
      ["changeInReceivables", "Change in receivables", "The cash impact of changes in customer balances. When more sales remain unpaid, cash collections can lag reported earnings."],
      ["changeInInventory", "Change in inventory", "The cash impact of building or selling inventory. A buildup can tie up cash even while reported earnings rise."],
      ["operatingCashflow", "Operating cash flow", "Cash generated by day-to-day operations. Check whether it regularly supports reported profits and covers investment in the business."],
      ["capitalExpenditures", "Capital expenditures", "Cash spent on long-lived assets. The notes favor businesses that use a small share of earnings on these purchases over time. Check the reported sign before comparing amounts."],
      ["assetSales", "Proceeds from sale of property & equipment", "Cash received from selling physical assets. A sale can explain a sudden cash increase that may not recur."],
      ["cashflowFromInvestment", "Investing cash flow", "Cash moving into or out of long-term investments. Compare with capital spending and asset sales to explain large swings."],
      ["netDebtIssuance", "Net debt issuance", "Borrowing less repayments. Positive amounts indicate new borrowing exceeded repayments and may explain growth in cash reserves."],
      ["debtProceeds", "Net long-term debt & capital securities proceeds", "Net funding from long-term borrowing and capital securities. Check whether a jump in cash coincides with new financing."],
      ["shortDebtRepayment", "Short-term debt proceeds / repayments", "Cash raised or repaid through short-term borrowing. Repeated reliance on new borrowing can expose the business to refinancing risk."],
      ["stockIssued", "Common stock issued", "Cash raised by issuing common shares. Check the outstanding share count for dilution and compare issuance with repurchases."],
      ["cashflowFromFinancing", "Financing cash flow", "Cash flows involving lenders and shareholders. Use the individual financing rows to distinguish borrowing from distributions to shareholders."],
      ["dividendPayout", "Dividends paid", "Cash distributed to shareholders. Compare with operating cash flow and capital spending to see how distributions are funded."],
      ["paymentsForRepurchaseOfCommonStock", "Common stock repurchases", "Cash used to buy back common shares. The notes look for repeated purchases. Check whether shares outstanding also decline over time."],
      ["changeInCashAndCashEquivalents", "Change in cash & equivalents", "The net movement in cash over the period. Trace increases back to operations, investing and financing to distinguish recurring cash generation from one-time inflows."],
    ],
  },
];

const numberFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
});
const perShareFormat = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

function amount(key: string, value: number | null | undefined) {
  if (value == null) return "—";
  const formatted = key === "eps" || key === "epsDiluted"
    ? perShareFormat.format(Math.abs(value))
    : numberFormat.format(Math.abs(value) / 1_000_000);
  return value < 0 ? `(${formatted})` : formatted;
}

const tabs = [{ type: "overview", label: "Overview" }, ...statements, { type: "metrics", label: "Calculated metrics" }] as const;
type CompanyTab = (typeof tabs)[number]["type"];

export function FinancialStatements({
  symbol,
  overviewLoading,
  children,
}: {
  symbol: string;
  overviewLoading: boolean;
  children: ReactNode;
}) {
  const provider = useSelectedProvider();
  const [active, setActive] =
    useState<CompanyTab>("overview");
  const [period, setPeriod] = useState<"annualReports" | "quarterlyReports">(
    "annualReports",
  );
  const [cache, setCache] = useState<
    Partial<Record<FinancialStatementType, FinancialStatement>>
  >({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [retry, setRetry] = useState(0);
  const statement = statements.find((item) => item.type === active);
  const data = statement && cache[statement.type];
  const metrics = active === "metrics";
  const label = metrics ? "Calculated metrics" : statement?.label;

  useEffect(() => {
    if (active === "overview") return;
    const required = active === "metrics" ? statements.map(item => item.type) : [active];
    const missing = required.filter(type => !cache[type]);
    if (!missing.length || error) return;
    const controller = new AbortController();
    setLoading(true);
    Promise.allSettled(missing.map(type =>
      fetchFinancialStatement(symbol, type, controller.signal)
    )).then(results => {
      if (controller.signal.aborted) return;
      const loaded: typeof cache = {};
      const failed: string[] = [];
      results.forEach((result, index) => {
        const type = missing[index];
        if (result.status === "fulfilled") loaded[type] = result.value;
        else failed.push(statements.find(item => item.type === type)!.label);
      });
      if (failed.length) {
        const failure = results.find(result => result.status === "rejected");
        setError(!metrics && failure?.reason instanceof ApiError
          ? failure.reason.message
          : `Could not load ${failed.join(", ")}. Please try again.`);
      }
      setCache(previous => ({ ...previous, ...loaded }));
      setLoading(false);
    });
    return () => controller.abort();
  }, [symbol, active, cache, error, metrics, retry]);

  const reports =
    data?.[period].slice(0, period === "annualReports" ? 10 : 5) ?? [];
  const visibleMetrics = statement?.metrics.filter(([key]) =>
    reports.some((report) => report.values[key] != null),
  ) ?? [];
  function selectTab(type: CompanyTab) {
    if (type === active) return;
    setActive(type);
    setError(null);
    setLoading(type === "metrics" ? statements.some(item => !cache[item.type]) : type !== "overview" && !cache[type]);
  }

  return (
    <section
      className="financial-statements"
      aria-label={`${symbol} company information`}
    >
      <div
        className="statement-tabs"
        role="tablist"
        aria-label="Company information"
      >
        {tabs.map((item, index) => (
          <button
            key={item.type}
            id={`tab-${item.type}`}
            type="button"
            role="tab"
            aria-selected={active === item.type}
            aria-controls={`panel-${item.type}`}
            tabIndex={active === item.type ? 0 : -1}
            onClick={() => selectTab(item.type)}
            onKeyDown={(event) => {
              let next: number;
              if (event.key === "ArrowRight")
                next = (index + 1) % tabs.length;
              else if (event.key === "ArrowLeft")
                next = (index + tabs.length - 1) % tabs.length;
              else if (event.key === "Home") next = 0;
              else if (event.key === "End") next = tabs.length - 1;
              else return;
              event.preventDefault();
              selectTab(tabs[next].type);
              document.getElementById(`tab-${tabs[next].type}`)?.focus();
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`panel-${active}`}
        aria-labelledby={`tab-${active}`}
        tabIndex={0}
        aria-busy={label ? loading : overviewLoading}
      >
        {label ? (
          <>
            <header className="statement-header">
              <div>
                <p className="eyebrow">{symbol} · Financials</p>
                <h2>{label}</h2>
              </div>
              <div
                className="period-toggle"
                role="group"
                aria-label="Reporting period"
              >
                <button
                  type="button"
                  aria-pressed={period === "annualReports"}
                  onClick={() => setPeriod("annualReports")}
                >
                  Annual
                </button>
                <button
                  type="button"
                  aria-pressed={period === "quarterlyReports"}
                  onClick={() => setPeriod("quarterlyReports")}
                >
                  Quarterly
                </button>
              </div>
            </header>
            {loading && (
              <div className="overview-loading" role="status">
                <span className="spinner" />
                Loading {label.toLowerCase()}…
              </div>
            )}
            {!loading && error && (
              <>
                <StatusMessage tone="error">{error}</StatusMessage>
                <button
                  className="statement-retry"
                  type="button"
                  onClick={() => { setError(null); setLoading(true); setRetry(value => value + 1); }}
                >
                  Retry
                </button>
              </>
            )}
            {metrics && !loading && Object.keys(cache).length > 0 && (
              <CalculatedMetrics cache={cache} period={period} />
            )}
            {statement && !loading && !error && reports.length === 0 && (
              <StatusMessage>
                No {period === "annualReports" ? "annual" : "quarterly"} reports are
                available for {symbol}.
              </StatusMessage>
            )}
            {!loading && !error && reports.length > 0 && !visibleMetrics.length && (
              <StatusMessage>No statement values are available for {symbol}.</StatusMessage>
            )}
            {statement && !loading && !error && visibleMetrics.length > 0 && (
              <>
                <p className="statement-note">
                  Amounts in millions except per-share figures. Parentheses indicate
                  negative values; — means unavailable.
                </p>
                <div
                  className="statement-table-wrap"
                  tabIndex={0}
                  role="region"
                  aria-label="Financial report comparison"
                >
                  <table className="statement-table">
                    <caption className="sr-only">
                      {symbol} {statement.label}, latest {reports.length}{" "}
                      {period === "annualReports" ? "annual" : "quarterly"} periods.
                      Amounts in millions except per-share figures.
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Fiscal period ending</th>
                        {reports.map((report) => (
                          <th scope="col" key={report.fiscalDateEnding}>
                            {report.fiscalDateEnding}
                            <span>{report.reportedCurrency}</span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {visibleMetrics.map(([key, label]) => (
                        <tr key={key}>
                          <th scope="row">{label}</th>
                          {reports.map((report) => (
                            <td key={report.fiscalDateEnding}>
                              {amount(key, report.values[key])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="statement-note">
                  Source: {provider === "financial-modeling-prep" ? "Financial Modeling Prep" : "Alpha Vantage"} · Latest {reports.length} reported periods
                </p>
                <details className="statement-guide" key={active}>
                  <summary>How to read this {statement.label.toLowerCase()}{active === "cash-flow" ? " statement" : ""}</summary>
                  <dl>
                    {visibleMetrics.map(([key, label, explanation]) => (
                      <div key={key}>
                        <dt>{label}</dt>
                        <dd>{explanation}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              </>
            )}
          </>
        ) : children}
      </div>
    </section>
  );
}
