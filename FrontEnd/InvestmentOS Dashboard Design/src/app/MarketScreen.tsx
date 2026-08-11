import React, { useCallback, useEffect, useMemo, useState } from "react";
import StockDetailsScreen from "./StockDetailScreen.tsx";

interface Stock {
  symbol: string;
  company?: string;
  name?: string;
  sector?: string;
  industry?: string;

  ltp?: number;
  price?: number;
  current_price?: number;
  currentPrice?: number;

  previous_close?: number;
  previousClose?: number;

  change?: number;
  change_percent?: number;
  changePercent?: number;

  open?: number;

  day_high?: number;
  dayHigh?: number;

  day_low?: number;
  dayLow?: number;

  year_high?: number;
  yearHigh?: number;

  year_low?: number;
  yearLow?: number;

  volume?: number;

  market_cap?: number;
  marketCap?: number;

  pe_ratio?: number;
  peRatio?: number;

  dividend_yield?: number;
  dividendYield?: number;

  exchange?: string;

  [key: string]: any;
}

interface MarketScreenProps {
  onSelectStock?: (symbol: string) => void;
  onStockSelect?: (symbol: string) => void;
}

const API_BASE = "http://127.0.0.1:8000/api/market";
const STORAGE_KEY = "investmentos_searched_stocks";

/* =========================================================
   HELPERS
========================================================= */

function numberValue(value: any): number | undefined {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return undefined;
  }

  const n = Number(value);

  return Number.isFinite(n) ? n : undefined;
}

function normalizeStock(raw: any): Stock | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const symbol = String(
    raw.symbol ??
      raw.Symbol ??
      raw.ticker ??
      raw.Ticker ??
      raw.code ??
      ""
  )
    .trim()
    .toUpperCase();

  if (!symbol) {
    return null;
  }

  const company =
    raw.company ??
    raw.company_name ??
    raw.companyName ??
    raw.longName ??
    raw.shortName ??
    raw.name ??
    symbol;

  const ltp =
    numberValue(raw.ltp) ??
    numberValue(raw.price) ??
    numberValue(raw.current_price) ??
    numberValue(raw.currentPrice) ??
    numberValue(raw.regularMarketPrice);

  const previousClose =
    numberValue(raw.previous_close) ??
    numberValue(raw.previousClose) ??
    numberValue(raw.regularMarketPreviousClose);

  let change =
    numberValue(raw.change) ??
    numberValue(raw.price_change) ??
    numberValue(raw.priceChange);

  let changePercent =
    numberValue(raw.change_percent) ??
    numberValue(raw.changePercent) ??
    numberValue(raw.percent_change) ??
    numberValue(raw.percentChange);

  if (
    change === undefined &&
    ltp !== undefined &&
    previousClose !== undefined
  ) {
    change = ltp - previousClose;
  }

  if (
    changePercent === undefined &&
    change !== undefined &&
    previousClose !== undefined &&
    previousClose !== 0
  ) {
    changePercent = (change / previousClose) * 100;
  }

  return {
    ...raw,

    symbol,

    company: String(company),

    name: String(
      raw.name ??
        raw.company ??
        raw.company_name ??
        raw.companyName ??
        raw.longName ??
        raw.shortName ??
        company
    ),

    sector:
      raw.sector ??
      raw.industry ??
      "N/A",

    industry:
      raw.industry ??
      raw.sector ??
      "N/A",

    ltp,
    price: ltp,
    current_price: ltp,
    currentPrice: ltp,

    previous_close: previousClose,
    previousClose,

    change,
    change_percent: changePercent,
    changePercent,

    open:
      numberValue(raw.open) ??
      numberValue(raw.regularMarketOpen),

    day_high:
      numberValue(raw.day_high) ??
      numberValue(raw.dayHigh) ??
      numberValue(raw.regularMarketDayHigh),

    day_low:
      numberValue(raw.day_low) ??
      numberValue(raw.dayLow) ??
      numberValue(raw.regularMarketDayLow),

    year_high:
      numberValue(raw.year_high) ??
      numberValue(raw.yearHigh) ??
      numberValue(raw.fiftyTwoWeekHigh),

    year_low:
      numberValue(raw.year_low) ??
      numberValue(raw.yearLow) ??
      numberValue(raw.fiftyTwoWeekLow),

    volume:
      numberValue(raw.volume) ??
      numberValue(raw.regularMarketVolume),

    market_cap:
      numberValue(raw.market_cap) ??
      numberValue(raw.marketCap) ??
      numberValue(raw.marketCapitalization),

    pe_ratio:
      numberValue(raw.pe_ratio) ??
      numberValue(raw.peRatio) ??
      numberValue(raw.trailingPE),

    dividend_yield:
      numberValue(raw.dividend_yield) ??
      numberValue(raw.dividendYield),

    exchange:
      raw.exchange ?? "NSE/BSE",
  };
}

