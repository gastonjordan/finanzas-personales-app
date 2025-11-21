import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface DolarRate {
  compra: number;
  venta: number;
}

interface MarketContextType {
  dolarOficial: DolarRate | null;
  dolarBlue: DolarRate | null;
  dolarMep: DolarRate | null;
  dolarCcl: DolarRate | null;
  loading: boolean;
  refreshMarketData: () => Promise<void>;
}

const MarketContext = createContext<MarketContextType>({
  dolarOficial: null,
  dolarBlue: null,
  dolarMep: null,
  dolarCcl: null,
  loading: true,
  refreshMarketData: async () => {},
});

export const useMarket = () => useContext(MarketContext);

export function MarketProvider({ children }: { children: ReactNode }) {
  const [marketData, setMarketData] = useState<Omit<MarketContextType, 'refreshMarketData'>>({
    dolarOficial: null,
    dolarBlue: null,
    dolarMep: null,
    dolarCcl: null,
    loading: true,
  });

  const fetchMarketData = async () => {
    try {
      setMarketData(prev => ({ ...prev, loading: true }));
      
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

      const [dolarOficial, dolarBlue, dolarMep, dolarCcl] = await Promise.all([
        safeFetch('https://dolarapi.com/v1/dolares/oficial'),
        safeFetch('https://dolarapi.com/v1/dolares/blue'),
        safeFetch('https://dolarapi.com/v1/dolares/mep'),
        safeFetch('https://dolarapi.com/v1/dolares/ccl'),
      ]);

      setMarketData({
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
        loading: false,
      });
    } catch (error) {
      console.error('Error fetching market data:', error);
      setMarketData(prev => ({ ...prev, loading: false }));
    }
  };

  useEffect(() => {
    fetchMarketData();
    
    // Refresh data every 5 minutes
    const interval = setInterval(fetchMarketData, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, []);

  return (
    <MarketContext.Provider value={{ ...marketData, refreshMarketData: fetchMarketData }}>
      {children}
    </MarketContext.Provider>
  );
}