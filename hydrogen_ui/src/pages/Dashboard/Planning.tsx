const CORR_METHODS = [
  { value: 'pearson', label: 'Pearson' },
  { value: 'spearman', label: 'Spearman' },
];

function rank(arr: number[]) {
  const sorted = [...arr].map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
  const ranks = new Array(arr.length);
  for (let i = 0; i < sorted.length; i++) ranks[sorted[i][1]] = i + 1;
  return ranks;
}

function spearman(xs: number[], ys: number[]): number {
  const rx = rank(xs);
  const ry = rank(ys);
  return pearson(rx, ry);
}

import { useState, useEffect, useMemo } from 'react';
import saveAs from 'file-saver';
import { useProductionMethods } from '../../hooks/useProductionMethods';
// --- AI-style insights helpers ---
function getInsights(matrix: Record<string, Record<string, number>>, topK = 3) {
  // Flatten all pairs
  const pairs: { input: string; output: string; value: number }[] = [];
  for (const input of INPUT_FIELDS) {
    for (const output of OUTPUT_FIELDS) {
      pairs.push({ input, output, value: matrix[input][output] });
    }
  }
  // Top positive
  const positive = pairs.filter(p => p.value > 0).sort((a, b) => b.value - a.value).slice(0, topK);
  // Top negative
  const negative = pairs.filter(p => p.value < 0).sort((a, b) => a.value - b.value).slice(0, topK);
  // Key drivers per output
  const drivers: Record<string, { input: string; value: number }> = {};
  for (const output of OUTPUT_FIELDS) {
    let best = { input: '', value: 0 };
    for (const input of INPUT_FIELDS) {
      const v = matrix[input][output];
      if (Math.abs(v) > Math.abs(best.value)) best = { input, value: v };
    }
    drivers[output] = best;
  }
  return { positive, negative, drivers };
}

function matrixToCSV(matrix: Record<string, Record<string, number>>): string {
  const header = ['Input', ...OUTPUT_FIELDS].join(',');
  const rows = INPUT_FIELDS.map(input => [input, ...OUTPUT_FIELDS.map(output => matrix[input][output].toFixed(2))].join(','));
  return [header, ...rows].join('\n');
}

function insightsToText(insights: any): string {
  let txt = '';
  txt += 'Top Positive Correlations:\n';
  for (const p of insights.positive) {
    txt += `  ${p.input} → ${p.output}: ${p.value.toFixed(2)}\n`;
  }
  txt += '\nTop Negative Correlations:\n';
  for (const p of insights.negative) {
    txt += `  ${p.input} → ${p.output}: ${p.value.toFixed(2)}\n`;
  }
  txt += '\nKey Drivers (per Output):\n';
  for (const [output, d] of Object.entries(insights.drivers)) {
    txt += `  ${output}: ${(d as any).input} (${(d as any).value.toFixed(2)})\n`;
  }
  return txt;
}
import axios from 'axios';
import CustomDropdown from '../../components/CustomDropdown';


// You can adjust these fields as needed for your LCA domain
const INPUT_FIELDS = [
  'electricity',
  'water_source',
  'embodied_re',
  'fugitive_emission',
  'hydrogen_purity',
];
const OUTPUT_FIELDS = [
  'total_emission_per_kg',
  'scope1',
  'scope2',
  'scope3',
  'total_annual_emission',
];

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;

interface SimulationData {
  id: string;
  simulation_number: number;
  created_at: string;
  emission_results: any;
  ghci_results: any;
  energy_source_mix: any;
  methodology: string;
  hydrogen_purity: number;
}

function pearson(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n !== ys.length || n < 2) return 0;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  const cov = xs.reduce((sum, x, i) => sum + (x - mx) * (ys[i] - my), 0);
  const sx = Math.sqrt(xs.reduce((sum, x) => sum + (x - mx) ** 2, 0));
  const sy = Math.sqrt(ys.reduce((sum, y) => sum + (y - my) ** 2, 0));
  return sx && sy ? cov / (sx * sy) : 0;
}

function corrColor(value: number) {
  const v = Math.max(-1, Math.min(1, value));
  const hue = v < 0 ? 210 : 0; // blue for negative, red for positive
  const sat = 75;
  const light = 90 - Math.abs(v) * 45; // higher |v| → darker
  return `hsl(${hue}, ${sat}%, ${light}%)`;
}

