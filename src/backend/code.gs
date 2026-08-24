/**
 * ==============================================================================
 * SniperJournal - Google Apps Script (GAS) Serverless Web App REST API
 * ==============================================================================
 * 
 * Google Sheets Database Architecture:
 * 1. "Trades" Sheet:
 *    [Trade_ID, Date_Time, Pair, Side, Leverage, Entry_Price, Exit_Price, Position_Size, Gross_PnL, Net_PnL, Risk_Reward, Fees, Status, Notes, Setup_Name]
 * 
 * 2. "Playbook" Sheet:
 *    [Setup_ID, Date, Setup_Name, Pair, Screenshot_Drive_URL, Rules_Checklist, Execution_Grade, Mistakes_Made, Notes, Timeframe]
 * 
 * 3. "Daily_Summary" Sheet:
 *    [Date, Total_Trades, Win_Count, Loss_Count, BreakEven_Count, Net_PnL, Gross_PnL, Total_Fees, Consistency_Score]
 * 
 * Deploy as Web App:
 * - Execute as: "Me" (your Google Account)
 * - Who has access: "Anyone" (allows frontend web client to access without OAuth friction)
 * ==============================================================================
 */

// Configuration
var SPREADSHEET_ID = ""; // Leave blank to use active spreadsheet when container-bound, or insert your Spreadsheet ID
var SCREENSHOT_FOLDER_NAME = "SniperJournal_Screenshots";

/**
 * Get active spreadsheet object
 */
