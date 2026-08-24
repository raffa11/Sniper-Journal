import { Trade, PlaybookSetup, DashboardStats, CalendarDayData } from '../types/journal';

export const INITIAL_PLAYBOOK: PlaybookSetup[] = [
  {
    Setup_ID: 'SET-001',
    Date: '2026-08-15',
    Setup_Name: 'Liquidity Sweep + Fair Value Gap (FVG)',
    Pair: 'EUR/USD',
    Screenshot_Drive_URL: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=800&q=80',
    Rules_Checklist: [
      { id: 'r1', text: 'Higher timeframe liquidity pool swept (Asia/London high/low)', passed: true },
      { id: 'r2', text: 'Market Structure Shift (MSS) with displacement on 5m/15m', passed: true },
      { id: 'r3', text: 'Optimal Trade Entry (OTE) retracement into 50%-62% FVG', passed: true },
      { id: 'r4', text: 'Minimum 1:2.5 Risk-to-Reward ratio to opposing swing liquidity', passed: true }
    ],
    Execution_Grade: 'A',
    Mistakes_Made: ['Slightly early entry before candle close'],
    Notes: 'High probability setup during London Open killzone (07:00 - 10:00 UTC). Clean displacement.',
    Win_Rate_Estimate: 74,
    Timeframe: '15m'
  },
  {
    Setup_ID: 'SET-002',
    Date: '2026-08-16',
    Setup_Name: 'Opening Range Breakout (ORB) + VWAP Retest',
    Pair: 'NAS100',
    Screenshot_Drive_URL: 'https://images.unsplash.com/photo-1642543492481-44e81e3914a7?auto=format&fit=crop&w=800&q=80',
    Rules_Checklist: [
      { id: 'r1', text: 'Wait for 15-minute Initial Balance (IB) high and low to form', passed: true },
      { id: 'r2', text: 'Volume spike breakout above/below session VWAP', passed: true },
      { id: 'r3', text: 'Pullback test holds VWAP with wick rejection', passed: true },
      { id: 'r4', text: 'Stop Loss strictly placed behind VWAP swing pivot', passed: true }
    ],
    Execution_Grade: 'A',
    Mistakes_Made: [],
    Notes: 'NYSE 09:30 - 10:30 EST session. Excellent momentum follow-through.',
    Win_Rate_Estimate: 68,
    Timeframe: '5m'
  },
  {
    Setup_ID: 'SET-003',
    Date: '2026-08-18',
    Setup_Name: 'BTC Wyckoff Spring & Accumulation Break',
    Pair: 'BTC/USDT',
    Screenshot_Drive_URL: 'https://images.unsplash.com/photo-1621416894569-0f39ed31d247?auto=format&fit=crop&w=800&q=80',
    Rules_Checklist: [
      { id: 'r1', text: 'Range bound trading range (TR) for at least 48 hours', passed: true },
      { id: 'r2', text: 'Spring below support with quick reclaim and high volume', passed: true },
      { id: 'r3', text: 'Sign of Strength (SOS) break above minor resistance', passed: true },
      { id: 'r4', text: 'Entry on Last Point of Support (LPS)', passed: false }
    ],
    Execution_Grade: 'B',
    Mistakes_Made: ['FOMO chase after initial breakout instead of waiting for LPS retest'],
    Notes: 'Profitable but execution discipline slipped on entry price.',
    Win_Rate_Estimate: 62,
    Timeframe: '1h'
  },
  {
    Setup_ID: 'SET-004',
    Date: '2026-08-20',
    Setup_Name: 'Gold (XAU/USD) Daily Orderblock Rejection',
    Pair: 'XAU/USD',
    Screenshot_Drive_URL: 'https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&w=800&q=80',
    Rules_Checklist: [
      { id: 'r1', text: 'Daily unmitigated bullish orderblock reaction', passed: true },
      { id: 'r2', text: '4H trend alignment (making higher lows)', passed: true },
      { id: 'r3', text: 'London Fix news volatility absorption', passed: true },
      { id: 'r4', text: 'Risk defined to max 1.5% account equity', passed: true }
    ],
    Execution_Grade: 'A',
    Mistakes_Made: [],
    Notes: 'Textbook institutional orderblock tap. Captured 1:3.8 RR.',
    Win_Rate_Estimate: 80,
    Timeframe: '4h'
  }
];

// No random or fake mock trades are preloaded — the user alone records and manages their trade executions
export const INITIAL_TRADES: Trade[] = [];

/**
 * Calculate client-side Dashboard Stats exactly mirroring Google Apps Script calculation
 */
