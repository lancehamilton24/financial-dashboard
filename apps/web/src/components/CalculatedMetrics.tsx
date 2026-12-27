import { calculateMetrics, type Period, type Statements } from "../metrics";
import { StatusMessage } from "./StatusMessage";

type Unit = "percent" | "multiple" | "years" | "millions";
type Key = keyof ReturnType<typeof calculateMetrics>[number]["values"];
const groups: {title: string; rows: [Key, string, Unit, string][]}[] = [
  {title: "Profitability and operating efficiency", rows: [
    ["gross", "Gross profit margin", "percent", "Gross profit ÷ revenue. The notes favor margins above 40% sustained over time. Check how much overhead consumes."],
    ["sga", "SG&A ratio", "percent", "Selling, general and administrative expenses ÷ gross profit. Consistently below 30% leaves more gross profit for other expenses."],
    ["interest", "Interest expense ratio", "percent", "Interest expense magnitude ÷ operating income. The notes favor less than 15%, though borrowing needs vary by industry."],
    ["net", "Net profit margin", "percent", "Net income ÷ revenue. The notes highlight margins above 20%. For banks, high margins may reflect greater risk."],
    ["eps", "Basic EPS growth", "percent", "Year-over-year change in basic earnings per share. Compare earnings and share counts to see whether buybacks helped drive growth."],
  ]},
  {title: "Financial strength and capital efficiency", rows: [
    ["roa", "Return on assets", "percent", "Period net income ÷ ending assets. A large asset base can lower this return while making it harder for competitors to enter."],
    ["roe", "Return on equity", "percent", "Period net income ÷ ending shareholders’ equity. Debt or buybacks can shrink the equity base and lift this figure."],
    ["leverage", "Liabilities to equity", "multiple", "Total liabilities ÷ shareholders’ equity. Higher values mean more obligations per unit of equity, including bills owed to suppliers."],
    ["years", "Debt repayment years", "years", "Long-term debt ÷ annual net income, using four consecutive quarters in quarterly view. The notes favor three to four years or less. This assumes all earnings go toward repayment."],
    ["retained", "Retained earnings growth", "percent", "Year-over-year change in accumulated retained earnings. Review distributions and losses when the balance declines."],
  ]},
  {title: "Cash flow and capital allocation", rows: [
    ["free", "Free cash flow", "millions", "Operating cash flow less the magnitude of capital expenditures. This shows how much cash remains after investment in long-lived assets."],
    ["margin", "Free cash flow margin", "percent", "Free cash flow ÷ revenue. Compare with net margin to see how much profit translates into cash after capital spending."],
    ["conversion", "Cash conversion ratio", "multiple", "Operating cash flow ÷ net income. At 1×, operations generated cash equal to reported profit. Check receivables and inventory when the ratio falls."],
    ["spending", "Capex to operating cash flow", "percent", "Capital spending magnitude ÷ operating cash flow. A lower share leaves more cash for debt repayment, dividends or buybacks."],
    ["freeGrowth", "Free cash flow growth", "percent", "Year-over-year change in free cash flow. A rise may come from stronger operations or a temporary reduction in capital spending."],
  ]},
];

const number = new Intl.NumberFormat("en-US", {minimumFractionDigits: 1, maximumFractionDigits: 2});
const percent = new Intl.NumberFormat("en-US", {style: "percent", maximumFractionDigits: 2});
function format(value: number | null, unit: Unit) {
  if (value == null || !Number.isFinite(value)) return "—";
  if (unit === "percent") return percent.format(value);
  if (unit === "millions") return number.format(value / 1_000_000);
  return number.format(value) + (unit === "years" ? " yr" : "×");
}

export function CalculatedMetrics({cache, period}: {cache: Statements; period: Period}) {
  const columns = calculateMetrics(cache, period);
  if (!columns.length) return <StatusMessage>No reports available for this period.</StatusMessage>;
  return <>
    {groups.map(({title, rows}) => (
      <details className="metric-group" key={title} open>
        <summary>{title}</summary>
        <div className="statement-table-wrap" tabIndex={0} role="region" aria-label={title}>
          <table className="statement-table">
            <caption className="sr-only">{title}</caption>
            <thead><tr><th scope="col">Fiscal period ending</th>
              {columns.map(c => <th scope="col" key={c.date}>{c.date}<span>{c.currency}</span></th>)}
            </tr></thead>
            <tbody>{rows.map(([key,label,unit]) => <tr key={key}>
              <th scope="row">{label}</th>
              {columns.map(c => <td key={c.date}>{format(c.values[key], unit)}</td>)}
            </tr>)}</tbody>
          </table>
        </div>
        <details className="statement-guide">
          <summary>How to interpret these metrics</summary>
          <dl>{rows.map(([key,label,,description]) => <div key={key}><dt>{label}</dt><dd>{description}</dd></div>)}</dl>
        </details>
      </details>
    ))}
  </>;
}
