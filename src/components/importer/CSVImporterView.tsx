import React, { useState } from 'react';
import { Trade, CSVImportResult } from '../../types/journal';
import { 
  FileSpreadsheet, 
  Upload, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight, 
  FileCode, 
  Terminal, 
  RotateCcw,
  Sparkles
} from 'lucide-react';

interface CSVImporterViewProps {
  onBulkImport: (trades: Trade[]) => Promise<CSVImportResult>;
  onNavigateToTrades: () => void;
}

export const CSVImporterView: React.FC<CSVImporterViewProps> = ({
  onBulkImport,
  onNavigateToTrades,
}) => {
  const [inputText, setInputText] = useState('');
  const [parsedTrades, setParsedTrades] = useState<Trade[]>([]);
  const [flaggedRows, setFlaggedRows] = useState<{ row: number; reason: string; raw: any }[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importCompleted, setImportCompleted] = useState<CSVImportResult | null>(null);

  // Sample templates
  const sampleMT5 = `Trade_ID,Date_Time,Pair,Side,Leverage,Entry_Price,Exit_Price,Position_Size,Gross_PnL,Net_PnL,Risk_Reward,Fees,Status,Notes
TRD-MT5-01,2026-08-22 10:15:00,EURUSD,Buy,50,1.0880,1.0920,2.0,800.00,780.00,2.5,20.00,Executed,MT5 Expert Advisor Fills
TRD-MT5-02,2026-08-22 14:30:00,NAS100,Sell,20,19800.0,19710.0,1.5,1350.00,1325.00,3.0,25.00,Executed,Opening range short
TRD-MT5-03,2026-08-21 16:00:00,BTCUSDT,Buy,10,63500.0,64800.0,0.5,650.00,638.00,2.2,12.00,Executed,Spot Delta Divergence`;

  const samplePineScript = `Date,Symbol,Type,Price,Close_Price,Qty,Profit,Commission
2026-08-20,EURUSD,Long,1.0850,1.0890,3.0,1200.00,30.00
2026-08-19,XAUUSD,Long,2480.0,2510.0,1.0,3000.00,45.00
2026-08-18,GBPUSD,Short,1.2950,1.2990,2.0,-800.00,24.00`;

  // Parse CSV string into trades array with smart header recognition
  const parseCSV = (csvContent: string) => {
    const lines = csvContent.trim().split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length <= 1) return;

    const headers = lines[0].split(',').map((h) => h.trim().replace(/^["']|["']$/g, ''));
    const parsed: Trade[] = [];
    const flagged: { row: number; reason: string; raw: any }[] = [];

    for (let i = 1; i < lines.length; i++) {
      const currentLine = lines[i];
      // simple comma split accounting for quotes
      const values = currentLine.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map((v) => v.trim().replace(/^["']|["']$/g, ''));

      const rowObj: Record<string, any> = {};
      headers.forEach((h, index) => {
        rowObj[h] = values[index] || '';
      });

      // Normalize fields
      const pair = rowObj.Pair || rowObj.Symbol || rowObj.Ticker || rowObj.Instrument || 'UNKNOWN';
      const sideRaw = String(rowObj.Side || rowObj.Type || 'Long').toLowerCase();
      const side = sideRaw.includes('buy') || sideRaw.includes('long') ? 'Long' : 'Short';
      const entryPrice = Number(rowObj.Entry_Price || rowObj.Open_Price || rowObj.Price || rowObj.Entry) || 0;
      const exitPrice = Number(rowObj.Exit_Price || rowObj.Close_Price || rowObj.Exit) || 0;
      const posSize = Number(rowObj.Position_Size || rowObj.Volume || rowObj.Lots || rowObj.Qty || rowObj.Size) || 1.0;
      const grossPnL = Number(rowObj.Gross_PnL || rowObj.Profit || rowObj.PnL || rowObj.Gross) || 0;
      const fees = Number(rowObj.Fees || rowObj.Commission || rowObj.Swap) || 0;
      const netPnL = rowObj.Net_PnL !== undefined ? Number(rowObj.Net_PnL) : grossPnL - fees;
      const rr = Number(rowObj.Risk_Reward || rowObj.RR) || 2.0;
      const leverage = Number(rowObj.Leverage) || 1;
      const status = (rowObj.Status as any) || 'Executed';
      const notes = rowObj.Notes || rowObj.Comment || 'Imported statement';
      const setupName = rowObj.Setup_Name || rowObj.Strategy || '';
      const dateTime = rowObj.Date_Time || rowObj.Date || new Date().toISOString();

      if (entryPrice <= 0 || posSize <= 0) {
        flagged.push({
          row: i + 1,
          reason: 'Entry price or Position size is missing / zero',
          raw: rowObj,
        });
      }

      parsed.push({
        Trade_ID: rowObj.Trade_ID || `IMP-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
        Date_Time: dateTime.includes('T') ? dateTime : `${dateTime.replace(' ', 'T')}`,
        Pair: pair,
        Side: side,
        Leverage: leverage,
        Entry_Price: entryPrice,
        Exit_Price: exitPrice,
        Position_Size: posSize,
        Gross_PnL: grossPnL,
        Net_PnL: netPnL,
        Risk_Reward: rr,
        Fees: fees,
        Status: status,
        Notes: notes,
        Setup_Name: setupName,
      });
    }

    setParsedTrades(parsed);
    setFlaggedRows(flagged);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setInputText(text);
      parseCSV(text);
    };
    reader.readAsText(file);
  };

  const handleExecuteImport = async () => {
    if (parsedTrades.length === 0) return;
    setIsProcessing(true);
    try {
      const result = await onBulkImport(parsedTrades);
      setImportCompleted(result);
    } catch (err) {
      console.error('Import failed', err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div id="csv-importer-view" className="space-y-6">
      {/* Header */}
      <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-white tracking-tight">Statement & Trade Batch Importer</h2>
            <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30 font-semibold">
              MT5 / Pine Script / CSV
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Auto-detects format, validates row integrity, and appends to Google Sheets Trades sheet
          </p>
        </div>

        {/* Preset Sample Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setInputText(sampleMT5);
              parseCSV(sampleMT5);
            }}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <FileCode className="w-3.5 h-3.5 text-emerald-400" />
            <span>Load MT5 Sample</span>
          </button>
          <button
            onClick={() => {
              setInputText(samplePineScript);
              parseCSV(samplePineScript);
            }}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5 text-teal-400" />
            <span>Load PineScript Sample</span>
          </button>
        </div>
      </div>

      {/* Upload Box & Raw Paste Area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Drag & Drop File Upload */}
        <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <span className="text-sm font-bold text-white tracking-wide block mb-1">
              Upload CSV Statement File
            </span>
            <p className="text-xs text-slate-400 mb-4">
              Select or drop exported statement from MetaTrader 5, TradingView, or broker
            </p>

            <label className="border-2 border-dashed border-slate-700 hover:border-emerald-500/60 rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all bg-slate-900/40 hover:bg-slate-900/80">
              <Upload className="w-8 h-8 text-emerald-400 mb-2 animate-bounce" />
              <span className="text-xs font-semibold text-white">Click to browse or drag .csv file</span>
              <span className="text-[11px] text-slate-400 mt-1">Supports UTF-8 CSV, TXT files</span>
              <input
                type="file"
                accept=".csv, .txt"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Accepted columns: Pair, Side, Entry_Price, Exit_Price, Position_Size, Gross_PnL, Fees...</span>
          </div>
        </div>

        {/* Raw CSV Textarea */}
        <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-bold text-white tracking-wide">
                Direct CSV / Raw Paste
              </span>
              {inputText && (
                <button
                  onClick={() => {
                    setInputText('');
                    setParsedTrades([]);
                    setFlaggedRows([]);
                    setImportCompleted(null);
                  }}
                  className="text-xs text-slate-400 hover:text-red-400 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Clear
                </button>
              )}
            </div>
            <p className="text-xs text-slate-400 mb-3">Paste raw CSV data directly with headers</p>

            <textarea
              rows={7}
              placeholder="Trade_ID,Date_Time,Pair,Side,Entry_Price,Exit_Price,Position_Size,Gross_PnL,Fees..."
              value={inputText}
              onChange={(e) => {
                setInputText(e.target.value);
                parseCSV(e.target.value);
              }}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-slate-400 font-mono">
              {parsedTrades.length} parsed items
            </span>
            <button
              onClick={() => parseCSV(inputText)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
            >
              Parse Data
            </button>
          </div>
        </div>
      </div>

      {/* Validation & Live Preview Table */}
      {parsedTrades.length > 0 && (
        <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <span className="text-sm font-bold text-white tracking-wide">
                Import Preview & Integrity Verification
              </span>
              <div className="flex items-center gap-3 mt-1 text-xs">
                <span className="text-emerald-400 font-bold flex items-center gap-1 font-mono">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {parsedTrades.length - flaggedRows.length} Valid Records
                </span>
                {flaggedRows.length > 0 && (
                  <span className="text-amber-400 font-bold flex items-center gap-1 font-mono">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {flaggedRows.length} Flagged / Incomplete Rows
                  </span>
                )}
              </div>
            </div>

            <button
              id="btn-commit-batch-import"
              onClick={handleExecuteImport}
              disabled={isProcessing}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-slate-950" />
              <span>{isProcessing ? 'Writing to Google Sheets...' : `Commit ${parsedTrades.length} Trades to Ledger`}</span>
            </button>
          </div>

          {/* Success Banner */}
          {importCompleted && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <div>
                  <span className="font-bold text-white text-sm">Batch Import Successful!</span>
                  <p className="text-xs text-emerald-300/90">
                    {importCompleted.validTrades.length} trades recorded into the database.
                  </p>
                </div>
              </div>
              <button
                onClick={onNavigateToTrades}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>View in Execution Log</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Preview Table */}
          <div className="overflow-x-auto max-h-72 border border-slate-800 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-950 text-slate-400 font-semibold uppercase tracking-wider">
                <tr className="border-b border-slate-800">
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Pair</th>
                  <th className="py-2.5 px-3">Side</th>
                  <th className="py-2.5 px-3">Entry</th>
                  <th className="py-2.5 px-3">Exit</th>
                  <th className="py-2.5 px-3">Size</th>
                  <th className="py-2.5 px-3">Gross PnL</th>
                  <th className="py-2.5 px-3">Net PnL</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-medium">
                {parsedTrades.map((t, idx) => (
                  <tr key={idx} className="hover:bg-slate-900/50">
                    <td className="py-2 px-3 font-mono text-slate-400">{t.Date_Time}</td>
                    <td className="py-2 px-3 font-bold text-white">{t.Pair}</td>
                    <td className="py-2 px-3">
                      <span
                        className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                          t.Side === 'Long' ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {t.Side}
                      </span>
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-300">{t.Entry_Price}</td>
                    <td className="py-2 px-3 font-mono text-slate-300">{t.Exit_Price}</td>
                    <td className="py-2 px-3 font-mono text-slate-400">{t.Position_Size}</td>
                    <td className="py-2 px-3 font-mono text-slate-300">${t.Gross_PnL}</td>
                    <td className="py-2 px-3">
                      <span
                        className={`font-mono font-bold ${
                          t.Net_PnL >= 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {t.Net_PnL >= 0 ? '+' : ''}${t.Net_PnL}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-slate-400">{t.Status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