function extractStocks(data: any): Stock[] {
  if (!data) {
    return [];
  }

  let values: any[] = [];

  if (Array.isArray(data)) {
    values = data;
  } else if (Array.isArray(data.results)) {
    values = data.results;
  } else if (Array.isArray(data.data)) {
    values = data.data;
  } else if (Array.isArray(data.stocks)) {
    values = data.stocks;
  } else if (data.stock) {
    values = [data.stock];
  } else if (
    data.data &&
    typeof data.data === "object"
  ) {
    values = [data.data];
  } else if (
    typeof data === "object"
  ) {
    values = [data];
  }

  return values
    .map(normalizeStock)
    .filter(
      (stock): stock is Stock =>
        stock !== null
    );
}

function formatCurrency(
  value?: number
): string {
  if (
    value === undefined ||
    value === null ||
    Number.isNaN(value)
  ) {
    return "—";
  }

  return `₹${value.toLocaleString(
    "en-IN",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }
  )}`;
}

function getPrice(
  stock: Stock
): number | undefined {
  return (
    stock.ltp ??
    stock.current_price ??
    stock.currentPrice ??
    stock.price
  );
}

function getPreviousClose(
  stock: Stock
): number | undefined {
  return (
    stock.previous_close ??
    stock.previousClose
  );
}

function getChange(
  stock: Stock
): number | undefined {
  if (
    stock.change !== undefined &&
    stock.change !== null
  ) {
    return stock.change;
  }

  const price = getPrice(stock);
  const previous = getPreviousClose(stock);

  if (
    price !== undefined &&
    previous !== undefined
  ) {
    return price - previous;
  }

  return undefined;
}

function getChangePercent(
  stock: Stock
): number | undefined {
  if (
    stock.change_percent !== undefined &&
    stock.change_percent !== null
  ) {
    return stock.change_percent;
  }

  if (
    stock.changePercent !== undefined &&
    stock.changePercent !== null
  ) {
    return stock.changePercent;
  }

  const change = getChange(stock);
  const previous = getPreviousClose(stock);

  if (
    change !== undefined &&
    previous !== undefined &&
    previous !== 0
  ) {
    return (change / previous) * 100;
  }

  return undefined;
}

/* =========================================================
   COMPONENT
========================================================= */

