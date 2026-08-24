import React, { useState, useEffect } from 'react';
import { ApiService } from '../../services/apiService';
import { 
  Database, 
  CloudCheck, 
  CheckCircle2, 
  AlertCircle, 
  Copy, 
  ExternalLink, 
  RotateCw, 
  FileCode, 
  ShieldCheck, 
  Sparkles,
  HardDrive,
  Check,
  X,
  ArrowLeft
} from 'lucide-react';

interface GASConnectorViewProps {
  onRefreshAllData: () => void;
  onResetDemoData: () => void;
  onClose?: () => void;
}

export const GASConnectorView: React.FC<GASConnectorViewProps> = ({
  onRefreshAllData,
  onResetDemoData,
  onClose,
}) => {
  const [gasUrl, setGasUrl] = useState(ApiService.getGasUrl());
  const [isRemoteEnabled, setIsRemoteEnabled] = useState(ApiService.isRemoteEnabled());
  const [testStatus, setTestStatus] = useState<{
    tested: boolean;
    success: boolean;
    message: string;
    loading: boolean;
  }>({
    tested: false,
    success: false,
    message: '',
    loading: false,
  });
  const [copiedCode, setCopiedCode] = useState(false);
  const [syncStatus, setSyncStatus] = useState<{
    loading: boolean;
    message: string;
    success?: boolean;
  } | null>(null);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Full code.gs source for display and 1-click copy
  const gasScriptCode = `/**
 * SniperJournal - Google Apps Script (GAS) Serverless Web App REST API
 * Deploy as Web App: Execute as 'Me', Who has access 'Anyone'
 */
var SPREADSHEET_ID = ""; // Leave blank if script is inside the Google Sheet (Extensions > Apps Script), or paste your Spreadsheet ID
var SCREENSHOT_FOLDER_NAME = "SniperJournal_Screenshots";

function getSpreadsheet() {
  if (SPREADSHEET_ID && SPREADSHEET_ID.trim() !== "") {
    return SpreadsheetApp.openById(SPREADSHEET_ID.trim());
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

function createJsonResponse(data) {
  var output = ContentService.createTextOutput(JSON.stringify(data));
  output.setMimeType(ContentService.MimeType.JSON);
  return output;
}

function initSheets(ss) {
  if (!ss) ss = getSpreadsheet();
  
  var tradesSheet = ss.getSheetByName("Trades");
  if (!tradesSheet) {
    tradesSheet = ss.insertSheet("Trades");
    tradesSheet.appendRow([
      "Trade_ID", "Date_Time", "Pair", "Side", "Leverage", 
      "Entry_Price", "Exit_Price", "Position_Size", "Gross_PnL", 
      "Net_PnL", "Risk_Reward", "Fees", "Status", "Notes", "Setup_Name"
    ]);
    tradesSheet.setFrozenRows(1);
  }
  
  var playbookSheet = ss.getSheetByName("Playbook");
  if (!playbookSheet) {
    playbookSheet = ss.insertSheet("Playbook");
    playbookSheet.appendRow([
      "Setup_ID", "Date", "Setup_Name", "Pair", 
      "Screenshot_Drive_URL", "Rules_Checklist", "Execution_Grade", 
      "Mistakes_Made", "Notes", "Timeframe"
    ]);
    playbookSheet.setFrozenRows(1);
  }
  
  var summarySheet = ss.getSheetByName("Daily_Summary");
  if (!summarySheet) {
    summarySheet = ss.insertSheet("Daily_Summary");
    summarySheet.appendRow([
      "Date", "Total_Trades", "Win_Count", "Loss_Count", "BreakEven_Count", 
      "Net_PnL", "Gross_PnL", "Total_Fees", "Consistency_Score"
    ]);
    summarySheet.setFrozenRows(1);
  }
  return { tradesSheet: tradesSheet, playbookSheet: playbookSheet, summarySheet: summarySheet };
}

function fetchTrades(ss) {
  var sheet = ss.getSheetByName("Trades");
  if (!sheet) return [];
  var data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];
  
  var trades = [];
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (!row[0]) continue;
    trades.push({
      Trade_ID: String(row[0]),
      Date_Time: row[1] ? (row[1] instanceof Date ? row[1].toISOString() : String(row[1])) : new Date().toISOString(),
      Pair: String(row[2] || "BTC/USDT"),
      Side: String(row[3] || "Long"),
      Leverage: Number(row[4]) || 1,
      Entry_Price: Number(row[5]) || 0,
      Exit_Price: Number(row[6]) || 0,
      Position_Size: Number(row[7]) || 0,
      Gross_PnL: Number(row[8]) || 0,
      Net_PnL: Number(row[9]) || 0,
      Risk_Reward: Number(row[10]) || 1,
      Fees: Number(row[11]) || 0,
      Status: String(row[12] || "Win"),
      Notes: String(row[13] || ""),
      Setup_Name: String(row[14] || "")
    });
  }
  return trades;
}

function handleAddTrade(ss, trade) {
  var sheet = ss.getSheetByName("Trades");
  if (!sheet) {
    initSheets(ss);
    sheet = ss.getSheetByName("Trades");
  }
  var row = [
    trade.Trade_ID || "TRD-" + Utilities.getUuid().substring(0, 5).toUpperCase(),
    trade.Date_Time || new Date().toISOString(),
    trade.Pair || "BTC/USDT",
    trade.Side || "Long",
    trade.Leverage !== undefined ? Number(trade.Leverage) : 1,
    trade.Entry_Price !== undefined ? Number(trade.Entry_Price) : 0,
    trade.Exit_Price !== undefined ? Number(trade.Exit_Price) : 0,
    trade.Position_Size !== undefined ? Number(trade.Position_Size) : 0,
    trade.Gross_PnL !== undefined ? Number(trade.Gross_PnL) : 0,
    trade.Net_PnL !== undefined ? Number(trade.Net_PnL) : 0,
    trade.Risk_Reward !== undefined ? Number(trade.Risk_Reward) : 1,
    trade.Fees !== undefined ? Number(trade.Fees) : 0,
    trade.Status || "Win",
    trade.Notes || "",
    trade.Setup_Name || ""
  ];
  sheet.appendRow(row);
  return trade;
}

function handleEditTrade(ss, trade) {
  var sheet = ss.getSheetByName("Trades");
  if (!sheet) return trade;
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(trade.Trade_ID)) {
      var rowIdx = i + 1;
      var row = [
        trade.Trade_ID,
        trade.Date_Time,
        trade.Pair,
        trade.Side,
        trade.Leverage,
        trade.Entry_Price,
        trade.Exit_Price,
        trade.Position_Size,
        trade.Gross_PnL,
        trade.Net_PnL,
        trade.Risk_Reward,
        trade.Fees,
        trade.Status,
        trade.Notes || "",
        trade.Setup_Name || ""
      ];
      sheet.getRange(rowIdx, 1, 1, row.length).setValues([row]);
      return trade;
    }
  }
  return handleAddTrade(ss, trade);
}

function handleDeleteTrade(ss, tradeId) {
  var sheet = ss.getSheetByName("Trades");
  if (!sheet) return;
  var data = sheet.getDataRange().getValues();
  for (var i = data.length - 1; i >= 1; i--) {
    if (String(data[i][0]) === String(tradeId)) {
      sheet.deleteRow(i + 1);
      return;
    }
  }
}

function handleBatchDeleteTrades(ss, tradeIds) {
  var sheet = ss.getSheetByName("Trades");
  if (!sheet || !tradeIds || !tradeIds.length) return;
  var idMap = {};
  for (var k = 0; k < tradeIds.length; k++) {
    idMap[String(tradeIds[k])] = true;
  }
  var data = sheet.getDataRange().getValues();
  for (var i = data.length - 1; i >= 1; i--) {
    if (idMap[String(data[i][0])]) {
      sheet.deleteRow(i + 1);
    }
  }
}

function handleBulkImportTrades(ss, trades) {
  var sheet = ss.getSheetByName("Trades");
  if (!sheet) {
    initSheets(ss);
    sheet = ss.getSheetByName("Trades");
  }
  if (!trades || !trades.length) return [];
  var rows = [];
  for (var i = 0; i < trades.length; i++) {
    var t = trades[i];
    rows.push([
      t.Trade_ID || "TRD-" + Utilities.getUuid().substring(0, 5).toUpperCase(),
      t.Date_Time || new Date().toISOString(),
      t.Pair || "BTC/USDT",
      t.Side || "Long",
      t.Leverage !== undefined ? Number(t.Leverage) : 1,
      t.Entry_Price !== undefined ? Number(t.Entry_Price) : 0,
      t.Exit_Price !== undefined ? Number(t.Exit_Price) : 0,
      t.Position_Size !== undefined ? Number(t.Position_Size) : 0,
      t.Gross_PnL !== undefined ? Number(t.Gross_PnL) : 0,
      t.Net_PnL !== undefined ? Number(t.Net_PnL) : 0,
      t.Risk_Reward !== undefined ? Number(t.Risk_Reward) : 1,
      t.Fees !== undefined ? Number(t.Fees) : 0,
      t.Status || "Win",
      t.Notes || "",
      t.Setup_Name || ""
    ]);
  }
  if (rows.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
  }
  return trades;
}

function fetchPlaybook(ss) {
  var sheet = ss.getSheetByName("Playbook");
  if (!sheet) return [];
  var data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];
  var setups = [];
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (!row[0]) continue;
    var rules = [];
    var mistakes = [];
    try { rules = JSON.parse(row[5]); } catch(e) { if (row[5]) rules = String(row[5]).split(",").map(function(s){ return s.trim(); }); }
    try { mistakes = JSON.parse(row[7]); } catch(e) { if (row[7]) mistakes = String(row[7]).split(",").map(function(s){ return s.trim(); }); }
    
    setups.push({
      Setup_ID: String(row[0]),
      Date: row[1] ? (row[1] instanceof Date ? row[1].toISOString().split('T')[0] : String(row[1])) : new Date().toISOString().split('T')[0],
      Setup_Name: String(row[2] || "Setup"),
      Pair: String(row[3] || "BTC/USDT"),
      Screenshot_Drive_URL: String(row[4] || ""),
      Rules_Checklist: Array.isArray(rules) ? rules : [],
      Execution_Grade: String(row[6] || "A"),
      Mistakes_Made: Array.isArray(mistakes) ? mistakes : [],
      Notes: String(row[8] || ""),
      Timeframe: String(row[9] || "15m")
    });
  }
  return setups;
}

function handleAddPlaybook(ss, setup) {
  var sheet = ss.getSheetByName("Playbook");
  if (!sheet) {
    initSheets(ss);
    sheet = ss.getSheetByName("Playbook");
  }
  var row = [
    setup.Setup_ID || "SET-" + Utilities.getUuid().substring(0, 4).toUpperCase(),
    setup.Date || new Date().toISOString().split('T')[0],
    setup.Setup_Name || "Setup",
    setup.Pair || "BTC/USDT",
    setup.Screenshot_Drive_URL || "",
    JSON.stringify(setup.Rules_Checklist || []),
    setup.Execution_Grade || "A",
    JSON.stringify(setup.Mistakes_Made || []),
    setup.Notes || "",
    setup.Timeframe || "15m"
  ];
  sheet.appendRow(row);
  return setup;
}

function handleEditPlaybook(ss, setup) {
  var sheet = ss.getSheetByName("Playbook");
  if (!sheet) return setup;
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(setup.Setup_ID)) {
      var rowIdx = i + 1;
      var row = [
        setup.Setup_ID,
        setup.Date || new Date().toISOString().split('T')[0],
        setup.Setup_Name,
        setup.Pair,
        setup.Screenshot_Drive_URL || "",
        JSON.stringify(setup.Rules_Checklist || []),
        setup.Execution_Grade || "A",
        JSON.stringify(setup.Mistakes_Made || []),
        setup.Notes || "",
        setup.Timeframe || "15m"
      ];
      sheet.getRange(rowIdx, 1, 1, row.length).setValues([row]);
      return setup;
    }
  }
  return handleAddPlaybook(ss, setup);
}

function handleDeletePlaybook(ss, setupId) {
  var sheet = ss.getSheetByName("Playbook");
  if (!sheet) return;
  var data = sheet.getDataRange().getValues();
  for (var i = data.length - 1; i >= 1; i--) {
    if (String(data[i][0]) === String(setupId)) {
      sheet.deleteRow(i + 1);
      return;
    }
  }
}

function handleScreenshotUpload(base64Data, fileName, setupId, ss) {
  if (!base64Data) return "";
  var contentType = "image/png";
  var stripped = base64Data;
  if (base64Data.indexOf("data:") === 0) {
    var parts = base64Data.split(",");
    var mimePart = parts[0].match(/:(.*?);/);
    if (mimePart && mimePart[1]) contentType = mimePart[1];
    stripped = parts[1];
  }
  var decoded = Utilities.base64Decode(stripped);
  var blob = Utilities.newBlob(decoded, contentType, fileName || ("Screenshot_" + (setupId || "trade") + ".png"));
  
  var folders = DriveApp.getFoldersByName(SCREENSHOT_FOLDER_NAME);
  var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(SCREENSHOT_FOLDER_NAME);
  folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return "https://drive.google.com/uc?export=view&id=" + file.getId();
}

function doGet(e) {
  try {
    var ss = getSpreadsheet();
    initSheets(ss);
    var params = (e && e.parameter) ? e.parameter : {};
    var action = params.action || "ping";

    switch (action) {
      case "ping":
        return createJsonResponse({ success: true, message: "SniperJournal GAS API is live!" });
      case "getTrades":
        return createJsonResponse({ success: true, data: fetchTrades(ss) });
      case "getPlaybook":
        return createJsonResponse({ success: true, data: fetchPlaybook(ss) });
      default:
        return createJsonResponse({ success: false, error: "Unknown action: " + action });
    }
  } catch (err) {
    return createJsonResponse({ success: false, error: err.toString() });
  }
}

function doPost(e) {
  try {
    var ss = getSpreadsheet();
    initSheets(ss);
    
    var contents = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    var postData = JSON.parse(contents);
    var action = postData.action;

    switch (action) {
      case "addTrade":
        var t = handleAddTrade(ss, postData.trade);
        return createJsonResponse({ success: true, data: t });
      case "editTrade":
        var et = handleEditTrade(ss, postData.trade);
        return createJsonResponse({ success: true, data: et });
      case "deleteTrade":
        handleDeleteTrade(ss, postData.tradeId);
        return createJsonResponse({ success: true });
      case "batchDeleteTrades":
        handleBatchDeleteTrades(ss, postData.tradeIds);
        return createJsonResponse({ success: true });
      case "importCSV":
        var imp = handleBulkImportTrades(ss, postData.trades);
        return createJsonResponse({ success: true, data: imp });
      case "addPlaybook":
        var pb = handleAddPlaybook(ss, postData.setup);
        return createJsonResponse({ success: true, data: pb });
      case "editPlaybook":
        var epb = handleEditPlaybook(ss, postData.setup);
        return createJsonResponse({ success: true, data: epb });
      case "deletePlaybook":
        handleDeletePlaybook(ss, postData.setupId);
        return createJsonResponse({ success: true });
      case "uploadScreenshot":
        var url = handleScreenshotUpload(postData.base64Data, postData.fileName, postData.setupId, ss);
        return createJsonResponse({ success: true, driveUrl: url });
      default:
        return createJsonResponse({ success: false, error: "Unknown action: " + action });
    }
  } catch (err) {
    return createJsonResponse({ success: false, error: err.toString() });
  }
}`;

  const handleTestConnection = async () => {
    setTestStatus({ tested: false, success: false, message: '', loading: true });
    const res = await ApiService.testGasConnection(gasUrl);
    setTestStatus({
      tested: true,
      success: res.success,
      message: res.message,
      loading: false,
    });
  };

  const handleSaveConfig = () => {
    ApiService.setGasUrl(gasUrl, isRemoteEnabled);
    onRefreshAllData();
    alert('Google Apps Script configuration saved successfully!');
  };

  const handleSyncLocalToGas = async () => {
    setSyncStatus({ loading: true, message: 'Syncing all records to Google Sheets...' });
    const res = await ApiService.pushAllLocalTradesToGas();
    setSyncStatus({
      loading: false,
      message: res.message,
      success: res.success,
    });
    if (res.success) {
      onRefreshAllData();
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(gasScriptCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div id="gas-hub-view" className="space-y-6">
      {/* Top Sticky Navigation Bar */}
      {onClose && (
        <div className="flex items-center justify-between bg-slate-900/90 border border-slate-700/80 rounded-2xl px-5 py-3.5 backdrop-blur-md sticky top-0 z-20 shadow-xl">
          <button
            onClick={onClose}
            className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-all shadow-lg shadow-emerald-500/20 cursor-pointer active:scale-98"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
            <span>Back to Trading Journal</span>
          </button>

          <span className="text-xs text-slate-400 font-medium hidden sm:inline-block">
            Press <kbd className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[11px] text-slate-300">ESC</kbd> or click to return
          </span>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
            title="Close Settings (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Header */}
      <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-white tracking-tight">Google Sheets & GAS REST API Hub</h2>
            <span
              className={`font-mono text-xs px-2.5 py-0.5 rounded-full border font-semibold ${
                isRemoteEnabled && gasUrl
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
              }`}
            >
              {isRemoteEnabled && gasUrl ? 'LIVE GOOGLE SHEETS MODE' : 'LOCAL PERSISTENCE MODE'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Connect your own Google Sheet workbook via a serverless Google Apps Script Web App REST API
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (confirm('Reset local database to initial institutional demo trades & setups?')) {
                onResetDemoData();
              }
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5 text-amber-400" />
            <span>Reset Sample Demo Data</span>
          </button>

          {onClose && (
            <button
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          )}
        </div>
      </div>

      {/* Connection Endpoint Configuration Card */}
      <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <span className="text-sm font-bold text-white tracking-wide flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-400" /> Web App Endpoint Configuration
          </span>
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isRemoteEnabled}
              onChange={(e) => setIsRemoteEnabled(e.target.checked)}
              className="rounded bg-slate-900 border-slate-700 text-emerald-500 focus:ring-emerald-500 h-4 w-4"
            />
            <span className="font-semibold">Enable Live Google Sheets Sync</span>
          </label>
        </div>

        <div className="space-y-3">
          <label className="block text-xs font-semibold text-slate-300 uppercase">
            Google Apps Script Web App URL
          </label>
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <input
              type="url"
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              value={gasUrl}
              onChange={(e) => setGasUrl(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
            />
            <button
              onClick={handleTestConnection}
              disabled={testStatus.loading || !gasUrl}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold shrink-0 flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RotateCw className={`w-3.5 h-3.5 ${testStatus.loading ? 'animate-spin text-emerald-400' : ''}`} />
              <span>Test Ping</span>
            </button>
            <button
              onClick={handleSaveConfig}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 shrink-0 transition-all cursor-pointer"
            >
              Save Endpoint
            </button>
          </div>
        </div>

        {/* Sync Local Trades to Sheet Action */}
        <div className="pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-slate-200 block">Push Existing Trades to Google Sheets</span>
            <span className="text-[11px] text-slate-400">Sync all trades currently saved in local storage directly into your workbook rows</span>
          </div>
          <button
            onClick={handleSyncLocalToGas}
            disabled={syncStatus?.loading || !isRemoteEnabled || !gasUrl}
            className="px-4 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold shrink-0 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RotateCw className={`w-3.5 h-3.5 ${syncStatus?.loading ? 'animate-spin text-emerald-400' : ''}`} />
            <span>{syncStatus?.loading ? 'Syncing...' : 'Sync All Trades to Google Sheets'}</span>
          </button>
        </div>

        {/* Sync Status Feedback */}
        {syncStatus && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2.5 ${
              syncStatus.success
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}
          >
            {syncStatus.success ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <span>{syncStatus.message}</span>
          </div>
        )}

        {/* Test Result Feedback */}
        {testStatus.tested && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
              testStatus.success
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-red-500/10 border-red-500/30 text-red-300'
            }`}
          >
            {testStatus.success ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            )}
            <div>
              <span className="font-bold block">
                {testStatus.success ? 'Connection Verified' : 'Connection Notice'}
              </span>
              <p className="mt-0.5 leading-relaxed">{testStatus.message}</p>
            </div>
          </div>
        )}
      </div>

      {/* Crucial Deployment Notice for Existing Deployments */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-5 text-xs text-amber-200 space-y-2">
        <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Important: How to update Google Apps Script code correctly</span>
        </div>
        <p className="text-slate-300 leading-relaxed">
          Google Apps Script requires creating a <strong className="text-amber-300">New Version</strong> when updating code, otherwise it keeps executing the old script version:
        </p>
        <ol className="list-decimal list-inside space-y-1 text-slate-300 pl-1">
          <li>Copy the updated complete <code className="text-emerald-400 bg-slate-900 px-1 py-0.5 rounded">code.gs</code> from below.</li>
          <li>In your Google Sheet, open <strong className="text-white">Extensions → Apps Script</strong> and replace the entire editor contents.</li>
          <li>Click <strong className="text-white">Save (Floppy Disk icon)</strong>.</li>
          <li>
            Click <strong className="text-amber-300">Deploy → Manage deployments</strong>, click the <strong className="text-white">Pencil icon (Edit)</strong>, change Version to <strong className="text-emerald-400">"New version"</strong>, and click <strong className="text-white">Deploy</strong>.
          </li>
        </ol>
      </div>

      {/* 3-Step Setup Tutorial & Database Architecture */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Step 1 */}
        <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-bold text-xs font-mono mb-3">
            1
          </div>
          <h3 className="font-bold text-white text-sm mb-1.5">Open Google Sheet Workbook</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Create a blank Google Sheet (e.g. named <strong className="text-slate-200">"SniperJournal_DB"</strong>). Go to <strong className="text-slate-200">Extensions → Apps Script</strong> in the top menu.
          </p>
        </div>

        {/* Step 2 */}
        <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5">
          <div className="w-7 h-7 rounded-lg bg-teal-500/20 text-teal-300 border border-teal-500/30 flex items-center justify-center font-bold text-xs font-mono mb-3">
            2
          </div>
          <h3 className="font-bold text-white text-sm mb-1.5">Paste <code className="text-emerald-400">code.gs</code> Backend</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Copy the full Apps Script code below and paste it into the editor. The script auto-creates the <strong className="text-slate-200">Trades</strong>, <strong className="text-slate-200">Playbook</strong>, and <strong className="text-slate-200">Daily_Summary</strong> sheets with correct headers.
          </p>
        </div>

        {/* Step 3 */}
        <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5">
          <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 flex items-center justify-center font-bold text-xs font-mono mb-3">
            3
          </div>
          <h3 className="font-bold text-white text-sm mb-1.5">Deploy Web App (60s)</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Click <strong className="text-slate-200">Deploy → New deployment</strong>. Select type <strong className="text-slate-200">Web app</strong>. Set <strong className="text-slate-200">Execute as: Me</strong> and <strong className="text-emerald-400">Who has access: Anyone</strong>. Copy the Web App URL and paste above!
          </p>
        </div>
      </div>

      {/* Complete code.gs Viewer */}
      <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileCode className="w-4 h-4 text-emerald-400" />
            <span className="text-sm font-bold text-white">Google Apps Script Source Code (`code.gs`)</span>
          </div>

          <button
            onClick={handleCopyCode}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedCode ? 'Copied to Clipboard!' : 'Copy code.gs'}</span>
          </button>
        </div>

        <div className="relative rounded-xl border border-slate-800 bg-slate-950 p-4 max-h-96 overflow-y-auto">
          <pre className="text-xs text-slate-300 font-mono leading-relaxed whitespace-pre">
            {gasScriptCode}
          </pre>
        </div>
      </div>

      {/* Bottom Return Action Bar */}
      {onClose && (
        <div className="bg-[#131B2E] border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <p className="text-xs text-slate-400">
            Finished configuring? Return to your live trading journal.
          </p>
          <button
            onClick={onClose}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-all shadow-lg shadow-emerald-500/20 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
            <span>Return to Trading Journal</span>
          </button>
        </div>
      )}
    </div>
  );
};