function getSpreadsheet() {
  if (SPREADSHEET_ID && SPREADSHEET_ID.trim() !== "") {
    return SpreadsheetApp.openById(SPREADSHEET_ID);
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

/**
 * Standard JSON Response Builder with proper headers
 */
function createJsonResponse(data) {
  var output = ContentService.createTextOutput(JSON.stringify(data));
  output.setMimeType(ContentService.MimeType.JSON);
  return output;
}

/**
 * Auto-initialize sheets with structured headers if they don't exist
 */
function initSheets(ss) {
  if (!ss) ss = getSpreadsheet();
  
  // 1. Trades Sheet
  var tradesSheet = ss.getSheetByName("Trades");
  if (!tradesSheet) {
    tradesSheet = ss.insertSheet("Trades");
    tradesSheet.appendRow([
      "Trade_ID", "Date_Time", "Pair", "Side", "Leverage", 
      "Entry_Price", "Exit_Price", "Position_Size", "Gross_PnL", 
      "Net_PnL", "Risk_Reward", "Fees", "Status", "Notes", "Setup_Name"
    ]);
    tradesSheet.getRange(1, 1, 1, 15).setBackground("#1E293B").setFontColor("#F8FAFC").setFontWeight("bold");
    tradesSheet.setFrozenRows(1);
  }

  // 2. Playbook Sheet
  var playbookSheet = ss.getSheetByName("Playbook");
  if (!playbookSheet) {
    playbookSheet = ss.insertSheet("Playbook");
    playbookSheet.appendRow([
      "Setup_ID", "Date", "Setup_Name", "Pair", 
      "Screenshot_Drive_URL", "Rules_Checklist", "Execution_Grade", 
      "Mistakes_Made", "Notes", "Timeframe"
    ]);
    playbookSheet.getRange(1, 1, 1, 10).setBackground("#1E293B").setFontColor("#F8FAFC").setFontWeight("bold");
    playbookSheet.setFrozenRows(1);
  }

  // 3. Daily_Summary Sheet
  var summarySheet = ss.getSheetByName("Daily_Summary");
  if (!summarySheet) {
    summarySheet = ss.insertSheet("Daily_Summary");
    summarySheet.appendRow([
      "Date", "Total_Trades", "Win_Count", "Loss_Count", "BreakEven_Count", 
      "Net_PnL", "Gross_PnL", "Total_Fees", "Consistency_Score"
    ]);
    summarySheet.getRange(1, 1, 1, 9).setBackground("#1E293B").setFontColor("#F8FAFC").setFontWeight("bold");
    summarySheet.setFrozenRows(1);
  }
}

/**
 * ==============================================================================
 * GET Request Handler (doGet)
 * ==============================================================================
 */
function doGet(e) {
  try {
    var ss = getSpreadsheet();
    initSheets(ss);
    
    var params = (e && e.parameter) ? e.parameter : {};
    var action = params.action || "getDashboardStats";

    switch (action) {
      case "ping":
        return createJsonResponse({
          success: true,
          message: "SniperJournal Google Apps Script API is live!",
          timestamp: new Date().toISOString()
        });

      case "getTrades":
        var trades = fetchTrades(ss);
        return createJsonResponse({
          success: true,
          data: trades,
          count: trades.length
        });

      case "getDashboardStats":
        var stats = calculateDashboardStats(ss);
        return createJsonResponse({
          success: true,
          data: stats
        });

      case "getCalendarData":
        var calendarData = calculateCalendarData(ss);
        return createJsonResponse({
          success: true,
          data: calendarData
        });

      case "getPlaybook":
        var playbook = fetchPlaybook(ss);
        return createJsonResponse({
          success: true,
          data: playbook,
          count: playbook.length
        });

      case "init":
        return createJsonResponse({
          success: true,
          message: "Database sheets initialized successfully."
        });

      default:
        return createJsonResponse({
          success: false,
          error: "Unknown action: " + action
        });
    }
  } catch (error) {
    return createJsonResponse({
      success: false,
      error: error.toString(),
      stack: error.stack
    });
  }
}

/**
 * ==============================================================================
 * POST Request Handler (doPost)
 * ==============================================================================
 */
function doPost(e) {
  try {
    var ss = getSpreadsheet();
    initSheets(ss);

    var postData;
    if (e.postData && e.postData.contents) {
      postData = JSON.parse(e.postData.contents);
    } else if (e.parameter) {
      postData = e.parameter;
    } else {
      throw new Error("No payload found in POST request.");
    }

    var action = postData.action;

    switch (action) {
      case "addTrade":
        var newTrade = handleAddTrade(ss, postData.trade || postData);
        updateDailySummarySheet(ss);
        return createJsonResponse({
          success: true,
          message: "Trade added successfully",
          data: newTrade
        });

      case "editTrade":
        var updatedTrade = handleEditTrade(ss, postData.trade || postData);
        updateDailySummarySheet(ss);
        return createJsonResponse({
          success: true,
          message: "Trade updated successfully",
          data: updatedTrade
        });

      case "deleteTrade":
        var tradeId = postData.tradeId || postData.Trade_ID;
        handleDeleteTrade(ss, tradeId);
        updateDailySummarySheet(ss);
        return createJsonResponse({
          success: true,
          message: "Trade deleted successfully",
          deletedId: tradeId
        });

      case "importCSV":
        var importResult = handleBulkImportTrades(ss, postData.trades || []);
        updateDailySummarySheet(ss);
        return createJsonResponse({
          success: true,
          message: "Bulk trade import completed",
          data: importResult
        });

      case "addPlaybook":
        var newSetup = handleAddPlaybook(ss, postData.setup || postData);
        return createJsonResponse({
          success: true,
          message: "Playbook setup created successfully",
          data: newSetup
        });

      case "uploadScreenshot":
        var fileUrl = handleScreenshotUpload(postData.base64Data, postData.fileName, postData.setupId, ss);
        return createJsonResponse({
          success: true,
          message: "Screenshot uploaded to Google Drive successfully",
          driveUrl: fileUrl
        });

      default:
        return createJsonResponse({
          success: false,
          error: "Unknown POST action: " + action
        });
    }
  } catch (error) {
    return createJsonResponse({
      success: false,
      error: error.toString(),
      stack: error.stack
    });
  }
}

/**
 * ==============================================================================
 * Core Data Fetching Functions
 * ==============================================================================
 */
function fetchTrades(ss) {
  var sheet = ss.getSheetByName("Trades");
  if (!sheet) return [];
  
  var data = sheet.getDataRange().getValues();
  if (data.length <= 1) return []; // Only headers

  var headers = data[0];
  var trades = [];

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (!row[0] && !row[1]) continue; // Skip empty rows

    trades.push({
      Trade_ID: String(row[0] || ("TRD-" + i)),
      Date_Time: row[1] ? (row[1] instanceof Date ? row[1].toISOString() : String(row[1])) : "",
      Pair: String(row[2] || "UNKNOWN"),
      Side: String(row[3] || "Long"),
      Leverage: Number(row[4]) || 1,
      Entry_Price: Number(row[5]) || 0,
      Exit_Price: Number(row[6]) || 0,
      Position_Size: Number(row[7]) || 0,
      Gross_PnL: Number(row[8]) || 0,
      Net_PnL: Number(row[9]) || 0,
      Risk_Reward: Number(row[10]) || 0,
      Fees: Number(row[11]) || 0,
      Status: String(row[12] || "Executed"),
      Notes: String(row[13] || ""),
      Setup_Name: String(row[14] || "")
    });
  }

  // Sort descending by Date_Time
  trades.sort(function(a, b) {
    return new Date(b.Date_Time).getTime() - new Date(a.Date_Time).getTime();
  });

  return trades;
}

function fetchPlaybook(ss) {
  var sheet = ss.getSheetByName("Playbook");
  if (!sheet) return [];

  var data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];

  var playbook = [];

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (!row[0] && !row[2]) continue;

    var rules = [];
    try {
      if (row[5]) {
        rules = typeof row[5] === 'string' ? JSON.parse(row[5]) : row[5];
      }
    } catch (e) {
      rules = [];
    }

    var mistakes = [];
    try {
      if (row[7]) {
        mistakes = typeof row[7] === 'string' && row[7].startsWith('[') ? JSON.parse(row[7]) : String(row[7]).split(',').map(function(s) { return s.trim(); }).filter(Boolean);
      }
    } catch (e) {
      mistakes = [];
    }

    playbook.push({
      Setup_ID: String(row[0] || ("SET-" + i)),
      Date: row[1] ? (row[1] instanceof Date ? row[1].toISOString().split('T')[0] : String(row[1])) : "",
      Setup_Name: String(row[2] || "Unnamed Setup"),
      Pair: String(row[3] || "All Pairs"),
      Screenshot_Drive_URL: String(row[4] || ""),
      Rules_Checklist: rules,
      Execution_Grade: String(row[6] || "A"),
      Mistakes_Made: mistakes,
      Notes: String(row[8] || ""),
      Timeframe: String(row[9] || "15m")
    });
  }

  return playbook;
}

