import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { COLORS, PLATFORMS, formatCurrency } from "../config";
import LoadingSpinner from "../components/LoadingSpinner";
import { fetchIncomeHistory, fetchIncomeSummary, scrapeMockIncome } from "../services/income";
import { handleApiError } from "../services/api";

const SCRAPE_PLATFORMS = [
  "swiggy", "zomato", "uber", "ola",
  "zepto", "blinkit", "rapido", "porter",
];

export default function IncomeScreen() {
  const [state, setState] = useState({ loading: true, error: "", summary: null, history: [] });
  const [scraping, setScraping] = useState(null);   // platform name being scraped
  const [scrapeResult, setScrapeResult] = useState(null);

  useEffect(() => {
    loadIncome();
  }, []);

  const loadIncome = async () => {
    try {
      const summaryRes = await fetchIncomeSummary();
      const historyRes = await fetchIncomeHistory();
      setState({
        loading: false,
        error: "",
        summary: summaryRes.data,
        history: historyRes.data?.items || [],
      });
    } catch (error) {
      setState({
        loading: false,
        error: "Could not load income data",
        summary: {
          total_this_month: 0, total_last_month: 0,
          change_percent: 0, hourly_average: 0,
          best_day: "Start logging income", total_hours_this_month: 0,
        },
        history: [],
      });
    }
  };

  const handleScrape = async (platform) => {
    try {
      setScraping(platform);
      setScrapeResult(null);
      const res = await scrapeMockIncome(platform, false);
      setScrapeResult({ platform, data: res.data });
    } catch (err) {
      Alert.alert("Scrape failed", err?.response?.data?.detail || err.message || "Unknown error");
    } finally {
      setScraping(null);
    }
  };

  const handleScrapeAndSave = async (platform) => {
    try {
      setScraping(platform);
      const res = await scrapeMockIncome(platform, true);
      setScrapeResult({ platform, data: res.data });
      await loadIncome();  // refresh summary + history
      Alert.alert("Saved!", `Today's ₹${res.data?.earnings?.daily?.toLocaleString("en-IN")} from ${platform} added to your income.`);
    } catch (err) {
      Alert.alert("Save failed", err?.response?.data?.detail || err.message || "Unknown error");
    } finally {
      setScraping(null);
    }
  };

  if (state.loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: "center" }}>
        <LoadingSpinner label="Loading income history..." />
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Text style={{ color: COLORS.white, fontSize: 30, fontWeight: "800" }}>Income</Text>
      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 18 }}>
        <Text style={{ color: COLORS.gray }}>This month</Text>
        <Text style={{ color: COLORS.teal, fontSize: 34, fontWeight: "800", marginTop: 8 }}>₹{state.summary.total_this_month.toLocaleString("en-IN")}</Text>
        <Text style={{ color: COLORS.green, marginTop: 8 }}>+{state.summary.change_percent}% vs last month</Text>
        <Text style={{ color: COLORS.gray, marginTop: 10 }}>Best day: {state.summary.best_day}</Text>
        <Text style={{ color: COLORS.gray, marginTop: 4 }}>Hourly average: ₹{state.summary.hourly_average}</Text>
      </View>

      {state.error ? <Text style={{ color: COLORS.red, marginTop: 14 }}>{state.error}</Text> : null}

      {/* ── Scrape Section ── */}
      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700", marginTop: 26, marginBottom: 4 }}>
        Scrape Earnings Screen
      </Text>
      <Text style={{ color: COLORS.gray, fontSize: 13, marginBottom: 14 }}>
        Tap a platform to read earnings from their screen. Tap &amp; hold to scrape + save to your record.
      </Text>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 18 }}>
        {SCRAPE_PLATFORMS.map((p) => {
          const meta = PLATFORMS[p] || { color: COLORS.gray, label: p };
          const isLoading = scraping === p;
          return (
            <TouchableOpacity
              key={p}
              onPress={() => handleScrape(p)}
              onLongPress={() => handleScrapeAndSave(p)}
              disabled={scraping !== null}
              style={{
                backgroundColor: COLORS.card2,
                borderRadius: 12,
                paddingVertical: 10,
                paddingHorizontal: 16,
                borderWidth: 1.5,
                borderColor: scrapeResult?.platform === p ? meta.color : COLORS.darkGray,
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                opacity: scraping !== null && !isLoading ? 0.5 : 1,
              }}
            >
              {isLoading
                ? <ActivityIndicator size="small" color={meta.color} />
                : <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: meta.color }} />
              }
              <Text style={{ color: COLORS.white, fontWeight: "700", fontSize: 13 }}>{meta.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Scrape result card */}
      {scrapeResult && (
        <View style={{ backgroundColor: COLORS.card2, borderRadius: 16, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: (PLATFORMS[scrapeResult.platform]?.color || COLORS.teal) + "55" }}>
          <Text style={{ color: PLATFORMS[scrapeResult.platform]?.color || COLORS.teal, fontWeight: "800", fontSize: 16, marginBottom: 10 }}>
            {PLATFORMS[scrapeResult.platform]?.label || scrapeResult.platform} — Scraped
          </Text>
          {scrapeResult.data?.partner_name && (
            <Text style={{ color: COLORS.gray, fontSize: 12, marginBottom: 8 }}>
              Partner: {scrapeResult.data.partner_name} {scrapeResult.data.partner_id ? `· ${scrapeResult.data.partner_id}` : ""}
            </Text>
          )}
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
            <Text style={{ color: COLORS.gray, fontSize: 13 }}>Today</Text>
            <Text style={{ color: COLORS.white, fontWeight: "700" }}>₹{scrapeResult.data?.earnings?.daily?.toLocaleString("en-IN") || 0}</Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
            <Text style={{ color: COLORS.gray, fontSize: 13 }}>This Week</Text>
            <Text style={{ color: COLORS.white, fontWeight: "700" }}>₹{scrapeResult.data?.earnings?.weekly?.toLocaleString("en-IN") || 0}</Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
            <Text style={{ color: COLORS.gray, fontSize: 13 }}>This Month</Text>
            <Text style={{ color: COLORS.white, fontWeight: "700" }}>₹{scrapeResult.data?.earnings?.monthly?.toLocaleString("en-IN") || 0}</Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: COLORS.gray, fontSize: 13 }}>Transactions found</Text>
            <Text style={{ color: COLORS.white, fontWeight: "700" }}>{scrapeResult.data?.transaction_count || 0}</Text>
          </View>
          <TouchableOpacity
            onPress={() => handleScrapeAndSave(scrapeResult.platform)}
            disabled={scraping !== null}
            style={{ marginTop: 14, backgroundColor: PLATFORMS[scrapeResult.platform]?.color || COLORS.teal, borderRadius: 10, paddingVertical: 10, alignItems: "center" }}
          >
            <Text style={{ color: "#000", fontWeight: "800", fontSize: 14 }}>
              {scraping ? "Saving…" : "Save Today's Earnings →"}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700", marginBottom: 12 }}>Recent entries</Text>
      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 16 }}>
        {state.history.length === 0 && (
          <Text style={{ color: COLORS.gray, textAlign: "center", paddingVertical: 12 }}>No income records yet</Text>
        )}
        {state.history.map((item) => (
          <View key={item.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.card2 }}>
            <Text style={{ color: PLATFORMS[item.platform]?.color || COLORS.white, fontWeight: "700" }}>{PLATFORMS[item.platform]?.label || item.platform}</Text>
            <Text style={{ color: COLORS.white, marginTop: 4 }}>₹{Math.round(item.amount).toLocaleString("en-IN")} · {item.hours_worked} hrs</Text>
            <Text style={{ color: COLORS.gray, marginTop: 4 }}>{item.date} · {item.notes}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