export default function MarketScreen(
  props: MarketScreenProps
) {
  const {
    onSelectStock,
    onStockSelect,
  } = props;

  /*
   * THIS IS THE IMPORTANT PART.
   *
   * MarketScreen now controls the Stock Details view
   * itself. It does not depend on App.tsx navigation.
   */
  const [
    selectedStock,
    setSelectedStock,
  ] = useState<string | null>(null);

  const [
    stocks,
    setStocks,
  ] = useState<Stock[]>([]);

  const [
    search,
    setSearch,
  ] = useState("");

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    searching,
    setSearching,
  ] = useState(false);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  /* =======================================================
     OPEN STOCK DETAILS
  ======================================================= */

  const openStockDetails = useCallback(
    (symbol: string) => {
      const cleanSymbol =
        symbol.trim().toUpperCase();

      if (!cleanSymbol) {
        return;
      }

      console.log(
        "Opening Stock Details:",
        cleanSymbol
      );

      /*
       * PRIMARY METHOD:
       * Render StockDetailsScreen directly.
       */
      setSelectedStock(cleanSymbol);

      /*
       * Also notify App.tsx if it has a callback.
       * This keeps the rest of the application compatible.
       */
      if (onSelectStock) {
        onSelectStock(cleanSymbol);
      } else if (onStockSelect) {
        onStockSelect(cleanSymbol);
      }
    },
    [
      onSelectStock,
      onStockSelect,
    ]
  );

  /* =======================================================
     BACK FROM STOCK DETAILS
  ======================================================= */

  const handleBackFromDetails =
    useCallback(() => {
      console.log(
        "Returning to Market"
      );

      setSelectedStock(null);
    }, []);

  /* =======================================================
     FETCH STOCK DETAILS
  ======================================================= */

  const fetchStockDetails =
    useCallback(
      async (
        symbol: string
      ): Promise<Stock | null> => {
        try {
          const response =
            await fetch(
              `${API_BASE}/${encodeURIComponent(
                symbol
              )}/`
            );

          if (!response.ok) {
            return null;
          }

          const data =
            await response.json();

          const results =
            extractStocks(data);

          if (
            results.length === 0
          ) {
            return null;
          }

          const exact =
            results.find(
              (stock) =>
                stock.symbol.toUpperCase() ===
                symbol.toUpperCase()
            );

          return exact ?? results[0];
        } catch (err) {
          console.error(
            `Error fetching ${symbol}:`,
            err
          );

          return null;
        }
      },
      []
    );

  /* =======================================================
     LOAD SAVED STOCKS
  ======================================================= */

  const loadSavedStocks =
    useCallback(
      async () => {
        try {
          setLoading(true);
          setError("");

          const saved =
            localStorage.getItem(
              STORAGE_KEY
            );

          if (!saved) {
            setStocks([]);
            return;
          }

          let symbols: string[] = [];

          try {
            const parsed =
              JSON.parse(saved);

            if (
              Array.isArray(parsed)
            ) {
              symbols =
                parsed
                  .map(
                    (item) =>
                      String(item)
                        .trim()
                        .toUpperCase()
                  )
                  .filter(Boolean);
            }
          } catch {
            symbols = [];
          }

          if (
            symbols.length === 0
          ) {
            setStocks([]);
            return;
          }

          const refreshed: Stock[] = [];

          for (
            const symbol of symbols
          ) {
            const stock =
              await fetchStockDetails(
                symbol
              );

            if (stock) {
              refreshed.push(stock);
            }
          }

          setStocks(refreshed);
        } catch (err) {
          console.error(err);

          setError(
            "Unable to load saved market stocks."
          );
        } finally {
          setLoading(false);
        }
      },
      [fetchStockDetails]
    );

  /* =======================================================
     LOAD WHEN APPLICATION OPENS
  ======================================================= */

  useEffect(() => {
    loadSavedStocks();
  }, [loadSavedStocks]);

  /* =======================================================
     SAVE TRACKED STOCKS
  ======================================================= */

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(
        stocks.map(
          (stock) =>
            stock.symbol
        )
      )
    );
  }, [stocks]);

  /* =======================================================
     SEARCH STOCK
  ======================================================= */

  const searchStock =
    async () => {
      const query =
        search.trim();

      if (!query) {
        return;
      }

      try {
        setSearching(true);
        setError("");

        const response =
          await fetch(
            `${API_BASE}/search/?q=${encodeURIComponent(
              query
            )}`
          );

        const data =
          await response.json();

        if (!response.ok) {
          throw new Error(
            data?.error ??
              data?.message ??
              "Stock not found."
          );
        }

        const results =
          extractStocks(data);

        if (
          results.length === 0
        ) {
          throw new Error(
            `No stock found for "${query}".`
          );
        }

        const queryUpper =
          query.toUpperCase();

        const match =
          results.find(
            (stock) =>
              stock.symbol.toUpperCase() ===
              queryUpper
          ) ?? results[0];

        /*
         * Get the complete information
         * from the stock detail endpoint.
         */
        const fullStock =
          await fetchStockDetails(
            match.symbol
          );

        const stock =
          fullStock ?? match;

        /*
         * Add/update the stock in
         * the tracked market list.
         */
        setStocks(
          (current) => {
            const exists =
              current.some(
                (item) =>
                  item.symbol.toUpperCase() ===
                  stock.symbol.toUpperCase()
              );

            if (exists) {
              return current.map(
                (item) =>
                  item.symbol.toUpperCase() ===
                  stock.symbol.toUpperCase()
                    ? {
                        ...item,
                        ...stock,
                      }
                    : item
              );
            }

            return [
              ...current,
              stock,
            ];
          }
        );

        setSearch("");

        /*
         * Open the complete details page
         * immediately.
         */
        openStockDetails(
          stock.symbol
        );
      } catch (err: any) {
        console.error(
          "Search error:",
          err
        );

        setError(
          err?.message ??
            "Unable to search stock."
        );
      } finally {
        setSearching(false);
      }
    };

  /* =======================================================
     REFRESH
  ======================================================= */

  const refreshStocks =
    async () => {
      if (
        stocks.length === 0
      ) {
        return;
      }

      try {
        setRefreshing(true);
        setError("");

        const updated: Stock[] = [];

        for (
          const stock of stocks
        ) {
          const fresh =
            await fetchStockDetails(
              stock.symbol
            );

          updated.push(
            fresh
              ? {
                  ...stock,
                  ...fresh,
                }
              : stock
          );
        }

        setStocks(updated);
      } catch (err) {
        console.error(err);

        setError(
          "Unable to refresh market data."
        );
      } finally {
        setRefreshing(false);
      }
    };

  /* =======================================================
     REMOVE STOCK
  ======================================================= */

  const removeStock = (
    event: React.MouseEvent,
    symbol: string
  ) => {
    event.stopPropagation();

    setStocks(
      (current) =>
        current.filter(
          (stock) =>
            stock.symbol.toUpperCase() !==
            symbol.toUpperCase()
        )
    );
  };

  /* =======================================================
     SORT
  ======================================================= */

  const sortedStocks =
    useMemo(
      () =>
        [...stocks].sort(
          (a, b) =>
            a.symbol.localeCompare(
              b.symbol
            )
        ),
      [stocks]
    );

  /* =======================================================
     SUMMARY
  ======================================================= */

  const gainers =
    stocks.filter(
      (stock) =>
        (getChange(stock) ?? 0) > 0
    ).length;

  const losers =
    stocks.filter(
      (stock) =>
        (getChange(stock) ?? 0) < 0
    ).length;

  const unchanged =
    stocks.filter(
      (stock) =>
        (getChange(stock) ?? 0) === 0
    ).length;

  /* =======================================================
     ENTER KEY
  ======================================================= */

  const handleKeyDown =
    (
      event: React.KeyboardEvent<HTMLInputElement>
    ) => {
      if (
        event.key === "Enter"
      ) {
        searchStock();
      }
    };

  /* =======================================================
     IMPORTANT:
     SHOW STOCK DETAILS DIRECTLY
  ======================================================= */

  if (selectedStock) {
    return (
      <StockDetailsScreen
        symbol={selectedStock}
        onBack={
          handleBackFromDetails
        }
      />
    );
  }

  /* =======================================================
     MARKET SCREEN
  ======================================================= */

  return (
    <div
      style={{
        padding: "24px",
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      {/* HEADER */}

      <div
        style={{
          display: "flex",
          justifyContent:
            "space-between",
          alignItems: "center",
          marginBottom: "24px",
          gap: "16px",
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: "28px",
              fontWeight: 700,
              color: "#111827",
            }}
          >
            Market
          </h1>

          <p
            style={{
              margin: "6px 0 0",
              color: "#6b7280",
              fontSize: "14px",
            }}
          >
            Search and track any
            NSE/BSE stock
          </p>
        </div>

        <div
          style={{
            display: "flex",
            gap: "10px",
            alignItems: "center",
          }}
        >
          <div
            style={{
              padding:
                "8px 14px",
              borderRadius:
                "999px",
              border:
                "1px solid #bbf7d0",
              background:
                "#f0fdf4",
              color:
                "#16a34a",
              fontSize:
                "13px",
              fontWeight:
                600,
            }}
          >
            ● Market Open
          </div>

          <button
            onClick={
              refreshStocks
            }
            disabled={
              refreshing ||
              stocks.length === 0
            }
            style={{
              padding:
                "10px 16px",
              borderRadius:
                "10px",
              border:
                "1px solid #d1d5db",
              background:
                "#ffffff",
              cursor:
                refreshing ||
                stocks.length === 0
                  ? "not-allowed"
                  : "pointer",
              fontWeight: 600,
              opacity:
                refreshing ||
                stocks.length === 0
                  ? 0.5
                  : 1,
            }}
          >
            {refreshing
              ? "Refreshing..."
              : "↻ Refresh"}
          </button>
        </div>
      </div>

      {/* SUMMARY */}

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "16px",
          marginBottom: "24px",
        }}
      >
        <SummaryCard
          title="TRACKED STOCKS"
          value={stocks.length}
          color="#111827"
        />

        <SummaryCard
          title="GAINERS"
          value={gainers}
          color="#16a34a"
        />

        <SummaryCard
          title="LOSERS"
          value={losers}
          color="#dc2626"
        />

        <SummaryCard
          title="UNCHANGED"
          value={unchanged}
          color="#374151"
        />
      </div>

      {/* SEARCH */}

      <div
        style={{
          border:
            "1px solid #e5e7eb",
          borderRadius:
            "14px",
          padding:
            "18px",
          background:
            "#ffffff",
          marginBottom:
            "24px",
        }}
      >
        <div
          style={{
            display:
              "flex",
            gap: "10px",
          }}
        >
          <input
            value={search}
            onChange={(event) =>
              setSearch(
                event.target.value
              )
            }
            onKeyDown={
              handleKeyDown
            }
            placeholder="Search ANY NSE/BSE stock — e.g. DIXON, RELIANCE, ZOMATO..."
            style={{
              flex: 1,
              height: "48px",
              padding:
                "0 16px",
              border:
                "1px solid #d1d5db",
              borderRadius:
                "10px",
              outline:
                "none",
              fontSize:
                "15px",
              boxSizing:
                "border-box",
            }}
          />

          <button
            onClick={
              searchStock
            }
            disabled={
              searching ||
              !search.trim()
            }
            style={{
              height: "48px",
              padding:
                "0 24px",
              border: "none",
              borderRadius:
                "10px",
              background:
                "#2563eb",
              color: "#ffffff",
              fontWeight: 600,
              cursor:
                searching ||
                !search.trim()
                  ? "not-allowed"
                  : "pointer",
              opacity:
                searching ||
                !search.trim()
                  ? 0.5
                  : 1,
            }}
          >
            {searching
              ? "Searching..."
              : "Search"}
          </button>
        </div>

        <p
          style={{
            margin:
              "10px 0 0",
            color:
              "#6b7280",
            fontSize:
              "13px",
          }}
        >
          Search any NSE/BSE
          stock. Click a stock
          below to view complete
          information.
        </p>
      </div>

      {/* ERROR */}

      {error && (
        <div
          style={{
            marginBottom:
              "20px",
            padding:
              "14px 16px",
            borderRadius:
              "10px",
            border:
              "1px solid #fecaca",
            background:
              "#fef2f2",
            color:
              "#b91c1c",
          }}
        >
          {error}
        </div>
      )}

      {/* STOCK TABLE */}

      <div
        style={{
          border:
            "1px solid #e5e7eb",
          borderRadius:
            "14px",
          overflow:
            "hidden",
          background:
            "#ffffff",
        }}
      >
        <div
          style={{
            padding:
              "20px",
            borderBottom:
              "1px solid #e5e7eb",
            display:
              "flex",
            justifyContent:
              "space-between",
          }}
        >
          <div>
            <h2
              style={{
                margin: 0,
                fontSize:
                  "20px",
                fontWeight:
                  700,
              }}
            >
              My Market Stocks
            </h2>

            <p
              style={{
                margin:
                  "5px 0 0",
                color:
                  "#6b7280",
                fontSize:
                  "13px",
              }}
            >
              {stocks.length} stock
              {stocks.length !==
              1
                ? "s"
                : ""}{" "}
              tracked
            </p>
          </div>

          <span
            style={{
              color:
                "#6b7280",
              fontSize:
                "13px",
            }}
          >
            Click a stock to view
            full details
          </span>
        </div>

        {loading ? (
          <div
            style={{
              padding:
                "60px",
              textAlign:
                "center",
              color:
                "#6b7280",
            }}
          >
            Loading market
            information...
          </div>
        ) : stocks.length ===
          0 ? (
          <div
            style={{
              padding:
                "70px 20px",
              textAlign:
                "center",
            }}
          >
            <div
              style={{
                fontSize:
                  "40px",
              }}
            >
              📈
            </div>

            <h3>
              No stocks tracked
              yet
            </h3>

            <p
              style={{
                color:
                  "#6b7280",
              }}
            >
              Search for any
              NSE/BSE stock above.
            </p>
          </div>
        ) : (
          <div
            style={{
              overflowX:
                "auto",
            }}
          >
            <table
              style={{
                width:
                  "100%",
                minWidth:
                  "850px",
                borderCollapse:
                  "collapse",
              }}
            >
              <thead>
                <tr
                  style={{
                    background:
                      "#f9fafb",
                    borderBottom:
                      "1px solid #e5e7eb",
                  }}
                >
                  <th
                    style={
                      headerStyle
                    }
                  >
                    STOCK
                  </th>

                  <th
                    style={
                      headerStyle
                    }
                  >
                    SECTOR
                  </th>

                  <th
                    style={{
                      ...headerStyle,
                      textAlign:
                        "right",
                    }}
                  >
                    LTP
                  </th>

                  <th
                    style={{
                      ...headerStyle,
                      textAlign:
                        "right",
                    }}
                  >
                    PREVIOUS CLOSE
                  </th>

                  <th
                    style={{
                      ...headerStyle,
                      textAlign:
                        "right",
                    }}
                  >
                    CHANGE
                  </th>

                  <th
                    style={{
                      ...headerStyle,
                      textAlign:
                        "center",
                    }}
                  >
                    REMOVE
                  </th>
                </tr>
              </thead>

              <tbody>
                {sortedStocks.map(
                  (stock) => {
                    const price =
                      getPrice(stock);

                    const previous =
                      getPreviousClose(
                        stock
                      );

                    const change =
                      getChange(stock);

                    const percent =
                      getChangePercent(
                        stock
                      );

                    const positive =
                      (change ?? 0) >
                      0;

                    const negative =
                      (change ?? 0) <
                      0;

                    return (
                      <tr
                        key={
                          stock.symbol
                        }
                        style={{
                          borderBottom:
                            "1px solid #f0f0f0",
                        }}
                      >
                        {/* STOCK */}

                        <td
                          onClick={() =>
                            openStockDetails(
                              stock.symbol
                            )
                          }
                          style={{
                            padding:
                              "17px 16px",
                            cursor:
                              "pointer",
                          }}
                        >
                          <div
                            style={{
                              display:
                                "flex",
                              alignItems:
                                "center",
                              gap:
                                "12px",
                            }}
                          >
                            <div
                              style={{
                                width:
                                  "40px",
                                height:
                                  "40px",
                                borderRadius:
                                  "10px",
                                background:
                                  "#eff6ff",
                                color:
                                  "#2563eb",
                                display:
                                  "flex",
                                alignItems:
                                  "center",
                                justifyContent:
                                  "center",
                                fontWeight:
                                  700,
                              }}
                            >
                              {stock.symbol.slice(
                                0,
                                2
                              )}
                            </div>

                            <div>
                              <div
                                style={{
                                  fontWeight:
                                    700,
                                  color:
                                    "#111827",
                                }}
                              >
                                {
                                  stock.symbol
                                }
                              </div>

                              <div
                                style={{
                                  color:
                                    "#6b7280",
                                  fontSize:
                                    "13px",
                                  marginTop:
                                    "3px",
                                }}
                              >
                                {
                                  stock.company
                                }
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* SECTOR */}

                        <td
                          onClick={() =>
                            openStockDetails(
                              stock.symbol
                            )
                          }
                          style={{
                            padding:
                              "16px",
                            color:
                              "#4b5563",
                            cursor:
                              "pointer",
                          }}
                        >
                          {stock.sector ??
                            stock.industry ??
                            "N/A"}
                        </td>

                        {/* LTP */}

                        <td
                          onClick={() =>
                            openStockDetails(
                              stock.symbol
                            )
                          }
                          style={{
                            padding:
                              "16px",
                            textAlign:
                              "right",
                            fontWeight:
                              700,
                            cursor:
                              "pointer",
                          }}
                        >
                          {formatCurrency(
                            price
                          )}
                        </td>

                        {/* PREVIOUS CLOSE */}

                        <td
                          onClick={() =>
                            openStockDetails(
                              stock.symbol
                            )
                          }
                          style={{
                            padding:
                              "16px",
                            textAlign:
                              "right",
                            color:
                              "#4b5563",
                            cursor:
                              "pointer",
                          }}
                        >
                          {formatCurrency(
                            previous
                          )}
                        </td>

                        {/* CHANGE */}

                        <td
                          onClick={() =>
                            openStockDetails(
                              stock.symbol
                            )
                          }
                          style={{
                            padding:
                              "16px",
                            textAlign:
                              "right",
                            cursor:
                              "pointer",
                          }}
                        >
                          <div
                            style={{
                              fontWeight:
                                700,
                              color:
                                positive
                                  ? "#16a34a"
                                  : negative
                                  ? "#dc2626"
                                  : "#374151",
                            }}
                          >
                            {change !==
                            undefined
                              ? `${
                                  change >=
                                  0
                                    ? "+"
                                    : ""
                                }₹${Math.abs(
                                  change
                                ).toFixed(
                                  2
                                )}`
                              : "—"}
                          </div>

                          <div
                            style={{
                              marginTop:
                                "3px",
                              fontSize:
                                "12px",
                              color:
                                positive
                                  ? "#16a34a"
                                  : negative
                                  ? "#dc2626"
                                  : "#6b7280",
                            }}
                          >
                            {percent !==
                            undefined
                              ? `${
                                  percent >=
                                  0
                                    ? "+"
                                    : ""
                                }${percent.toFixed(
                                  2
                                )}%`
                              : "—"}
                          </div>
                        </td>

                        {/* REMOVE */}

                        <td
                          style={{
                            padding:
                              "16px",
                            textAlign:
                              "center",
                          }}
                        >
                          <button
                            onClick={(
                              event
                            ) =>
                              removeStock(
                                event,
                                stock.symbol
                              )
                            }
                            style={{
                              width:
                                "34px",
                              height:
                                "34px",
                              border:
                                "1px solid #e5e7eb",
                              borderRadius:
                                "8px",
                              background:
                                "#ffffff",
                              color:
                                "#6b7280",
                              cursor:
                                "pointer",
                              fontSize:
                                "18px",
                            }}
                          >
                            ×
                          </button>
                        </td>
                      </tr>
                    );
                  }
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {stocks.length >
        0 && (
        <div
          style={{
            marginTop:
              "14px",
            color:
              "#6b7280",
            fontSize:
              "13px",
          }}
        >
          Your searched stocks
          are saved automatically.
          Click any stock to open
          its complete information.
        </div>
      )}
    </div>
  );
}

/* =========================================================
   SUMMARY CARD
========================================================= */

function SummaryCard({
  title,
  value,
  color,
}: {
  title: string;
  value: number;
  color: string;
}) {
  return (
    <div
      style={{
        border:
          "1px solid #e5e7eb",
        borderRadius:
          "14px",
        padding:
          "20px",
        background:
          "#ffffff",
      }}
    >
      <div
        style={{
          color:
            "#6b7280",
          fontSize:
            "13px",
          marginBottom:
            "8px",
        }}
      >
        {title}
      </div>

      <div
        style={{
          fontSize:
            "28px",
          fontWeight:
            700,
          color,
        }}
      >
        {value}
      </div>
    </div>
  );
}

/* =========================================================
   TABLE HEADER
========================================================= */

const headerStyle: React.CSSProperties = {
  padding:
    "13px 16px",
  textAlign:
    "left",
  fontSize:
    "12px",
  fontWeight:
    700,
  color:
    "#6b7280",
  letterSpacing:
    "0.04em",
};