/**
 * ==============================================================================
 * Calculation Helpers (Dashboard Stats & Calendar Aggregation)
 * ==============================================================================
 */
function calculateDashboardStats(ss) {
  var trades = fetchTrades(ss);
  
  var totalTrades = trades.length;
  if (totalTrades === 0) {
    return {
      Net_Profit: 0,
      Gross_Profit: 0,
      Total_Fees: 0,
      Win_Rate: 0,
      Profit_Factor: 0,
      Expectancy: 0,
      Total_Trades: 0,
      Executed_Trades: 0,
      Missed_Trades: 0,
      Error_Trades: 0,
      Win_Count: 0,
      Loss_Count: 0,
      BreakEven_Count: 0,
      Avg_Win: 0,
      Avg_Loss: 0,
      Largest_Win: 0,
      Largest_Loss: 0,
      Avg_Risk_Reward: 0,
      Max_Win_Streak: 0,
      Max_Loss_Streak: 0,
      Current_Streak: { type: 'NONE', count: 0 },
      SQN: 0,
      SQN_Rating: 'Average',
      Sharpe_Ratio_Approx: 0
    };
  }

  var netProfit = 0;
  var grossProfit = 0;
  var totalFees = 0;
  var grossWins = 0;
  var grossLosses = 0;
  var winCount = 0;
  var lossCount = 0;
  var breakEvenCount = 0;
  var executedCount = 0;
  var missedCount = 0;
  var errorCount = 0;
  
  var totalWinAmount = 0;
  var totalLossAmount = 0;
  var largestWin = 0;
  var largestLoss = 0;
  var totalRR = 0;
  var pnlArray = [];

  // Streak tracking (Chronological order: reverse trades)
  var chronTrades = trades.slice().reverse();
  var maxWinStreak = 0;
  var maxLossStreak = 0;
  var curWinStreak = 0;
  var curLossStreak = 0;

  for (var i = 0; i < chronTrades.length; i++) {
    var t = chronTrades[i];
    var pnl = Number(t.Net_PnL) || 0;

    if (pnl > 0.001) {
      curWinStreak++;
      curLossStreak = 0;
      if (curWinStreak > maxWinStreak) maxWinStreak = curWinStreak;
    } else if (pnl < -0.001) {
      curLossStreak++;
      curWinStreak = 0;
      if (curLossStreak > maxLossStreak) maxLossStreak = curLossStreak;
    } else {
      curWinStreak = 0;
      curLossStreak = 0;
    }
  }

  var currentStreakType = 'NONE';
  var currentStreakCount = 0;
  if (curWinStreak > 0) {
    currentStreakType = 'WIN';
    currentStreakCount = curWinStreak;
  } else if (curLossStreak > 0) {
    currentStreakType = 'LOSS';
    currentStreakCount = curLossStreak;
  }

  // Iterate all trades for metrics
  for (var j = 0; j < trades.length; j++) {
    var trade = trades[j];
    var netPnL = Number(trade.Net_PnL) || 0;
    var grossPnL = Number(trade.Gross_PnL) || 0;
    var fees = Number(trade.Fees) || 0;
    var rr = Number(trade.Risk_Reward) || 0;
    var status = trade.Status || "Executed";

    if (status === "Executed") executedCount++;
    else if (status === "Missed") missedCount++;
    else if (status === "Error") errorCount++;

    netProfit += netPnL;
    grossProfit += grossPnL;
    totalFees += fees;
    totalRR += rr;
    pnlArray.push(netPnL);

    if (netPnL > 0.001) {
      winCount++;
      grossWins += netPnL;
      totalWinAmount += netPnL;
      if (netPnL > largestWin) largestWin = netPnL;
    } else if (netPnL < -0.001) {
      lossCount++;
      grossLosses += Math.abs(netPnL);
      totalLossAmount += Math.abs(netPnL);
      if (netPnL < largestLoss) largestLoss = netPnL;
    } else {
      breakEvenCount++;
    }
  }

  var winRate = totalTrades > 0 ? (winCount / totalTrades) * 100 : 0;
  var profitFactor = grossLosses > 0 ? (grossWins / grossLosses) : (grossWins > 0 ? 99.9 : 0);
  
  var avgWin = winCount > 0 ? totalWinAmount / winCount : 0;
  var avgLoss = lossCount > 0 ? totalLossAmount / lossCount : 0;
  
  var winProb = winRate / 100;
  var lossProb = lossCount > 0 ? lossCount / totalTrades : 0;
  var expectancy = (winProb * avgWin) - (lossProb * avgLoss);

  var avgRR = totalTrades > 0 ? totalRR / totalTrades : 0;

  // Calculate SQN (System Quality Number = sqrt(N) * (Mean PnL / StdDev PnL))
  var meanPnL = netProfit / totalTrades;
  var varianceSum = 0;
  for (var k = 0; k < pnlArray.length; k++) {
    varianceSum += Math.pow(pnlArray[k] - meanPnL, 2);
  }
  var stdDev = totalTrades > 1 ? Math.sqrt(varianceSum / (totalTrades - 1)) : 1;
  var sqn = stdDev > 0 ? (Math.sqrt(totalTrades) * (meanPnL / stdDev)) : 0;

  var sqnRating = 'Average';
  if (sqn >= 7.0) sqnRating = 'Holy Grail';
  else if (sqn >= 3.0) sqnRating = 'Superb';
  else if (sqn >= 2.0) sqnRating = 'Good';
  else if (sqn >= 1.0) sqnRating = 'Average';
  else sqnRating = 'Poor';

  var sharpeApprox = stdDev > 0 ? (meanPnL / stdDev) * Math.sqrt(252) : 0;

  return {
    Net_Profit: round2(netProfit),
    Gross_Profit: round2(grossProfit),
    Total_Fees: round2(totalFees),
    Win_Rate: round2(winRate),
    Profit_Factor: round2(profitFactor),
    Expectancy: round2(expectancy),
    Total_Trades: totalTrades,
    Executed_Trades: executedCount,
    Missed_Trades: missedCount,
    Error_Trades: errorCount,
    Win_Count: winCount,
    Loss_Count: lossCount,
    BreakEven_Count: breakEvenCount,
    Avg_Win: round2(avgWin),
    Avg_Loss: round2(avgLoss),
    Largest_Win: round2(largestWin),
    Largest_Loss: round2(largestLoss),
    Avg_Risk_Reward: round2(avgRR),
    Max_Win_Streak: maxWinStreak,
    Max_Loss_Streak: maxLossStreak,
    Current_Streak: {
      type: currentStreakType,
      count: currentStreakCount
    },
    SQN: round2(sqn),
    SQN_Rating: sqnRating,
    Sharpe_Ratio_Approx: round2(sharpeApprox)
  };
}

