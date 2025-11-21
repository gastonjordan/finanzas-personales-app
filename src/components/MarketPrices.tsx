import { useState, useEffect } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';

interface MarketData {
  dolarOficial: { compra: number; venta: number } | null;
  dolarBlue: { compra: number; venta: number } | null;
  dolarMep: { compra: number; venta: number } | null;
  dolarCcl: { compra: number; venta: number } | null;
  bitcoin: number | null;
  sp500: number | null;
  gold: number | null;
  loading: boolean;
  error: boolean;
  lastUpdate: Date | null;
}

export function MarketPrices() {
  const [data, setData] = useState<MarketData>({
    dolarOficial: null,
    dolarBlue: null,
    dolarMep: null,
    dolarCcl: null,
    bitcoin: null,
    sp500: null,
    gold: null,
    loading: true,
    error: false,
    lastUpdate: null,
  });

  const fetchMarketData = async () => {
    try {
      setData(prev => ({ ...prev, loading: true, error: false }));

      // Helper function to safely fetch and parse JSON
      const safeFetch = async (url: string) => {
        try {
          const response = await fetch(url);
          if (!response.ok) return null;
          const text = await response.text();
          if (!text) return null;
          return JSON.parse(text);
        } catch (e) {
          console.log(`Failed to fetch ${url}:`, e);
          return null;
        }
      };

      // Fetch all data in parallel
      const [dolarOficial, dolarBlue, dolarMep, dolarCcl, cryptoData, goldData, sp500Data] = await Promise.all([
        safeFetch('https://dolarapi.com/v1/dolares/oficial'),
        safeFetch('https://dolarapi.com/v1/dolares/blue'),
        safeFetch('https://dolarapi.com/v1/dolares/bolsa'), // MEP is "bolsa"
        safeFetch('https://dolarapi.com/v1/dolares/contadoconliqui'), // CCL full name
        safeFetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true'),
        safeFetch('https://api.coingecko.com/api/v3/simple/price?ids=pax-gold&vs_currencies=usd'),
        safeFetch('https://query1.finance.yahoo.com/v8/finance/chart/%5EGSPC?interval=1d&range=1d'),
      ]);

      const sp500Value = sp500Data?.chart?.result?.[0]?.meta?.regularMarketPrice || null;

      setData({
        dolarOficial: dolarOficial ? {
          compra: dolarOficial.compra,
          venta: dolarOficial.venta,
        } : null,
        dolarBlue: dolarBlue ? {
          compra: dolarBlue.compra,
          venta: dolarBlue.venta,
        } : null,
        dolarMep: dolarMep ? {
          compra: dolarMep.compra,
          venta: dolarMep.venta,
        } : null,
        dolarCcl: dolarCcl ? {
          compra: dolarCcl.compra,
          venta: dolarCcl.venta,
        } : null,
        bitcoin: cryptoData?.bitcoin?.usd || null,
        gold: goldData?.['pax-gold']?.usd || null,
        sp500: sp500Value,
        loading: false,
        error: false,
        lastUpdate: new Date(),
      });
    } catch (error) {
      console.error('Error fetching market data:', error);
      setData(prev => ({ ...prev, loading: false, error: true }));
    }
  };

  useEffect(() => {
    fetchMarketData();
    
    // Refresh data every 5 minutes
    const interval = setInterval(fetchMarketData, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, []);

  if (data.loading && !data.lastUpdate) {
    return (
      <div className="flex items-center gap-2 text-slate-500">
        <Loader2 className="size-4 animate-spin" />
        <span className="text-sm">Cargando mercados...</span>
      </div>
    );
  }

  if (data.error && !data.lastUpdate) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-slate-500 text-sm">Error al cargar mercados</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={fetchMarketData}
          className="h-7 px-2"
        >
          <RefreshCw className="size-3" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {/* Dólar Oficial */}
        {data.dolarOficial && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 rounded-md border border-blue-100">
            <span className="text-slate-600 text-xs">Oficial:</span>
            <span className="text-blue-700 text-xs font-semibold">${data.dolarOficial.venta.toFixed(2)}</span>
          </div>
        )}

        {/* Dólar Blue */}
        {data.dolarBlue && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-indigo-50 rounded-md border border-indigo-100">
            <span className="text-slate-600 text-xs">Blue:</span>
            <span className="text-indigo-700 text-xs font-semibold">${data.dolarBlue.venta.toFixed(2)}</span>
          </div>
        )}

        {/* Dólar MEP */}
        {data.dolarMep && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-purple-50 rounded-md border border-purple-100">
            <span className="text-slate-600 text-xs">MEP:</span>
            <span className="text-purple-700 text-xs font-semibold">${data.dolarMep.venta.toFixed(2)}</span>
          </div>
        )}

        {/* Dólar CCL */}
        {data.dolarCcl && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-pink-50 rounded-md border border-pink-100">
            <span className="text-slate-600 text-xs">CCL:</span>
            <span className="text-pink-700 text-xs font-semibold">${data.dolarCcl.venta.toFixed(2)}</span>
          </div>
        )}

        {/* Bitcoin */}
        {data.bitcoin && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-orange-50 rounded-md border border-orange-100">
            <span className="text-slate-600 text-xs">BTC:</span>
            <span className="text-orange-700 text-xs font-semibold">${(data.bitcoin / 1000).toFixed(1)}k</span>
          </div>
        )}

        {/* S&P 500 */}
        {data.sp500 && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-green-50 rounded-md border border-green-100">
            <span className="text-slate-600 text-xs">S&P:</span>
            <span className="text-green-700 text-xs font-semibold">{data.sp500.toFixed(0)}</span>
          </div>
        )}

        {/* Gold */}
        {data.gold && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-yellow-50 rounded-md border border-yellow-100">
            <span className="text-slate-600 text-xs">Oro:</span>
            <span className="text-yellow-700 text-xs font-semibold">${data.gold.toFixed(0)}</span>
          </div>
        )}

        {/* Refresh button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={fetchMarketData}
          disabled={data.loading}
          className="h-7 px-2"
          title="Actualizar datos"
        >
          <RefreshCw className={`size-3 ${data.loading ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      {/* Last update time */}
      {data.lastUpdate && (
        <div className="text-xs text-slate-400">
          Última actualización: {data.lastUpdate.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
        </div>
      )}
    </div>
  );
}
