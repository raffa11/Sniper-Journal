/**
 * SniperJournal - Core Data Structures & Interfaces
 */

export type TradeSide = 'Long' | 'Short';

export type TradeStatus = 'Executed' | 'Missed' | 'Error';

export type ExecutionGrade = 'A' | 'B' | 'C' | 'D';

export interface Trade {
  Trade_ID: string;
  Date_Time: string; // ISO string e.g. "2026-08-20T14:30:00"
  Pair: string;      // e.g. "EUR/USD", "BTC/USDT", "NAS100", "XAU/USD"
  Side: TradeSide;
  Leverage: number;  // e.g. 1, 10, 50, 100
  Entry_Price: number;
  Exit_Price: number;
  Position_Size: number; // units or contracts
  Gross_PnL: number;     // $ amount
  Net_PnL: number;       // $ amount (Gross - Fees)
  Risk_Reward: number;   // e.g. 2.5 (1:2.5)
  Fees: number;          // $ commission, swap, spread
  Status: TradeStatus;
  Notes: string;
  Setup_Name?: string;   // Optional link to Playbook Setup
}

export interface RuleItem {
  id: string;
  text: string;
  passed: boolean;
}

export interface PlaybookSetup {
  Setup_ID: string;
  Date: string;
  Setup_Name: string;
  Pair: string;
  Screenshot_Drive_URL: string;
  Rules_Checklist: RuleItem[]; // Parsed from JSON string in Sheet
  Execution_Grade: ExecutionGrade;
  Mistakes_Made: string[];      // e.g. ["FOMO Entry", "Moved Stop Loss early"]
  Notes: string;
  Win_Rate_Estimate?: number;
  Timeframe?: string;           // e.g. "5m", "15m", "4h"
}

export interface DailySummary {
  Date: string; // YYYY-MM-DD
  Total_Trades: number;
  Win_Count: number;
  Loss_Count: number;
  BreakEven_Count: number;
  Net_PnL: number;
  Gross_PnL: number;
  Total_Fees: number;
  Consistency_Score: number; // 0 - 100 score based on plan compliance and RR
  Trades_List?: Trade[];
}

export interface DashboardStats {
  Net_Profit: number;
  Gross_Profit: number;
  Total_Fees: number;
  Win_Rate: number;        // Percentage (0 - 100)
  Profit_Factor: number;   // Gross Wins / Abs(Gross Losses)
  Expectancy: number;      // (Win% * AvgWin) - (Loss% * AvgLoss) in $
  Total_Trades: number;
  Executed_Trades: number;
  Missed_Trades: number;
  Error_Trades: number;
  Win_Count: number;
  Loss_Count: number;
  BreakEven_Count: number;
  Avg_Win: number;
  Avg_Loss: number;
  Largest_Win: number;
  Largest_Loss: number;
  Avg_Risk_Reward: number;
  Max_Win_Streak: number;
  Max_Loss_Streak: number;
  Current_Streak: {
    type: 'WIN' | 'LOSS' | 'NONE';
    count: number;
  };
  SQN: number;             // System Quality Number = sqrt(N) * (Mean PnL / StdDev PnL)
  SQN_Rating: 'Holy Grail' | 'Superb' | 'Good' | 'Average' | 'Poor';
  Sharpe_Ratio_Approx: number;
}

export interface CalendarDayData {
  date: string; // YYYY-MM-DD
  netPnL: number;
  grossPnL: number;
  tradeCount: number;
  winCount: number;
  lossCount: number;
  trades: Trade[];
}

export interface CSVImportResult {
  validTrades: Trade[];
  flaggedTrades: {
    row: number;
    raw: Record<string, any>;
    reason: string;
    trade?: Partial<Trade>;
  }[];
  totalParsed: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  timestamp?: string;
}

export type ActiveTab = 'dashboard' | 'calendar' | 'playbook' | 'trades';