function calculateCalendarData(ss) {
  var trades = fetchTrades(ss);
  var dayMap = {};

  for (var i = 0; i < trades.length; i++) {
    var t = trades[i];
    var dateStr = t.Date_Time ? t.Date_Time.split('T')[0] : "";
    if (!dateStr) continue;

    if (!dayMap[dateStr]) {
      dayMap[dateStr] = {
        date: dateStr,
        netPnL: 0,
        grossPnL: 0,
        tradeCount: 0,
        winCount: 0,
        lossCount: 0,
        trades: []
      };
    }

    var net = Number(t.Net_PnL) || 0;
    var gross = Number(t.Gross_PnL) || 0;

    dayMap[dateStr].netPnL += net;
    dayMap[dateStr].grossPnL += gross;
    dayMap[dateStr].tradeCount += 1;
    dayMap[dateStr].trades.push(t);

    if (net > 0.001) dayMap[dateStr].winCount += 1;
    else if (net < -0.001) dayMap[dateStr].lossCount += 1;
  }

  var result = [];
  for (var key in dayMap) {
    if (dayMap.hasOwnProperty(key)) {
      dayMap[key].netPnL = round2(dayMap[key].netPnL);
      dayMap[key].grossPnL = round2(dayMap[key].grossPnL);
      result.push(dayMap[key]);
    }
  }

  // Sort chronologically
  result.sort(function(a, b) {
    return new Date(a.date).getTime() - new Date(b.date).getTime();
  });

  return result;
}

