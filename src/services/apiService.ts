import { Trade, PlaybookSetup, DashboardStats, CalendarDayData, ApiResponse, CSVImportResult } from '../types/journal';
import { INITIAL_TRADES, INITIAL_PLAYBOOK, computeDashboardStats, computeCalendarData } from '../data/mockData';

const LOCAL_STORAGE_TRADES_KEY = 'sniper_journal_trades';
const LOCAL_STORAGE_PLAYBOOK_KEY = 'sniper_journal_playbook';
const LOCAL_STORAGE_DELETED_PLAYBOOK_KEY = 'sniper_journal_deleted_playbook_ids';
const LOCAL_STORAGE_GAS_URL_KEY = 'sniper_journal_gas_url';
const LOCAL_STORAGE_USE_REMOTE_KEY = 'sniper_journal_use_remote';

export function generateUniqueTradeId(): string {
  return `TRD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
}

export function generateUniqueSetupId(): string {
  return `SET-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
}

export function getDeletedPlaybookIds(): Set<string> {
  try {
    const stored = localStorage.getItem(LOCAL_STORAGE_DELETED_PLAYBOOK_KEY);
    if (!stored) return new Set<string>();
    const parsed = JSON.parse(stored);
    return new Set<string>(Array.isArray(parsed) ? parsed.map((s) => String(s).trim().toLowerCase()) : []);
  } catch {
    return new Set<string>();
  }
}

export function recordDeletedPlaybookId(setupId: string) {
  try {
    const clean = String(setupId || '').trim().toLowerCase();
    if (!clean) return;
    const set = getDeletedPlaybookIds();
    set.add(clean);
    localStorage.setItem(LOCAL_STORAGE_DELETED_PLAYBOOK_KEY, JSON.stringify(Array.from(set)));
  } catch (err) {
    console.error('Failed to record deleted setup ID:', err);
  }
}

export function unrecordDeletedPlaybookId(setupId: string) {
  try {
    const clean = String(setupId || '').trim().toLowerCase();
    if (!clean) return;
    const set = getDeletedPlaybookIds();
    set.delete(clean);
    localStorage.setItem(LOCAL_STORAGE_DELETED_PLAYBOOK_KEY, JSON.stringify(Array.from(set)));
  } catch (err) {
    console.error('Failed to unrecord deleted setup ID:', err);
  }
}

export function deduplicateTrades(trades: Trade[]): Trade[] {
  if (!Array.isArray(trades)) return [];
  const seen = new Set<string>();
  const result: Trade[] = [];

  for (let i = 0; i < trades.length; i++) {
    const t = { ...trades[i] };
    if (!t.Trade_ID || seen.has(t.Trade_ID)) {
      t.Trade_ID = generateUniqueTradeId();
    }
    seen.add(t.Trade_ID);
    result.push(t);
  }
  return result;
}

export function deduplicatePlaybook(playbook: PlaybookSetup[]): PlaybookSetup[] {
  if (!Array.isArray(playbook)) return [];
  const deletedSet = getDeletedPlaybookIds();
  const seen = new Set<string>();
  const result: PlaybookSetup[] = [];

  for (let i = 0; i < playbook.length; i++) {
    const s = { ...playbook[i] };
    const rawId = String(s.Setup_ID || '').trim();
    if (!rawId) {
      s.Setup_ID = generateUniqueSetupId();
    }
    const cleanId = String(s.Setup_ID).trim().toLowerCase();
    if (deletedSet.has(cleanId)) {
      continue; // Never include items that have been deleted
    }
    if (seen.has(cleanId)) {
      continue; // Do not duplicate identical IDs
    }
    seen.add(cleanId);
    result.push(s);
  }
  return result;
}

export class ApiService {
  private static gasUrl: string = localStorage.getItem(LOCAL_STORAGE_GAS_URL_KEY) || '';
  private static useRemote: boolean = localStorage.getItem(LOCAL_STORAGE_USE_REMOTE_KEY) === 'true';

  /**
   * Get current Web App URL
   */
  public static getGasUrl(): string {
    return this.gasUrl;
  }

  /**
   * Set and save Web App URL
   */
  public static setGasUrl(url: string, enableRemote: boolean = true) {
    this.gasUrl = url.trim();
    localStorage.setItem(LOCAL_STORAGE_GAS_URL_KEY, this.gasUrl);
    this.useRemote = enableRemote && this.gasUrl.length > 0;
    localStorage.setItem(LOCAL_STORAGE_USE_REMOTE_KEY, String(this.useRemote));
  }

  /**
   * Check if remote Google Apps Script is enabled
   */
  public static isRemoteEnabled(): boolean {
    return this.useRemote && this.gasUrl.length > 0;
  }