export function computeDashboardStats(trades: Trade[]): DashboardStats {
  if (!trades || trades.length === 0) {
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

  let netProfit = 0;
  let grossProfit = 0;
  let totalFees = 0;
  let grossWins = 0;
  let grossLosses = 0;
  let winCount = 0;
  let lossCount = 0;
  let breakEvenCount = 0;
  let executedCount = 0;
  let missedCount = 0;
  let errorCount = 0;
  let totalWinAmount = 0;
  let totalLossAmount = 0;
  let largestWin = 0;
  let largestLoss = 0;
  let totalRR = 0;
  const pnlArray: number[] = [];

  // Streak calculation (in chronological order)
  const chron = [...trades].sort((a, b) => new Date(a.Date_Time).getTime() - new Date(b.Date_Time).getTime());
  let maxWinStreak = 0;
  let maxLossStreak = 0;
  let curWin = 0;
  let curLoss = 0;

  for (const t of chron) {
    const pnl = Number(t.Net_PnL) || 0;
    if (pnl > 0.001) {
      curWin++;
      curLoss = 0;
      if (curWin > maxWinStreak) maxWinStreak = curWin;
    } else if (pnl < -0.001) {
      curLoss++;
      curWin = 0;
      if (curLoss > maxLossStreak) maxLossStreak = curLoss;
    } else {
      curWin = 0;
      curLoss = 0;
    }
  }

  const currentStreakType: 'WIN' | 'LOSS' | 'NONE' = curWin > 0 ? 'WIN' : (curLoss > 0 ? 'LOSS' : 'NONE');
  const currentStreakCount = curWin > 0 ? curWin : curLoss;

  for (const t of trades) {
    const net = Number(t.Net_PnL) || 0;
    const gross = Number(t.Gross_PnL) || 0;
    const fees = Number(t.Fees) || 0;
    const rr = Number(t.Risk_Reward) || 0;

    if (t.Status === 'Executed') executedCount++;
    else if (t.Status === 'Missed') missedCount++;
    else if (t.Status === 'Error') errorCount++;

    netProfit += net;
    grossProfit += gross;
    totalFees += fees;
    totalRR += rr;
    pnlArray.push(net);

    if (net > 0.001) {
      winCount++;
      grossWins += net;
      totalWinAmount += net;
      if (net > largestWin) largestWin = net;
    } else if (net < -0.001) {
      lossCount++;
      grossLosses += Math.abs(net);
      totalLossAmount += Math.abs(net);
      if (net < largestLoss) largestLoss = net;
    } else {
      breakEvenCount++;
    }
  }

  const totalTrades = trades.length;
  const winRate = totalTrades > 0 ? (winCount / totalTrades) * 100 : 0;
  const profitFactor = grossLosses > 0 ? (grossWins / grossLosses) : (grossWins > 0 ? 99.9 : 0);
  const avgWin = winCount > 0 ? totalWinAmount / winCount : 0;
  const avgLoss = lossCount > 0 ? totalLossAmount / lossCount : 0;

  const winProb = winRate / 100;
  const lossProb = lossCount > 0 ? lossCount / totalTrades : 0;
  const expectancy = (winProb * avgWin) - (lossProb * avgLoss);
  const avgRR = totalTrades > 0 ? totalRR / totalTrades : 0;

  // SQN calculation
  const meanPnL = netProfit / totalTrades;
  let varianceSum = 0;
  for (const p of pnlArray) {
    varianceSum += Math.pow(p - meanPnL, 2);
  }
  const stdDev = totalTrades > 1 ? Math.sqrt(varianceSum / (totalTrades - 1)) : 1;
  const sqn = stdDev > 0 ? Math.sqrt(totalTrades) * (meanPnL / stdDev) : 0;

  let sqnRating: 'Holy Grail' | 'Superb' | 'Good' | 'Average' | 'Poor' = 'Average';
  if (sqn >= 7.0) sqnRating = 'Holy Grail';
  else if (sqn >= 3.0) sqnRating = 'Superb';
  else if (sqn >= 2.0) sqnRating = 'Good';
  else if (sqn >= 1.0) sqnRating = 'Average';
  else sqnRating = 'Poor';

  const sharpeApprox = stdDev > 0 ? (meanPnL / stdDev) * Math.sqrt(252) : 0;

  return {
    Net_Profit: Math.round(netProfit * 100) / 100,
    Gross_Profit: Math.round(grossProfit * 100) / 100,
    Total_Fees: Math.round(totalFees * 100) / 100,
    Win_Rate: Math.round(winRate * 10) / 10,
    Profit_Factor: Math.round(profitFactor * 100) / 100,
    Expectancy: Math.round(expectancy * 100) / 100,
    Total_Trades: totalTrades,
    Executed_Trades: executedCount,
    Missed_Trades: missedCount,
    Error_Trades: errorCount,
    Win_Count: winCount,
    Loss_Count: lossCount,
    BreakEven_Count: breakEvenCount,
    Avg_Win: Math.round(avgWin * 100) / 100,
    Avg_Loss: Math.round(avgLoss * 100) / 100,
    Largest_Win: Math.round(largestWin * 100) / 100,
    Largest_Loss: Math.round(largestLoss * 100) / 100,
    Avg_Risk_Reward: Math.round(avgRR * 100) / 100,
    Max_Win_Streak: maxWinStreak,
    Max_Loss_Streak: maxLossStreak,
    Current_Streak: {
      type: currentStreakType,
      count: currentStreakCount
    },
    SQN: Math.round(sqn * 100) / 100,
    SQN_Rating: sqnRating,
    Sharpe_Ratio_Approx: Math.round(sharpeApprox * 100) / 100
  };
}

/**
 * Group trades into Calendar Day items
 */
export function computeCalendarData(trades: Trade[]): CalendarDayData[] {
  const dayMap: Record<string, CalendarDayData> = {};

  for (const t of trades) {
    const dateStr = t.Date_Time ? t.Date_Time.split('T')[0] : '';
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

    const net = Number(t.Net_PnL) || 0;
    const gross = Number(t.Gross_PnL) || 0;

    dayMap[dateStr].netPnL += net;
    dayMap[dateStr].grossPnL += gross;
    dayMap[dateStr].tradeCount += 1;
    dayMap[dateStr].trades.push(t);

    if (net > 0.001) dayMap[dateStr].winCount += 1;
    else if (net < -0.001) dayMap[dateStr].lossCount += 1;
  }

  const result = Object.values(dayMap).map(d => ({
    ...d,
    netPnL: Math.round(d.netPnL * 100) / 100,
    grossPnL: Math.round(d.grossPnL * 100) / 100,
  }));

  result.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  return result;
}