/**
 * ==============================================================================
 * POST Handlers
 * ==============================================================================
 */
function handleAddTrade(ss, tradeData) {
  var sheet = ss.getSheetByName("Trades");
  if (!sheet) {
    initSheets(ss);
    sheet = ss.getSheetByName("Trades");
  }

  var tradeId = tradeData.Trade_ID || ("TRD-" + Utilities.getUuid().substring(0, 8).toUpperCase());
  var dateTime = tradeData.Date_Time || new Date().toISOString();
  var pair = tradeData.Pair || "EUR/USD";
  var side = tradeData.Side || "Long";
  var leverage = Number(tradeData.Leverage) || 1;
  var entryPrice = Number(tradeData.Entry_Price) || 0;
  var exitPrice = Number(tradeData.Exit_Price) || 0;
  var positionSize = Number(tradeData.Position_Size) || 0;
  var grossPnL = Number(tradeData.Gross_PnL) || 0;
  var fees = Number(tradeData.Fees) || 0;
  var netPnL = tradeData.Net_PnL !== undefined ? Number(tradeData.Net_PnL) : (grossPnL - fees);
  var riskReward = Number(tradeData.Risk_Reward) || 0;
  var status = tradeData.Status || "Executed";
  var notes = tradeData.Notes || "";
  var setupName = tradeData.Setup_Name || "";

  sheet.appendRow([
    tradeId, dateTime, pair, side, leverage,
    entryPrice, exitPrice, positionSize, grossPnL,
    netPnL, riskReward, fees, status, notes, setupName
  ]);

  return {
    Trade_ID: tradeId,
    Date_Time: dateTime,
    Pair: pair,
    Side: side,
    Leverage: leverage,
    Entry_Price: entryPrice,
    Exit_Price: exitPrice,
    Position_Size: positionSize,
    Gross_PnL: grossPnL,
    Net_PnL: netPnL,
    Risk_Reward: riskReward,
    Fees: fees,
    Status: status,
    Notes: notes,
    Setup_Name: setupName
  };
}