  public static setRemoteEnabled(enabled: boolean) {
    this.useRemote = enabled;
    localStorage.setItem(LOCAL_STORAGE_USE_REMOTE_KEY, String(enabled));
  }

  /**
   * Test connection to Google Apps Script Web App
   */
  public static async testGasConnection(url?: string): Promise<{ success: boolean; message: string }> {
    const targetUrl = (url || this.gasUrl).trim();
    if (!targetUrl) {
      return { success: false, message: 'Google Apps Script Web App URL is empty.' };
    }

    try {
      const endpoint = `${targetUrl}?action=ping`;
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      if (data.success) {
        return { success: true, message: data.message || 'Connected to Google Apps Script successfully!' };
      }
      return { success: false, message: data.error || 'Server responded with an error.' };
    } catch (err: any) {
      // If CORS or redirect issue occurs, offer helpful diagnostic
      return {
        success: false,
        message: `Connection failed: ${err.message}. Ensure your Web App is deployed with 'Execute as: Me' and 'Who has access: Anyone'.`
      };
    }
  }

  /**
   * Initialize Local Storage - defaults to empty array so only user-created trades exist
   */
  private static getLocalTrades(): Trade[] {
    const stored = localStorage.getItem(LOCAL_STORAGE_TRADES_KEY);
    if (stored === null) {
      localStorage.setItem(LOCAL_STORAGE_TRADES_KEY, JSON.stringify([]));
      return [];
    }
    try {
      const parsed = JSON.parse(stored);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return deduplicateTrades(parsed);
    } catch {
      return [];
    }
  }