const Planning = () => {
  const { methodOptions, loading: methodsLoading } = useProductionMethods();
  const [selectedMethod, setSelectedMethod] = useState<'pem' | 'alkaline'>('pem');
  const [simulations, setSimulations] = useState<SimulationData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [corrMethod, setCorrMethod] = useState<'pearson' | 'spearman'>('pearson');
  const [absOnly, setAbsOnly] = useState(false);
  const [threshold, setThreshold] = useState(0);

  useEffect(() => {
    const fetchSimulations = async () => {
      setLoading(true);
      setError(null);
      try {
        const token = localStorage.getItem('access_token');
        let url = '';
        if (selectedMethod === 'pem') {
          url = `${apiBaseUrl}/pemsimulation/list/`;
        } else {
          url = `${apiBaseUrl}/alkalinesimulation/list/`;
        }
        const response = await axios.get(url, {
          headers: { Authorization: `Bearer ${token}` },
        });
        // Sort by created_at descending and take up to 20
        const sorted = response.data
          .slice()
          .sort((a: SimulationData, b: SimulationData) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
          .slice(0, 20);
        setSimulations(sorted);
      } catch (err) {
        console.error('Failed to fetch simulations:', err);
        setError('Failed to fetch simulations');
      } finally {
        setLoading(false);
      }
    };
    fetchSimulations();
  }, [selectedMethod]);

  const corrMatrix = useMemo(() => {
    if (simulations.length < 2) return null;
    const matrix: Record<string, Record<string, number>> = {};
    for (const input of INPUT_FIELDS) {
      matrix[input] = {};
      for (const output of OUTPUT_FIELDS) {
        const xs = simulations.map(s => {
          if (input === 'hydrogen_purity') return s.hydrogen_purity;
          return s.emission_results?.[input] ?? 0;
        });
        const ys = simulations.map(s => s.emission_results?.[output] ?? 0);
        let val = 0;
        if (corrMethod === 'pearson') val = pearson(xs, ys);
        else if (corrMethod === 'spearman') val = spearman(xs, ys);
        matrix[input][output] = val;
      }
    }
    return matrix;
  }, [simulations, corrMethod]);

  const insights = useMemo(() => (corrMatrix ? getInsights(corrMatrix) : null), [corrMatrix]);

  // Debug logs
  console.log('Planning page render', { selectedMethod, loading, error, simulations });
  if (simulations.length > 0) {
    console.log('Sample simulation object:', simulations[0]);
    if (simulations[0].emission_results) {
      console.log('Sample emission_results:', simulations[0].emission_results);
    }
  }

  return (
    <div className="bg-white/70 dark:bg-white/10 backdrop-blur-xl rounded-2xl min-h-screen p-4 md:p-8 mr-4 ml-4 transition-colors duration-300 mt-6 ">
      <h1 className="text-xl font-bold mb-4 dark:text-white">Planning</h1>
      <div className="max-w-xs mb-6">
        <CustomDropdown
          options={methodOptions}
          value={selectedMethod}
          onChange={v => setSelectedMethod(v as 'pem' | 'alkaline')}
          placeholder={methodsLoading ? "Loading methods..." : "Select simulation method..."}
        />
      </div>
      <div className="grid md:grid-cols-4 gap-4 items-end mb-6">
        <div className="space-y-2">
          <label htmlFor="corr-method" className="text-sm font-medium dark:text-white">Correlation Method</label>
          <select
            id="corr-method"
            className="flex h-10 w-full rounded-md border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#232b36] px-3 py-2 text-sm ring-offset-white focus:outline-none focus:ring-2 focus:ring-slate-950 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:text-white"
            value={corrMethod}
            onChange={e => setCorrMethod(e.target.value as 'pearson' | 'spearman')}
          >
            {CORR_METHODS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </div>
        <div className="space-y-2">
          <label htmlFor="abs-only" className="text-sm font-medium dark:text-white">Show Absolute Strength</label>
          <div className="flex items-center gap-3">
            <button
              className={`inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ring-offset-white border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#232b36] h-9 px-3 py-1.5 ${absOnly ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900' : 'hover:bg-slate-100 dark:hover:bg-[#334155] text-slate-900 dark:text-white'}`}
              onClick={() => setAbsOnly(true)}
              type="button"
            >ABS</button>
            <button
              className={`inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ring-offset-white border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#232b36] h-9 px-3 py-1.5 ${absOnly ? 'hover:bg-slate-100 dark:hover:bg-[#334155] text-slate-900 dark:text-white' : 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'}`}
              onClick={() => setAbsOnly(false)}
              type="button"
            >Signed</button>
          </div>
        </div>
        <div className="space-y-2 col-span-2">
          <label className="text-sm font-medium dark:text-white">Min |Correlation| Threshold: {threshold.toFixed(2)}</label>
          <input
            type="range"
            min={0}
            max={0.9}
            step={0.05}
            value={threshold}
            onChange={e => setThreshold(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>
      {loading && <p className="text-gray-500 dark:text-gray-300">Loading simulations...</p>}
      {error && <p className="text-red-500">{error}</p>}
      <p className="text-gray-600 dark:text-gray-300">{simulations.length} simulations loaded for <b>{methodOptions.find(m => m.value === selectedMethod)?.label || selectedMethod}</b>.</p>

      {corrMatrix && (
        <div className="overflow-x-auto mt-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-2">
            <h2 className="text-lg font-semibold dark:text-white">Correlation Matrix ({CORR_METHODS.find(m => m.value === corrMethod)?.label})</h2>
            <div className="flex gap-2">
              <button
                className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ring-offset-white border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#232b36] text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-[#334155] h-10 px-4 py-2"
                onClick={() => saveAs(new Blob([matrixToCSV(corrMatrix)], { type: 'text/csv' }), 'correlation_matrix.csv')}
              >
                Export CSV
              </button>
              <button
                className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ring-offset-white border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#232b36] text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-[#334155] h-10 px-4 py-2"
                onClick={() => insights && saveAs(new Blob([insightsToText(insights)], { type: 'text/plain' }), 'correlation_insights.txt')}
                disabled={!insights}
              >
                Export Insights
              </button>
            </div>
          </div>
          <table className="min-w-full border border-gray-200 dark:border-[#334155]">
            <thead>
              <tr>
                <th className="p-2 border-b bg-gray-50 dark:bg-[#232b36] dark:text-white">Input \ Output</th>
                {OUTPUT_FIELDS.map(out => (
                  <th key={out} className="p-2 border-b bg-gray-50 dark:bg-[#232b36] dark:text-white">{out}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {INPUT_FIELDS.map(input => (
                <tr key={input}>
                  <th className="p-2 border-r bg-gray-50 dark:bg-[#232b36] dark:text-white text-left">{input}</th>
                  {OUTPUT_FIELDS.map(out => {
                    let val = corrMatrix[input][out];
                    if (absOnly) val = Math.abs(val);
                    if (Math.abs(val) < threshold) return <td key={out} className="p-2 text-center dark:text-white">—</td>;
                    return (
                      <td
                        key={out}
                        className="p-2 text-center cursor-pointer dark:text-white"
                        style={{ background: corrColor(val), transition: 'background 0.3s' }}
                        title={`Correlation: ${val.toFixed(2)}`}
                      >
                        {val.toFixed(2)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center gap-2 mt-4 text-xs text-slate-500 dark:text-slate-400">
            <span>Legend:</span>
            <div className="h-3 w-20 rounded" style={{background: 'linear-gradient(90deg, hsl(210,75%,75%), #fff, hsl(0,75%,75%))'}}></div>
            <span>−1</span>
            <span className="ml-14">0</span>
            <span className="ml-14">+1</span>
          </div>
        </div>
      )}

      {insights && (
        <div className="grid md:grid-cols-3 gap-4 mt-8">
          <div className="p-4 rounded-2xl border bg-slate-50 dark:bg-[#232b36] dark:border-[#334155]">
            <h3 className="text-sm font-semibold mb-2 dark:text-white">Top Positive Correlations</h3>
            <ul className="text-sm space-y-1 dark:text-white">
              {insights.positive.map((p: any) => (
                <li key={p.input + p.output}>
                  <span className="font-medium">{p.input}</span> → <span className="text-slate-700 dark:text-slate-300">{p.output}</span>
                  <span className="ml-1 text-slate-500 dark:text-slate-400">({p.value.toFixed(2)})</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="p-4 rounded-2xl border bg-slate-50 dark:bg-[#232b36] dark:border-[#334155]">
            <h3 className="text-sm font-semibold mb-2 dark:text-white">Top Negative Correlations</h3>
            <ul className="text-sm space-y-1 dark:text-white">
              {insights.negative.map((p: any) => (
                <li key={p.input + p.output}>
                  <span className="font-medium">{p.input}</span> → <span className="text-slate-700 dark:text-slate-300">{p.output}</span>
                  <span className="ml-1 text-slate-500 dark:text-slate-400">({p.value.toFixed(2)})</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="p-4 rounded-2xl border bg-slate-50 dark:bg-[#232b36] dark:border-[#334155]">
            <h3 className="text-sm font-semibold mb-2 dark:text-white">Key Drivers (per Output)</h3>
            <ul className="text-sm space-y-1 dark:text-white">
              {Object.entries(insights.drivers).map(([output, d]: any) => (
                <li key={output}>
                  <span className="text-slate-700 dark:text-slate-300">{output}:</span>
                  <span className="ml-1 font-medium">{d.input}</span>
                  <span className="ml-1 text-slate-500 dark:text-slate-400">({d.value.toFixed(2)})</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {insights && (
        <div className="mt-8 p-4 rounded-2xl border bg-slate-50 dark:bg-[#232b36] dark:border-[#334155]">
          <h3 className="text-sm font-semibold mb-2 dark:text-white">Narrative Summary</h3>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-6">
            Based on the <span className="font-medium">{methodOptions.find(m => m.value === selectedMethod)?.label || selectedMethod}</span> dataset, the strongest positive links suggest that
            increasing certain inputs will likely raise downstream outputs (e.g., production or emissions). Conversely, the negative links indicate
            potential efficiency levers. We recommend validating high-magnitude correlations with a causal check (domain knowledge or controlled experiments) before taking action.
          </p>
        </div>
      )}

      {simulations.length < 2 && <p className="text-gray-500 dark:text-gray-300 mt-8">At least 2 simulations are required to compute correlations.</p>}
    </div>
  );
};


export default Planning;