function handleEditTrade(ss, tradeData) {
  var sheet = ss.getSheetByName("Trades");
  if (!sheet) throw new Error("Trades sheet not found");

  var tradeId = tradeData.Trade_ID;
  if (!tradeId) throw new Error("Trade_ID is required for editing");

  var data = sheet.getDataRange().getValues();
  var rowIndex = -1;

  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(tradeId)) {
      rowIndex = i + 1; // 1-based index
      break;
    }
  }

  if (rowIndex === -1) {
    throw new Error("Trade with ID " + tradeId + " not found.");
  }

  var grossPnL = Number(tradeData.Gross_PnL) || 0;
  var fees = Number(tradeData.Fees) || 0;
  var netPnL = tradeData.Net_PnL !== undefined ? Number(tradeData.Net_PnL) : (grossPnL - fees);

  sheet.getRange(rowIndex, 1, 1, 15).setValues([[
    tradeId,
    tradeData.Date_Time || data[rowIndex - 1][1],
    tradeData.Pair || data[rowIndex - 1][2],
    tradeData.Side || data[rowIndex - 1][3],
    Number(tradeData.Leverage) || 1,
    Number(tradeData.Entry_Price) || 0,
    Number(tradeData.Exit_Price) || 0,
    Number(tradeData.Position_Size) || 0,
    grossPnL,
    netPnL,
    Number(tradeData.Risk_Reward) || 0,
    fees,
    tradeData.Status || "Executed",
    tradeData.Notes || "",
    tradeData.Setup_Name || ""
  ]]);

  return tradeData;
}

function handleDeleteTrade(ss, tradeId) {
  var sheet = ss.getSheetByName("Trades");
  if (!sheet) throw new Error("Trades sheet not found");

  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(tradeId)) {
      sheet.deleteRow(i + 1);
      return true;
    }
  }
  throw new Error("Trade ID " + tradeId + " not found to delete.");
}

function handleBulkImportTrades(ss, tradesList) {
  var sheet = ss.getSheetByName("Trades");
  if (!sheet) {
    initSheets(ss);
    sheet = ss.getSheetByName("Trades");
  }

  var validRows = [];
  var flagged = [];

  for (var i = 0; i < tradesList.length; i++) {
    var raw = tradesList[i];
    var tradeId = raw.Trade_ID || ("IMP-" + Utilities.getUuid().substring(0, 8).toUpperCase());
    var dateTime = raw.Date_Time || new Date().toISOString();
    var pair = raw.Pair || raw.Symbol || raw.Ticker || "UNKNOWN";
    var side = raw.Side || (raw.Type && raw.Type.toLowerCase().indexOf("buy") !== -1 ? "Long" : "Short");
    var leverage = Number(raw.Leverage) || 1;
    var entryPrice = Number(raw.Entry_Price || raw.Open_Price || raw.Price) || 0;
    var exitPrice = Number(raw.Exit_Price || raw.Close_Price) || 0;
    var posSize = Number(raw.Position_Size || raw.Volume || raw.Lots || raw.Qty) || 0;
    var gross = Number(raw.Gross_PnL || raw.Profit || raw.PnL) || 0;
    var fees = Number(raw.Fees || raw.Commission || raw.Swap) || 0;
    var net = raw.Net_PnL !== undefined ? Number(raw.Net_PnL) : (gross - fees);
    var rr = Number(raw.Risk_Reward || raw.RR) || 0;
    var status = raw.Status || "Executed";
    var notes = raw.Notes || raw.Comment || "Imported from file";
    var setup = raw.Setup_Name || raw.Strategy || "";

    // Validation
    if (entryPrice <= 0 || posSize <= 0) {
      status = "Error";
      flagged.push({
        row: i + 1,
        raw: raw,
        reason: "Invalid Entry Price or Position Size (must be > 0)"
      });
    }

    validRows.push([
      tradeId, dateTime, pair, side, leverage,
      entryPrice, exitPrice, posSize, gross,
      net, rr, fees, status, notes, setup
    ]);
  }

  if (validRows.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, validRows.length, 15).setValues(validRows);
  }

  return {
    importedCount: validRows.length,
    flaggedCount: flagged.length,
    flaggedList: flagged
  };
}