  public static async clearAllTrades(): Promise<boolean> {
    this.saveLocalTrades([]);
    if (this.isRemoteEnabled()) {
      try {
        await fetch(this.gasUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'clearAllTrades'
          })
        });
      } catch (err) {
        console.warn('Failed to clear trades in Google Sheets:', err);
      }
    }
    return true;
  }

  private static saveLocalTrades(trades: Trade[]) {
    const sanitized = deduplicateTrades(trades);
    localStorage.setItem(LOCAL_STORAGE_TRADES_KEY, JSON.stringify(sanitized));
  }

  private static getLocalPlaybook(): PlaybookSetup[] {
    const stored = localStorage.getItem(LOCAL_STORAGE_PLAYBOOK_KEY);
    const deletedSet = getDeletedPlaybookIds();
    if (stored === null) {
      const sanitized = deduplicatePlaybook(INITIAL_PLAYBOOK.filter((s) => !deletedSet.has(s.Setup_ID.toLowerCase())));
      localStorage.setItem(LOCAL_STORAGE_PLAYBOOK_KEY, JSON.stringify(sanitized));
      return sanitized;
    }
    try {
      const parsed = JSON.parse(stored);
      if (!Array.isArray(parsed)) {
        return [];
      }
      const sanitized = deduplicatePlaybook(parsed);
      if (sanitized.length !== parsed.length || JSON.stringify(sanitized) !== stored) {
        localStorage.setItem(LOCAL_STORAGE_PLAYBOOK_KEY, JSON.stringify(sanitized));
      }
      return sanitized;
    } catch {
      return [];
    }
  }

  private static saveLocalPlaybook(playbook: PlaybookSetup[]) {
    const sanitized = deduplicatePlaybook(playbook);
    localStorage.setItem(LOCAL_STORAGE_PLAYBOOK_KEY, JSON.stringify(sanitized));
  }

  /**
   * ==========================================
   * TRADES API
   * ==========================================
   */
  public static async getTrades(): Promise<Trade[]> {
    if (this.isRemoteEnabled()) {
      try {
        const response = await fetch(`${this.gasUrl}?action=getTrades`);
        const json: ApiResponse<Trade[]> = await response.json();
        if (json.success && Array.isArray(json.data)) {
          const sanitized = deduplicateTrades(json.data);
          this.saveLocalTrades(sanitized); // sync local mirror
          return sanitized;
        }
      } catch (err) {
        console.warn('GAS fetch failed, falling back to local database:', err);
      }
    }
    return this.getLocalTrades();
  }

  public static async addTrade(trade: Omit<Trade, 'Trade_ID'> & { Trade_ID?: string }): Promise<Trade> {
    const tradeId = trade.Trade_ID || generateUniqueTradeId();
    const newTrade: Trade = {
      ...trade,
      Trade_ID: tradeId,
      Date_Time: trade.Date_Time || new Date().toISOString(),
      Net_PnL: trade.Net_PnL !== undefined ? trade.Net_PnL : (trade.Gross_PnL - trade.Fees),
    };

    // Update local immediately for lightning-fast UI responsiveness
    const current = this.getLocalTrades();
    const filtered = current.filter((t) => t.Trade_ID !== newTrade.Trade_ID);
    const updated = deduplicateTrades([newTrade, ...filtered]);
    this.saveLocalTrades(updated);

    if (this.isRemoteEnabled()) {
      try {
        const response = await fetch(this.gasUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // avoids preflight issue with GAS
          body: JSON.stringify({
            action: 'addTrade',
            trade: newTrade
          })
        });
        const resJson = await response.json().catch(() => null);
        if (resJson && !resJson.success) {
          console.error('GAS addTrade error returned from Apps Script:', resJson.error);
        } else {
          console.log('Trade synced successfully to Google Sheets:', newTrade.Trade_ID);
        }
      } catch (err) {
        console.warn('Failed to sync trade to Google Sheets, saved locally:', err);
      }
    }

    return newTrade;
  }

  public static async editTrade(trade: Trade): Promise<Trade> {
    const current = this.getLocalTrades();
    const updated = current.map(t => t.Trade_ID === trade.Trade_ID ? trade : t);
    this.saveLocalTrades(updated);

    if (this.isRemoteEnabled()) {
      try {
        const response = await fetch(this.gasUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'editTrade',
            trade
          })
        });
        const resJson = await response.json().catch(() => null);
        if (resJson && !resJson.success) {
          console.error('GAS editTrade error returned from Apps Script:', resJson.error);
        }
      } catch (err) {
        console.warn('Failed to update trade in Google Sheets, saved locally:', err);
      }
    }

    return trade;
  }

  public static async deleteTrade(tradeId: string): Promise<boolean> {
    const current = this.getLocalTrades();
    const updated = current.filter(t => t.Trade_ID !== tradeId);
    this.saveLocalTrades(updated);

    if (this.isRemoteEnabled()) {
      try {
        const response = await fetch(this.gasUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'deleteTrade',
            tradeId
          })
        });
        const resJson = await response.json().catch(() => null);
        if (resJson && !resJson.success) {
          console.error('GAS deleteTrade error returned from Apps Script:', resJson.error);
        }
      } catch (err) {
        console.warn('Failed to delete trade in Google Sheets, deleted locally:', err);
      }
    }

    return true;
  }

  public static async batchDeleteTrades(tradeIds: string[]): Promise<boolean> {
    const idSet = new Set(tradeIds);
    const current = this.getLocalTrades();
    const updated = current.filter(t => !idSet.has(t.Trade_ID));
    this.saveLocalTrades(updated);

    if (this.isRemoteEnabled()) {
      try {
        const response = await fetch(this.gasUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'batchDeleteTrades',
            tradeIds
          })
        });
        const resJson = await response.json().catch(() => null);
        if (resJson && !resJson.success) {
          console.error('GAS batchDeleteTrades error returned from Apps Script:', resJson.error);
        }
      } catch (err) {
        console.warn('Failed to batch delete trades in Google Sheets, deleted locally:', err);
      }
    }

    return true;
  }

  /**
   * Push all current local trades to Google Sheets (bulk sync)
   */
  public static async pushAllLocalTradesToGas(): Promise<{ success: boolean; count: number; message: string }> {
    const localTrades = this.getLocalTrades();
    if (!this.isRemoteEnabled()) {
      return { success: false, count: 0, message: 'Google Apps Script sync is not enabled or Web App URL is missing.' };
    }

    try {
      const response = await fetch(this.gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'importCSV',
          trades: localTrades
        })
      });
      const resJson = await response.json().catch(() => null);
      if (resJson && resJson.success) {
        return {
          success: true,
          count: localTrades.length,
          message: `Successfully synced ${localTrades.length} trades to your Google Sheet workbook!`
        };
      }
      return {
        success: false,
        count: 0,
        message: resJson?.error || 'Apps Script returned an unsuccessful response.'
      };
    } catch (err: any) {
      return {
        success: false,
        count: 0,
        message: `Failed to push trades: ${err.message}`
      };
    }
  }

  /**
   * Bulk Import Trades
   */
  public static async importTrades(tradesToImport: Trade[]): Promise<CSVImportResult> {
    const current = this.getLocalTrades();
    const validTrades: Trade[] = [];
    const flaggedTrades: CSVImportResult['flaggedTrades'] = [];

    tradesToImport.forEach((t, idx) => {
      if (!t.Entry_Price || t.Entry_Price <= 0 || !t.Position_Size || t.Position_Size <= 0) {
        flaggedTrades.push({
          row: idx + 1,
          raw: t,
          reason: 'Entry Price or Position Size must be greater than 0',
          trade: t
        });
      } else {
        validTrades.push(t);
      }
    });

    // Save valid ones locally
    const combined = [...validTrades, ...current];
    this.saveLocalTrades(combined);

    if (this.isRemoteEnabled()) {
      try {
        await fetch(this.gasUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'importCSV',
            trades: validTrades
          })
        });
      } catch (err) {
        console.warn('Failed to bulk sync to Google Sheets, saved locally:', err);
      }
    }

    return {
      validTrades,
      flaggedTrades,
      totalParsed: tradesToImport.length
    };
  }

  /**
   * ==========================================
   * STATS & CALENDAR
   * ==========================================
   */
  public static async getDashboardStats(): Promise<DashboardStats> {
    if (this.isRemoteEnabled()) {
      try {
        const response = await fetch(`${this.gasUrl}?action=getDashboardStats`);
        const json: ApiResponse<DashboardStats> = await response.json();
        if (json.success && json.data) {
          return json.data;
        }
      } catch (err) {
        console.warn('GAS stats fetch failed, computing locally:', err);
      }
    }
    const trades = this.getLocalTrades();
    return computeDashboardStats(trades);
  }

  public static async getCalendarData(): Promise<CalendarDayData[]> {
    if (this.isRemoteEnabled()) {
      try {
        const response = await fetch(`${this.gasUrl}?action=getCalendarData`);
        const json: ApiResponse<CalendarDayData[]> = await response.json();
        if (json.success && json.data) {
          return json.data;
        }
      } catch (err) {
        console.warn('GAS calendar fetch failed, computing locally:', err);
      }
    }
    const trades = this.getLocalTrades();
    return computeCalendarData(trades);
  }

  /**
   * ==========================================
   * PLAYBOOK API
   * ==========================================
   */
  public static async getPlaybook(): Promise<PlaybookSetup[]> {
    if (this.isRemoteEnabled()) {
      try {
        const response = await fetch(`${this.gasUrl}?action=getPlaybook`);
        const json: ApiResponse<PlaybookSetup[]> = await response.json();
        if (json.success && Array.isArray(json.data)) {
          this.saveLocalPlaybook(json.data);
          return json.data;
        }
      } catch (err) {
        console.warn('GAS playbook fetch failed, using local:', err);
      }
    }
    return this.getLocalPlaybook();
  }

  public static async addPlaybookSetup(setup: Omit<PlaybookSetup, 'Setup_ID'> & { Setup_ID?: string }): Promise<PlaybookSetup> {
    const setupId = setup.Setup_ID || `SET-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const newSetup: PlaybookSetup = {
      ...setup,
      Setup_ID: setupId,
      Date: setup.Date || new Date().toISOString().split('T')[0]
    };

    const current = this.getLocalPlaybook();
    const updated = [newSetup, ...current];
    this.saveLocalPlaybook(updated);

    if (this.isRemoteEnabled()) {
      try {
        await fetch(this.gasUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'addPlaybook',
            setup: newSetup
          })
        });
      } catch (err) {
        console.warn('Failed to add setup in Google Sheets, saved locally:', err);
      }
    }

    return newSetup;
  }

  public static async editPlaybookSetup(setup: PlaybookSetup): Promise<PlaybookSetup> {
    const current = this.getLocalPlaybook();
    const updated = current.map((s) => (s.Setup_ID === setup.Setup_ID ? setup : s));
    this.saveLocalPlaybook(updated);

    if (this.isRemoteEnabled()) {
      try {
        await fetch(this.gasUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'editPlaybook',
            setup
          })
        });
      } catch (err) {
        console.warn('Failed to update setup in Google Sheets, saved locally:', err);
      }
    }

    return setup;
  }

  public static async deletePlaybookSetup(setupId: string): Promise<boolean> {
    const current = this.getLocalPlaybook();
    const updated = current.filter((s) => s.Setup_ID !== setupId);
    this.saveLocalPlaybook(updated);

    if (this.isRemoteEnabled()) {
      try {
        await fetch(this.gasUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'deletePlaybook',
            setupId
          })
        });
      } catch (err) {
        console.warn('Failed to delete setup in Google Sheets, deleted locally:', err);
      }
    }

    return true;
  }

  public static async uploadScreenshot(base64Data: string, fileName: string, setupId?: string): Promise<string> {
    if (this.isRemoteEnabled()) {
      try {
        const response = await fetch(this.gasUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'uploadScreenshot',
            base64Data,
            fileName,
            setupId
          })
        });
        const res = await response.json();
        if (res.driveUrl) return res.driveUrl;
      } catch (err) {
        console.warn('Google Drive upload failed, falling back to base64 preview URL:', err);
      }
    }
    // Return base64 URL directly if offline or local
    return base64Data;
  }

  /**
   * Reset local storage to initial mock sample data
   */
  public static resetToDemoData() {
    localStorage.setItem(LOCAL_STORAGE_TRADES_KEY, JSON.stringify(INITIAL_TRADES));
    localStorage.setItem(LOCAL_STORAGE_PLAYBOOK_KEY, JSON.stringify(INITIAL_PLAYBOOK));
  }
}
