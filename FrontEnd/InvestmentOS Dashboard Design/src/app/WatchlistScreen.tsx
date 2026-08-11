import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Search,
  Star,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Plus,
  ArrowRight,
} from "lucide-react";

interface Stock {
  symbol: string;
  name: string;
  company?: string;
  sector?: string;
  current_price: number;
  previous_close: number;
  change: number;
  change_percent: number;
}

interface Props {
  onStockSelect?: (symbol: string) => void;
}

const API = "http://127.0.0.1:8000/api";

export default function WatchlistScreen({
  onStockSelect,
}: Props) {
  const [stocks, setStocks] = useState<Stock[]>([]);

  const [watchlist, setWatchlist] =
    useState<string[]>([
      "RELIANCE",
      "HDFCBANK",
      "INFY",
      "TCS",
      "ICICIBANK",
    ]);

  const [searchText, setSearchText] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  // ==========================================================
  // LOAD MARKET DATA
  // ==========================================================

  async function loadMarket() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API}/market/`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error ||
            "Unable to load market data."
        );
      }

      const marketStocks: Stock[] =
        Array.isArray(data?.stocks)
          ? data.stocks
          : [];

      setStocks(marketStocks);
    } catch (err: any) {
      console.error(
        "Watchlist market error:",
        err
      );

      setError(
        err?.message ||
          "Unable to connect to the Django server."
      );
    } finally {
      setLoading(false);
    }
  }

  // ==========================================================
  // INITIAL LOAD + AUTO REFRESH
  // ==========================================================

  useEffect(() => {
    loadMarket();

    const interval = setInterval(() => {
      loadMarket();
    }, 60000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  // ==========================================================
  // WATCHLIST STOCKS
  // ==========================================================

  const watchlistStocks =
    useMemo(() => {
      return stocks.filter((stock) =>
        watchlist.includes(stock.symbol)
      );
    }, [stocks, watchlist]);

  // ==========================================================
  // SEARCH RESULTS
  // ==========================================================

  const searchResults =
    useMemo(() => {
      const query =
        searchText
          .toLowerCase()
          .trim();

      if (!query) {
        return [];
      }

      return stocks
        .filter((stock) => {
          return (
            stock.symbol
              .toLowerCase()
              .includes(query) ||
            stock.name
              .toLowerCase()
              .includes(query) ||
            (stock.company || "")
              .toLowerCase()
              .includes(query)
          );
        })
        .slice(0, 8);
    }, [stocks, searchText]);

  // ==========================================================
  // ADD STOCK
  // ==========================================================

  function addToWatchlist(
    symbol: string
  ) {
    if (!watchlist.includes(symbol)) {
      setWatchlist(
        (current) => [
          ...current,
          symbol,
        ]
      );
    }

    setSearchText("");
  }

  // ==========================================================
  // REMOVE STOCK
  // ==========================================================

  function removeFromWatchlist(
    symbol: string
  ) {
    setWatchlist(
      (current) =>
        current.filter(
          (item) => item !== symbol
        )
    );
  }

  // ==========================================================
  // FORMAT MONEY
  // ==========================================================

  function formatMoney(
    value: number
  ) {
    return `₹${Number(
      value || 0
    ).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  // ==========================================================
  // OPEN STOCK DETAILS
  // ==========================================================

  function openStock(
    symbol: string
  ) {
    // Preferred App.tsx navigation
    if (onStockSelect) {
      onStockSelect(symbol);
      return;
    }

    // Fallback event navigation
    window.dispatchEvent(
      new CustomEvent(
        "openStockDetails",
        {
          detail: {
            symbol,
          },
        }
      )
    );
  }

  // ==========================================================
  // BUY STOCK
  // ==========================================================

  function buyStock(
    symbol: string
  ) {
    window.dispatchEvent(
      new CustomEvent(
        "openBuySell",
        {
          detail: {
            symbol,
            side: "BUY",
          },
        }
      )
    );
  }

  // ==========================================================
  // UI
  // ==========================================================

  return (
    <div className="p-6">

      {/* ======================================================
          HEADER
      ======================================================= */}

      <div className="flex items-center justify-between mb-6">

        <div>

          <h1 className="text-xl font-bold text-gray-900">
            Watchlist
          </h1>

          <p className="text-sm text-gray-500 mt-1">
            Track your favorite stocks and market movements
          </p>

        </div>

        <button
          onClick={loadMarket}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 border border-gray-200 bg-white rounded-md text-sm hover:bg-gray-50 disabled:opacity-50"
        >

          <RefreshCw
            size={15}
            className={
              loading
                ? "animate-spin"
                : ""
            }
          />

          Refresh

        </button>

      </div>

      {/* ======================================================
          ERROR
      ======================================================= */}

      {error && (
        <div className="mb-5 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">

          {error}

        </div>
      )}

      {/* ======================================================
          SEARCH / ADD
      ======================================================= */}

      <div className="relative mb-6">

        <div className="relative">

          <Search
            size={17}
            className="absolute left-3 top-3 text-gray-400"
          />

          <input
            type="text"
            value={searchText}
            placeholder="Search stocks to add to watchlist..."
            onChange={(e) =>
              setSearchText(
                e.target.value
              )
            }
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-md text-sm outline-none focus:border-blue-500"
          />

        </div>

        {/* ====================================================
            SEARCH RESULTS
        ===================================================== */}

        {searchResults.length > 0 && (

          <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg overflow-hidden">

            {searchResults.map(
              (stock) => {

                const alreadyAdded =
                  watchlist.includes(
                    stock.symbol
                  );

                return (
                  <button
                    key={stock.symbol}
                    type="button"
                    onClick={() =>
                      addToWatchlist(
                        stock.symbol
                      )
                    }
                    className="w-full px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-100 last:border-0"
                  >

                    <div className="flex items-center justify-between">

                      <div>

                        <p className="font-semibold text-sm text-gray-900">
                          {stock.symbol}
                        </p>

                        <p className="text-xs text-gray-500 mt-1">
                          {stock.name ||
                            stock.company ||
                            stock.symbol}
                        </p>

                      </div>

                      <div className="text-right">

                        <p className="text-sm font-medium">
                          {formatMoney(
                            stock.current_price
                          )}
                        </p>

                        <p
                          className={`text-xs ${
                            stock.change >=
                            0
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        >

                          {stock.change >=
                          0
                            ? "+"
                            : ""}

                          {stock.change_percent.toFixed(
                            2
                          )}

                          %

                        </p>

                      </div>

                      <div className="ml-4">

                        {alreadyAdded ? (
                          <span className="text-xs text-green-600">
                            Added
                          </span>
                        ) : (
                          <Plus
                            size={18}
                            className="text-blue-600"
                          />
                        )}

                      </div>

                    </div>

                  </button>
                );
              }
            )}

          </div>

        )}

      </div>

      {/* ======================================================
          WATCHLIST CARD
      ======================================================= */}

      <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">

        {/* CARD HEADER */}

        <div className="p-4 border-b border-gray-200 flex items-center justify-between">

          <div className="flex items-center gap-2">

            <Star
              size={18}
              className="text-yellow-500"
              fill="currentColor"
            />

            <h2 className="font-semibold text-gray-800">
              My Watchlist
            </h2>

            <span className="text-xs text-gray-400">
              {watchlistStocks.length} stocks
            </span>

          </div>

        </div>

        {/* ====================================================
            LOADING
        ===================================================== */}

        {loading &&
          stocks.length === 0 && (

            <div className="p-10 text-center">

              <RefreshCw
                size={24}
                className="mx-auto mb-3 animate-spin text-blue-600"
              />

              <p className="text-sm text-gray-500">
                Loading market data...
              </p>

            </div>

          )}

        {/* ====================================================
            EMPTY
        ===================================================== */}

        {!loading &&
          watchlistStocks.length ===
            0 && (

            <div className="p-10 text-center">

              <Star
                size={32}
                className="mx-auto mb-3 text-gray-300"
              />

              <p className="font-medium text-gray-700">
                Your watchlist is empty
              </p>

              <p className="text-sm text-gray-500 mt-1">
                Search for a stock above to add it.
              </p>

            </div>

          )}

        {/* ====================================================
            STOCK TABLE
        ===================================================== */}

        {watchlistStocks.length >
          0 && (

          <div className="overflow-x-auto">

            <table className="w-full">

              <thead>

                <tr className="bg-gray-50 border-b border-gray-200">

                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">
                    Stock
                  </th>

                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase">
                    LTP
                  </th>

                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase">
                    Change
                  </th>

                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase">
                    Change %
                  </th>

                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase">
                    Sector
                  </th>

                  <th className="text-right px-5 py-3 text-xs font-semibold text-gray-500 uppercase">
                    Action
                  </th>

                </tr>

              </thead>

              <tbody>

                {watchlistStocks.map(
                  (stock) => {

                    const positive =
                      stock.change >=
                      0;

                    return (
                      <tr
                        key={
                          stock.symbol
                        }
                        className="border-b border-gray-100 hover:bg-gray-50"
                      >

                        {/* STOCK */}

                        <td className="px-5 py-4">

                          <button
                            type="button"
                            onClick={() =>
                              openStock(
                                stock.symbol
                              )
                            }
                            className="text-left"
                          >

                            <div className="flex items-center gap-3">

                              <div className="w-9 h-9 rounded-md bg-blue-50 flex items-center justify-center">

                                <span className="text-xs font-bold text-blue-600">
                                  {stock.symbol.slice(
                                    0,
                                    2
                                  )}
                                </span>

                              </div>

                              <div>

                                <p className="font-semibold text-sm text-gray-900 hover:text-blue-600">
                                  {stock.symbol}
                                </p>

                                <p className="text-xs text-gray-500 mt-0.5">
                                  {stock.name ||
                                    stock.company ||
                                    stock.symbol}
                                </p>

                              </div>

                            </div>

                          </button>

                        </td>

                        {/* LTP */}

                        <td className="px-5 py-4 text-right">

                          <span className="font-semibold text-sm">
                            {formatMoney(
                              stock.current_price
                            )}
                          </span>

                        </td>

                        {/* CHANGE */}

                        <td className="px-5 py-4 text-right">

                          <div
                            className={`inline-flex items-center gap-1 text-sm font-medium ${
                              positive
                                ? "text-green-600"
                                : "text-red-600"
                            }`}
                          >

                            {positive ? (
                              <TrendingUp
                                size={14}
                              />
                            ) : (
                              <TrendingDown
                                size={14}
                              />
                            )}

                            {positive
                              ? "+"
                              : ""}

                            {formatMoney(
                              stock.change
                            )}

                          </div>

                        </td>

                        {/* CHANGE % */}

                        <td className="px-5 py-4 text-right">

                          <span
                            className={`text-sm font-semibold ${
                              positive
                                ? "text-green-600"
                                : "text-red-600"
                            }`}
                          >

                            {positive
                              ? "+"
                              : ""}

                            {stock.change_percent.toFixed(
                              2
                            )}

                            %

                          </span>

                        </td>

                        {/* SECTOR */}

                        <td className="px-5 py-4 text-right">

                          <span className="text-xs text-gray-500">
                            {stock.sector ||
                              "Other"}
                          </span>

                        </td>

                        {/* ACTIONS */}

                        <td className="px-5 py-4">

                          <div className="flex items-center justify-end gap-2">

                            <button
                              type="button"
                              onClick={() =>
                                buyStock(
                                  stock.symbol
                                )
                              }
                              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-semibold"
                            >
                              Buy
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                removeFromWatchlist(
                                  stock.symbol
                                )
                              }
                              className="px-2 py-1.5 text-gray-400 hover:text-yellow-500"
                              title="Remove from watchlist"
                            >

                              <Star
                                size={16}
                                fill="currentColor"
                              />

                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                openStock(
                                  stock.symbol
                                )
                              }
                              className="p-1.5 text-gray-400 hover:text-blue-600"
                              title="View stock"
                            >

                              <ArrowRight
                                size={16}
                              />

                            </button>

                          </div>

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

      {/* ======================================================
          MARKET DATA NOTE
      ======================================================= */}

      <div className="mt-4 flex items-center gap-2 text-xs text-gray-400">

        <span className="w-2 h-2 rounded-full bg-green-500" />

        <span>
          Market prices are fetched through the Django
          backend using Yahoo Finance data.
        </span>

      </div>

    </div>
  );
}