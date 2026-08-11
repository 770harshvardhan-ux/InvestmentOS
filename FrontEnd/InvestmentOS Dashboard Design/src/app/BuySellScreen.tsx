import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Search,
  Plus,
  Minus,
  CheckCircle,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

/* ============================================================
   TYPES
============================================================ */

interface Stock {
  symbol: string;
  name: string;
  company?: string;
  sector?: string;
  ticker?: string;

  current_price?: number;
  previous_close?: number;
  change?: number;
  change_percent?: number;
}

interface BuySellScreenProps {
  initialSymbol?: string;
  initialSide?: "BUY" | "SELL";
}

/* ============================================================
   API
============================================================ */

const API = "http://127.0.0.1:8000/api";

/* ============================================================
   COMPONENT
============================================================ */

export default function BuySellScreen({
  initialSymbol,
  initialSide = "BUY",
}: BuySellScreenProps) {
  /* ==========================================================
     STATE
  ========================================================== */

  const [stocks, setStocks] = useState<Stock[]>([]);

  const [searchResults, setSearchResults] =
    useState<Stock[]>([]);

  const [side, setSide] =
    useState<"BUY" | "SELL">(initialSide);

  const [selected, setSelected] =
    useState<Stock | null>(null);

  const [searchText, setSearchText] =
    useState("");

  const [showDropdown, setShowDropdown] =
    useState(false);

  const [qty, setQty] = useState(1);

  const [loading, setLoading] =
    useState(true);

  const [searching, setSearching] =
    useState(false);

  const [loadingSelected, setLoadingSelected] =
    useState(false);

  const [placingOrder, setPlacingOrder] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const [showConfirm, setShowConfirm] =
    useState(false);

  /* ==========================================================
     LOAD MARKET
  ========================================================== */

  async function loadMarket() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API}/market/`,
        {
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        }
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

      /*
       * If the screen was opened with an initial
       * symbol, try to select it from the normal
       * market list.
       */
      if (initialSymbol) {
        const requestedStock =
          marketStocks.find(
            (stock) =>
              stock.symbol.toUpperCase() ===
              initialSymbol.toUpperCase()
          );

        if (requestedStock) {
          await selectStock(requestedStock);
        } else {
          /*
           * The requested stock may not be in
           * the predefined market list.
           *
           * Search it dynamically.
           */
          await loadStockBySymbol(
            initialSymbol
          );
        }
      } else if (!selected && marketStocks.length > 0) {
        setSelected(marketStocks[0]);
        setSearchText(
          marketStocks[0].symbol
        );
      }
    } catch (err: any) {
      console.error(
        "Market loading error:",
        err
      );

      setError(
        err?.message ||
          "Unable to load market data."
      );
    } finally {
      setLoading(false);
    }
  }

  /* ==========================================================
     INITIAL MARKET LOAD
  ========================================================== */

  useEffect(() => {
    loadMarket();

    const interval = setInterval(() => {
      loadMarket();
    }, 60000);

    return () =>
      clearInterval(interval);

    // Intentionally run once when the screen loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ==========================================================
     INITIAL SIDE
  ========================================================== */

  useEffect(() => {
    setSide(initialSide);
  }, [initialSide]);

  /* ==========================================================
     INITIAL SYMBOL
  ========================================================== */

  useEffect(() => {
    if (!initialSymbol) {
      return;
    }

    setSide(initialSide);
    setMessage("");
    setError("");

    /*
     * If the symbol is already loaded, select it.
     * Otherwise dynamically load it.
     */
    const existing =
      stocks.find(
        (stock) =>
          stock.symbol.toUpperCase() ===
          initialSymbol.toUpperCase()
      );

    if (existing) {
      selectStock(existing);
    } else {
      loadStockBySymbol(
        initialSymbol
      );
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSymbol]);

  /* ==========================================================
     DYNAMIC SEARCH
  ========================================================== */

  async function searchStocks(
    query: string
  ) {
    const cleanQuery =
      query.trim();

    if (!cleanQuery) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    /*
     * Don't query the backend for a single
     * character.
     */
    if (cleanQuery.length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    try {
      setSearching(true);

      const response = await fetch(
        `${API}/market/search/?q=${encodeURIComponent(
          cleanQuery
        )}`,
        {
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error ||
            "Unable to search stocks."
        );
      }

      const results: Stock[] =
        Array.isArray(data?.stocks)
          ? data.stocks
          : [];

      setSearchResults(results);

      /*
       * Add search results to the local stock
       * collection so that selecting them keeps
       * them available to the screen.
       */
      setStocks((currentStocks) => {
        const updated = [
          ...currentStocks,
        ];

        results.forEach((stock) => {
          const index =
            updated.findIndex(
              (item) =>
                item.symbol.toUpperCase() ===
                stock.symbol.toUpperCase()
            );

          if (index === -1) {
            updated.push(stock);
          } else {
            updated[index] = {
              ...updated[index],
              ...stock,
            };
          }
        });

        return updated;
      });
    } catch (err: any) {
      console.error(
        "Stock search error:",
        err
      );

      setSearchResults([]);

      /*
       * Don't display an aggressive error while
       * the user is simply typing.
       */
    } finally {
      setSearching(false);
    }
  }

  /* ==========================================================
     LOAD SINGLE STOCK BY SYMBOL
  ========================================================== */

  async function loadStockBySymbol(
    symbol: string
  ) {
    const cleanSymbol =
      symbol
        .trim()
        .toUpperCase();

    if (!cleanSymbol) {
      return;
    }

    try {
      setLoadingSelected(true);
      setError("");

      /*
       * First try the stock detail endpoint.
       *
       * This is important because the backend
       * now supports dynamically discovered
       * stocks such as DIXON.
       */
      const response = await fetch(
        `${API}/market/${encodeURIComponent(
          cleanSymbol
        )}/`,
        {
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error ||
            `Stock ${cleanSymbol} was not found.`
        );
      }

      if (!data?.stock) {
        throw new Error(
          "Stock information was not returned."
        );
      }

      const stock: Stock =
        data.stock;

      setSelected(stock);
      setSearchText(
        stock.symbol
      );
      setShowDropdown(false);

      /*
       * Add/update this stock in local state.
       */
      setStocks((currentStocks) => {
        const index =
          currentStocks.findIndex(
            (item) =>
              item.symbol.toUpperCase() ===
              stock.symbol.toUpperCase()
          );

        if (index === -1) {
          return [
            ...currentStocks,
            stock,
          ];
        }

        const updated = [
          ...currentStocks,
        ];

        updated[index] = {
          ...updated[index],
          ...stock,
        };

        return updated;
      });
    } catch (err: any) {
      console.error(
        "Single stock loading error:",
        err
      );

      setError(
        err?.message ||
          `Unable to load ${cleanSymbol}.`
      );
    } finally {
      setLoadingSelected(false);
    }
  }

  /* ==========================================================
     SELECT STOCK
  ========================================================== */

  async function selectStock(
    stock: Stock
  ) {
    setSelected(stock);

    setSearchText(
      stock.symbol
    );

    setShowDropdown(false);

    setMessage("");
    setError("");

    /*
     * Search results may only contain:
     *
     * symbol
     * company
     * sector
     *
     * So fetch the full stock details
     * before allowing the order.
     */
    try {
      setLoadingSelected(true);

      const response = await fetch(
        `${API}/market/${encodeURIComponent(
          stock.symbol
        )}/`,
        {
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        }
      );

      const data =
        await response.json();

      if (
        response.ok &&
        data?.stock
      ) {
        const fullStock: Stock =
          data.stock;

        setSelected(
          fullStock
        );

        setStocks(
          (currentStocks) => {
            const index =
              currentStocks.findIndex(
                (item) =>
                  item.symbol.toUpperCase() ===
                  fullStock.symbol.toUpperCase()
              );

            if (index === -1) {
              return [
                ...currentStocks,
                fullStock,
              ];
            }

            const updated = [
              ...currentStocks,
            ];

            updated[index] = {
              ...updated[index],
              ...fullStock,
            };

            return updated;
          }
        );
      }
    } catch (err) {
      console.error(
        "Unable to load selected stock:",
        err
      );
    } finally {
      setLoadingSelected(false);
    }
  }

  /* ==========================================================
     FILTERED RESULTS
  ========================================================== */

  const filteredStocks =
    useMemo(() => {
      const query =
        searchText
          .toLowerCase()
          .trim();

      /*
       * If the user is searching, prefer
       * dynamic backend results.
       */
      if (query) {
        if (
          searchResults.length > 0
        ) {
          return searchResults.slice(
            0,
            10
          );
        }

        /*
         * Fallback to currently loaded
         * market stocks.
         */
        return stocks
          .filter((stock) => {
            return (
              stock.symbol
                .toLowerCase()
                .includes(query) ||
              stock.name
                .toLowerCase()
                .includes(query) ||
              (
                stock.company ||
                ""
              )
                .toLowerCase()
                .includes(query) ||
              (
                stock.sector ||
                ""
              )
                .toLowerCase()
                .includes(query)
            );
          })
          .slice(0, 10);
      }

      /*
       * No search text:
       * show first 10 normal market stocks.
       */
      return stocks.slice(
        0,
        10
      );
    }, [
      stocks,
      searchResults,
      searchText,
    ]);

  /* ==========================================================
     PRICE
  ========================================================== */

  const currentPrice =
    Number(
      selected?.current_price || 0
    );

  const selectedChange =
    Number(
      selected?.change || 0
    );

  const selectedChangePercent =
    Number(
      selected?.change_percent || 0
    );

  /* ==========================================================
     ORDER VALUE
  ========================================================== */

  const totalValue =
    currentPrice * qty;

  /* ==========================================================
     ESTIMATED CHARGES
  ========================================================== */

  const brokerage =
    Math.max(
      20,
      totalValue * 0.0003
    );

  const stt =
    side === "SELL"
      ? totalValue * 0.001
      : 0;

  const totalPayable =
    side === "BUY"
      ? totalValue +
        brokerage +
        stt
      : totalValue -
        brokerage -
        stt;

  /* ==========================================================
     VALIDATION
  ========================================================== */

  function validateOrder() {
    setError("");
    setMessage("");

    if (!selected) {
      setError(
        "Please select a stock."
      );

      return false;
    }

    if (qty <= 0) {
      setError(
        "Quantity must be greater than 0."
      );

      return false;
    }

    if (!Number.isInteger(qty)) {
      setError(
        "Quantity must be a whole number."
      );

      return false;
    }

    if (currentPrice <= 0) {
      setError(
        "Current price is unavailable for this stock. Please wait for the market data to load."
      );

      return false;
    }

    return true;
  }

  /* ==========================================================
     PLACE ORDER
  ========================================================== */

  async function placeOrder() {
  if (!selected) {
    setError("Please select a stock.");
    return;
  }

  if (qty <= 0 || !Number.isInteger(qty)) {
    setError("Quantity must be a positive whole number.");
    return;
  }

  try {
    setPlacingOrder(true);
    setError("");
    setMessage("");

    const endpoint =
      side === "BUY"
        ? `${API}/market/buy/`
        : `${API}/market/sell/`;

    console.log("=================================");
    console.log("PLACING ORDER");
    console.log("Side:", side);
    console.log("Symbol:", selected.symbol);
    console.log("Quantity:", qty);
    console.log("Endpoint:", endpoint);
    console.log("=================================");

    const response = await fetch(endpoint, {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },

      body: JSON.stringify({
        symbol: selected.symbol,
        qty: qty,
      }),
    });

    // Try to read JSON response
    let data: any = {};

    try {
      data = await response.json();
    } catch {
      data = {};
    }

    console.log(
      "ORDER HTTP STATUS:",
      response.status
    );

    console.log(
      "ORDER RESPONSE:",
      data
    );

    // ======================================================
    // BACKEND ERROR
    // ======================================================

    if (!response.ok) {
      const errorMessage =
        data?.error ||
        data?.details ||
        `Order failed. HTTP ${response.status}`;

      setError(errorMessage);

      console.error(
        "ORDER FAILED:",
        errorMessage
      );

      return;
    }

    // ======================================================
    // SUCCESS
    // ======================================================

    setShowConfirm(false);

    setMessage(
      data?.message ||
        `${side} order completed successfully.`
    );

    console.log(
      "ORDER SUCCESS:",
      data
    );

    // Notify Dashboard / Portfolio / Analytics
    window.dispatchEvent(
      new Event("portfolioUpdated")
    );

    // Refresh market data
    await loadMarket();

  } catch (error: any) {

    console.error(
      "ORDER REQUEST ERROR:",
      error
    );

    setError(
      error?.message ||
        "Unable to connect to the Django server."
    );

  } finally {

    setPlacingOrder(false);

  }
}
  /* ==========================================================
     FORMAT MONEY
  ========================================================== */

  function formatMoney(
    value: number | undefined
  ) {
    return `₹${Number(
      value || 0
    ).toLocaleString(
      "en-IN",
      {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }
    )}`;
  }

  /* ==========================================================
     HANDLE SEARCH INPUT
  ========================================================== */

  function handleSearchChange(
    value: string
  ) {
    setSearchText(value);

    setShowDropdown(true);

    setMessage("");
    setError("");

    /*
     * If cleared, clear remote results.
     */
    if (!value.trim()) {
      setSearchResults([]);
      return;
    }

    /*
     * Search after at least two characters.
     */
    if (value.trim().length >= 2) {
      searchStocks(value);
    } else {
      setSearchResults([]);
    }
  }

  /* ==========================================================
     UI
  ========================================================== */

  return (
    <div className="p-6">

      {/* ========================================================
          HEADER
      ======================================================== */}

      <div className="flex items-center justify-between mb-6">

        <div>
          <h1 className="text-xl font-bold text-gray-900">
            Buy / Sell
          </h1>

          <p className="text-sm text-gray-500 mt-0.5">
            Place orders for NSE/BSE stocks
          </p>
        </div>

        <button
          type="button"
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

      {/* ========================================================
          SUCCESS
      ======================================================== */}

      {message && (
        <div className="flex items-center gap-2 p-3 mb-4 bg-green-50 border border-green-200 rounded-md text-sm text-green-700">
          <CheckCircle size={16} />

          {message}
        </div>
      )}

      {/* ========================================================
          ERROR
      ======================================================== */}

      {error && (
        <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
          <AlertCircle size={16} />

          {error}
        </div>
      )}

      {/* ========================================================
          MAIN GRID
      ======================================================== */}

      <div className="grid grid-cols-3 gap-5">

        {/* ======================================================
            ORDER PANEL
        ====================================================== */}

        <div className="col-span-2 bg-white border border-gray-200 rounded-lg shadow-sm">

          {/* BUY / SELL TABS */}

          <div className="grid grid-cols-2 border-b border-gray-200">

            <button
              type="button"
              onClick={() => {
                setSide("BUY");
                setMessage("");
                setError("");
              }}
              className={`py-3 text-sm font-semibold ${
                side === "BUY"
                  ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                  : "text-gray-500 hover:bg-gray-50"
              }`}
            >
              <span className="flex items-center justify-center gap-2">
                <Plus size={16} />

                BUY
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSide("SELL");
                setMessage("");
                setError("");
              }}
              className={`py-3 text-sm font-semibold ${
                side === "SELL"
                  ? "text-red-600 border-b-2 border-red-600 bg-red-50"
                  : "text-gray-500 hover:bg-gray-50"
              }`}
            >
              <span className="flex items-center justify-center gap-2">
                <Minus size={16} />

                SELL
              </span>
            </button>

          </div>

          <div className="p-5">

            {/* ==================================================
                STOCK SEARCH
            ================================================== */}

            <label className="block text-sm font-medium text-gray-700 mb-2">
              Stock
            </label>

            <div className="relative">

              <Search
                size={17}
                className="absolute left-3 top-3 text-gray-400"
              />

              <input
                type="text"
                value={searchText}
                placeholder="Search any NSE/BSE stock..."
                onChange={(e) =>
                  handleSearchChange(
                    e.target.value
                  )
                }
                onFocus={() =>
                  setShowDropdown(true)
                }
                className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-md text-sm outline-none focus:border-blue-500"
              />

              {searching && (
                <RefreshCw
                  size={15}
                  className="absolute right-3 top-3 text-blue-500 animate-spin"
                />
              )}

              {/* ==================================================
                  SEARCH DROPDOWN
              ================================================== */}

              {showDropdown && (
                <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-72 overflow-y-auto">

                  {filteredStocks.length > 0 ? (
                    filteredStocks.map(
                      (stock) => (
                        <button
                          type="button"
                          key={`${stock.symbol}-${stock.ticker || ""}`}
                          onClick={() =>
                            selectStock(
                              stock
                            )
                          }
                          className="w-full px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-100 last:border-0"
                        >

                          <div className="flex justify-between gap-3">

                            <span className="font-semibold text-sm text-gray-900">
                              {stock.symbol}
                            </span>

                            <span className="text-sm font-medium text-gray-800">
                              {stock.current_price
                                ? formatMoney(
                                    stock.current_price
                                  )
                                : "Loading..."}
                            </span>

                          </div>

                          <div className="flex justify-between gap-3 mt-1">

                            <span className="text-xs text-gray-500 truncate">
                              {stock.name ||
                                stock.company ||
                                stock.symbol}
                            </span>

                            <span
                              className={`text-xs flex-shrink-0 ${
                                Number(
                                  stock.change ||
                                    0
                                ) >= 0
                                  ? "text-green-600"
                                  : "text-red-600"
                              }`}
                            >
                              {Number(
                                stock.change ||
                                  0
                              ) >= 0
                                ? "+"
                                : ""}

                              {Number(
                                stock.change_percent ||
                                  0
                              ).toFixed(2)}
                              %
                            </span>

                          </div>

                          {stock.sector && (
                            <p className="text-[11px] text-gray-400 mt-1">
                              {stock.sector}
                            </p>
                          )}

                        </button>
                      )
                    )
                  ) : searchText.trim().length >= 2 &&
                    !searching ? (
                    <div className="px-4 py-5 text-center">

                      <p className="text-sm text-gray-600">
                        No stock found
                      </p>

                      <p className="text-xs text-gray-400 mt-1">
                        Try another company name or NSE symbol.
                      </p>

                    </div>
                  ) : (
                    <div className="px-4 py-5 text-center">

                      <p className="text-xs text-gray-400">
                        Type at least 2 characters to search stocks.
                      </p>

                    </div>
                  )}

                </div>
              )}

            </div>

            {/* ==================================================
                SELECTED STOCK
            ================================================== */}

            {selected && (
              <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-md">

                <div className="flex justify-between gap-4">

                  <div className="min-w-0">

                    <p className="font-semibold text-gray-900 truncate">
                      {selected.name ||
                        selected.company ||
                        selected.symbol}
                    </p>

                    <p className="text-xs text-gray-500 mt-1">
                      {selected.symbol}

                      {selected.sector
                        ? ` · ${selected.sector}`
                        : ""}
                    </p>

                  </div>

                  <div className="text-right flex-shrink-0">

                    <p className="text-lg font-bold text-gray-900">
                      {loadingSelected &&
                      !selected.current_price
                        ? "Loading..."
                        : formatMoney(
                            selected.current_price
                          )}
                    </p>

                    <p
                      className={`text-xs ${
                        selectedChange >= 0
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {selectedChange >= 0
                        ? "+"
                        : ""}

                      {formatMoney(
                        selectedChange
                      )}

                      {" ("}

                      {selectedChangePercent >=
                      0
                        ? "+"
                        : ""}

                      {selectedChangePercent.toFixed(
                        2
                      )}

                      %)
                    </p>

                  </div>

                </div>

              </div>
            )}

            {/* ==================================================
                QUANTITY
            ================================================== */}

            <div className="mt-5">

              <label className="block text-sm font-medium text-gray-700 mb-2">
                Quantity
              </label>

              <input
                type="number"
                min="1"
                step="1"
                value={qty}
                onChange={(e) => {
                  const value =
                    Number(
                      e.target.value
                    );

                  if (
                    Number.isNaN(
                      value
                    ) ||
                    value < 1
                  ) {
                    setQty(1);
                  } else {
                    setQty(
                      Math.floor(
                        value
                      )
                    );
                  }
                }}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-md text-sm outline-none focus:border-blue-500"
              />

            </div>

            {/* ==================================================
                ORDER SUMMARY
            ================================================== */}

            <div className="mt-6 border-t border-gray-200 pt-5">

              <h2 className="text-sm font-semibold text-gray-800 mb-4">
                Order Summary
              </h2>

              <div className="space-y-3">

                <div className="flex justify-between text-sm">

                  <span className="text-gray-500">
                    Price
                  </span>

                  <span className="font-medium">
                    {formatMoney(
                      currentPrice
                    )}
                  </span>

                </div>

                <div className="flex justify-between text-sm">

                  <span className="text-gray-500">
                    Quantity
                  </span>

                  <span className="font-medium">
                    {qty}
                  </span>

                </div>

                <div className="flex justify-between text-sm">

                  <span className="text-gray-500">
                    Order Value
                  </span>

                  <span className="font-medium">
                    {formatMoney(
                      totalValue
                    )}
                  </span>

                </div>

                <div className="flex justify-between text-sm">

                  <span className="text-gray-500">
                    Brokerage
                  </span>

                  <span className="font-medium">
                    {formatMoney(
                      brokerage
                    )}
                  </span>

                </div>

                <div className="flex justify-between text-sm">

                  <span className="text-gray-500">
                    STT
                  </span>

                  <span className="font-medium">
                    {formatMoney(
                      stt
                    )}
                  </span>

                </div>

                <div className="border-t border-gray-200 pt-3 flex justify-between">

                  <span className="font-semibold">
                    {side === "BUY"
                      ? "Total Payable"
                      : "Estimated Receivable"}
                  </span>

                  <span
                    className={`font-bold ${
                      side === "BUY"
                        ? "text-blue-600"
                        : "text-red-600"
                    }`}
                  >
                    {formatMoney(
                      totalPayable
                    )}
                  </span>

                </div>

              </div>

            </div>

            {/* ==================================================
                PLACE ORDER
            ================================================== */}

            <button
              type="button"
              disabled={
                placingOrder ||
                loadingSelected ||
                !selected ||
                qty <= 0 ||
                currentPrice <= 0
              }
              onClick={() => {
                if (
                  !validateOrder()
                ) {
                  return;
                }

                setShowConfirm(
                  true
                );
              }}
              className={`w-full mt-6 py-3 rounded-md text-sm font-semibold text-white transition-colors ${
                side === "BUY"
                  ? "bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300"
                  : "bg-red-600 hover:bg-red-700 disabled:bg-red-300"
              }`}
            >
              {loadingSelected
                ? "Loading Price..."
                : side === "BUY"
                ? "Buy Stock"
                : "Sell Stock"}
            </button>

          </div>
        </div>

        {/* ======================================================
            MARKET WATCH
        ====================================================== */}

        <div className="bg-white border border-gray-200 rounded-lg shadow-sm h-fit">

          <div className="p-4 border-b border-gray-200">

            <h2 className="font-semibold text-gray-800">
              Market Watch
            </h2>

            <p className="text-xs text-gray-500 mt-1">
              Live prices from Yahoo Finance
            </p>

          </div>

          <div className="divide-y divide-gray-100">

            {stocks
              .slice(0, 8)
              .map((stock) => (
                <button
                  type="button"
                  key={stock.symbol}
                  onClick={() =>
                    selectStock(
                      stock
                    )
                  }
                  className="w-full px-4 py-3 text-left hover:bg-gray-50"
                >

                  <div className="flex justify-between gap-3">

                    <span className="font-semibold text-xs">
                      {stock.symbol}
                    </span>

                    <span className="text-xs font-medium">
                      {formatMoney(
                        stock.current_price
                      )}
                    </span>

                  </div>

                  <div className="flex justify-between gap-3 mt-1">

                    <span className="text-xs text-gray-400 truncate max-w-[150px]">
                      {stock.name ||
                        stock.company ||
                        stock.symbol}
                    </span>

                    <span
                      className={`text-xs ${
                        Number(
                          stock.change ||
                            0
                        ) >= 0
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {Number(
                        stock.change ||
                          0
                      ) >= 0
                        ? "+"
                        : ""}

                      {Number(
                        stock.change_percent ||
                          0
                      ).toFixed(2)}
                      %
                    </span>

                  </div>

                </button>
              ))}

            {stocks.length === 0 &&
              !loading && (
                <div className="p-5 text-center">

                  <p className="text-sm text-gray-500">
                    No market data available.
                  </p>

                </div>
              )}

          </div>
        </div>

      </div>

      {/* ========================================================
          CONFIRMATION MODAL
      ======================================================== */}

      {showConfirm &&
        selected && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">

            <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">

              <h2 className="text-lg font-bold text-gray-900">
                Confirm {side} Order
              </h2>

              <p className="text-sm text-gray-500 mt-1">
                Please verify the order details.
              </p>

              <div className="mt-5 bg-gray-50 rounded-md p-4 space-y-3">

                <div className="flex justify-between text-sm">

                  <span className="text-gray-500">
                    Stock
                  </span>

                  <span className="font-semibold">
                    {selected.symbol}
                  </span>

                </div>

                <div className="flex justify-between text-sm gap-4">

                  <span className="text-gray-500">
                    Company
                  </span>

                  <span className="text-right">
                    {selected.name ||
                      selected.company ||
                      selected.symbol}
                  </span>

                </div>

                <div className="flex justify-between text-sm">

                  <span className="text-gray-500">
                    Quantity
                  </span>

                  <span>
                    {qty}
                  </span>

                </div>

                <div className="flex justify-between text-sm">

                  <span className="text-gray-500">
                    Price
                  </span>

                  <span>
                    {formatMoney(
                      currentPrice
                    )}
                  </span>

                </div>

                <div className="flex justify-between text-sm">

                  <span className="text-gray-500">
                    Order Value
                  </span>

                  <span>
                    {formatMoney(
                      totalValue
                    )}
                  </span>

                </div>

                <div className="flex justify-between text-sm">

                  <span className="text-gray-500">
                    Brokerage
                  </span>

                  <span>
                    {formatMoney(
                      brokerage
                    )}
                  </span>

                </div>

                <div className="flex justify-between text-sm">

                  <span className="text-gray-500">
                    STT
                  </span>

                  <span>
                    {formatMoney(
                      stt
                    )}
                  </span>

                </div>

                <div className="border-t border-gray-200 pt-3 flex justify-between">

                  <span className="font-semibold">
                    {side === "BUY"
                      ? "Total Payable"
                      : "Estimated Receivable"}
                  </span>

                  <span
                    className={`font-bold ${
                      side === "BUY"
                        ? "text-blue-600"
                        : "text-red-600"
                    }`}
                  >
                    {formatMoney(
                      totalPayable
                    )}
                  </span>

                </div>

              </div>

              <div className="flex gap-3 mt-6">

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirm(
                      false
                    )
                  }
                  disabled={
                    placingOrder
                  }
                  className="flex-1 py-2.5 border border-gray-300 rounded-md text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={
                    placeOrder
                  }
                  disabled={
                    placingOrder
                  }
                  className={`flex-1 py-2.5 rounded-md text-sm font-semibold text-white disabled:opacity-60 ${
                    side === "BUY"
                      ? "bg-blue-600 hover:bg-blue-700"
                      : "bg-red-600 hover:bg-red-700"
                  }`}
                >
                  {placingOrder
                    ? "Processing..."
                    : `Confirm ${side}`}
                </button>

              </div>

            </div>
          </div>
        )}

    </div>
  );
}