function handleAddPlaybook(ss, setupData) {
  var sheet = ss.getSheetByName("Playbook");
  if (!sheet) {
    initSheets(ss);
    sheet = ss.getSheetByName("Playbook");
  }

  var setupId = setupData.Setup_ID || ("SET-" + Utilities.getUuid().substring(0, 8).toUpperCase());
  var dateStr = setupData.Date || new Date().toISOString().split('T')[0];
  var name = setupData.Setup_Name || "New Playbook Setup";
  var pair = setupData.Pair || "All Pairs";
  var screenshotUrl = setupData.Screenshot_Drive_URL || "";
  var checklistJson = typeof setupData.Rules_Checklist === 'object' ? JSON.stringify(setupData.Rules_Checklist) : String(setupData.Rules_Checklist || "[]");
  var grade = setupData.Execution_Grade || "A";
  var mistakes = Array.isArray(setupData.Mistakes_Made) ? JSON.stringify(setupData.Mistakes_Made) : String(setupData.Mistakes_Made || "");
  var notes = setupData.Notes || "";
  var timeframe = setupData.Timeframe || "15m";

  sheet.appendRow([
    setupId, dateStr, name, pair,
    screenshotUrl, checklistJson, grade,
    mistakes, notes, timeframe
  ]);

  return {
    Setup_ID: setupId,
    Date: dateStr,
    Setup_Name: name,
    Pair: pair,
    Screenshot_Drive_URL: screenshotUrl,
    Rules_Checklist: setupData.Rules_Checklist,
    Execution_Grade: grade,
    Mistakes_Made: setupData.Mistakes_Made,
    Notes: notes,
    Timeframe: timeframe
  };
}

/**
 * Handle Google Drive Screenshot Upload
 */
function handleScreenshotUpload(base64Data, fileName, setupId, ss) {
  if (!base64Data) throw new Error("No base64 data provided.");
  
  // Clean base64 string
  var cleanBase64 = base64Data;
  var mimeType = "image/png";
  if (base64Data.indexOf("data:") === 0) {
    var parts = base64Data.split(",");
    var mimePart = parts[0].match(/:(.*?);/);
    if (mimePart && mimePart[1]) mimeType = mimePart[1];
    cleanBase64 = parts[1];
  }

  var decoded = Utilities.base64Decode(cleanBase64);
  var name = fileName || ("screenshot_" + (setupId || Utilities.getUuid()) + ".png");
  var blob = Utilities.newBlob(decoded, mimeType, name);

  // Get or Create Folder
  var folders = DriveApp.getFoldersByName(SCREENSHOT_FOLDER_NAME);
  var targetFolder;
  if (folders.hasNext()) {
    targetFolder = folders.next();
  } else {
    targetFolder = DriveApp.createFolder(SCREENSHOT_FOLDER_NAME);
  }

  var file = targetFolder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  
  // Use direct thumbnail / view link
  var fileId = file.getId();
  var webUrl = "https://lh3.googleusercontent.com/d/" + fileId;

  // If setupId provided, update in Playbook sheet
  if (setupId && ss) {
    var sheet = ss.getSheetByName("Playbook");
    if (sheet) {
      var data = sheet.getDataRange().getValues();
      for (var i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(setupId)) {
          sheet.getRange(i + 1, 5).setValue(webUrl);
          break;
        }
      }
    }
  }

  return webUrl;
}

/**
 * Update the Daily_Summary sheet from Trades data
 */
function updateDailySummarySheet(ss) {
  var summarySheet = ss.getSheetByName("Daily_Summary");
  if (!summarySheet) return;

  var calendarData = calculateCalendarData(ss);
  
  // Clear old rows below header
  var lastRow = summarySheet.getLastRow();
  if (lastRow > 1) {
    summarySheet.getRange(2, 1, lastRow - 1, 9).clearContent();
  }

  if (calendarData.length === 0) return;

  var rows = [];
  for (var i = 0; i < calendarData.length; i++) {
    var d = calendarData[i];
    var consistencyScore = d.tradeCount > 0 ? Math.min(100, Math.round((d.winCount / d.tradeCount) * 80 + (d.netPnL > 0 ? 20 : 0))) : 0;
    
    rows.push([
      d.date,
      d.tradeCount,
      d.winCount,
      d.lossCount,
      d.tradeCount - d.winCount - d.lossCount,
      d.netPnL,
      d.grossPnL,
      round2(d.grossPnL - d.netPnL),
      consistencyScore
    ]);
  }

  summarySheet.getRange(2, 1, rows.length, 9).setValues(rows);
}

function round2(num) {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}
