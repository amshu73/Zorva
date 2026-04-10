import React, { useCallback, useMemo, useState } from "react";
import { Dimensions, Pressable, ScrollView, Text, View } from "react-native";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { COLORS, PLATFORMS, formatCurrency } from "../config";
import GigScoreCard from "../components/GigScoreCard";
import PlatformCard from "../components/PlatformCard";
import StatCard from "../components/StatCard";
import InsuranceBadge from "../components/InsuranceBadge";
import LoadingSpinner from "../components/LoadingSpinner";
import { api, handleApiError } from "../services/api";
import { getSessionWorker } from "../services/auth";

const DEFAULT_PLATFORM_TOTALS = {
  swiggy: 0,
  ola: 0,
  zomato: 0,
  dunzo: 0,
  rapido: 0,
};

function buildEmptyDailyChart() {
  return Array.from({ length: 30 }, (_, index) => {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() - (29 - index));
    return {
      date: targetDate.toISOString().split("T")[0],
      amount: 0,
    };
  });
}

function createEmptyDashboardData(sessionWorker = {}) {
  return {
    worker: {
      name: sessionWorker.name || "Worker",
      gigscore: sessionWorker.gigscore || 0,
      platforms: sessionWorker.platforms || [],
      active_insurance: false,
    },
    summary: {
      total_this_month: 0,
      total_last_month: 0,
      by_platform: DEFAULT_PLATFORM_TOTALS,
      daily_chart: buildEmptyDailyChart(),
      hourly_average: 0,
      best_day: "Start logging income",
      total_hours_this_month: 0,
    },
    recent: [],
    optimiser: {
      best_zones: [],
      estimated_extra_monthly: 0,
      personalized: false,
    },
    insuranceActive: false,
  };
}

function buildChartPath(data, width, height, padding = 18) {
  if (!data.length) {
    return "";
  }
  const values = data.map((item) => item.y);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 1);
  return data
    .map((item, index) => {
      const x = padding + (index * (width - padding * 2)) / Math.max(data.length - 1, 1);
      const y = height - padding - ((item.y - min) / range) * (height - padding * 2);
      return `${index === 0 ? "M" : "L"} ${x} ${y}`;
    })
    .join(" ");
}

function scoreLabel(score) {
  if (score <= 300) {
    return "BUILDING";
  }
  if (score <= 600) {
    return "FAIR";
  }
  if (score <= 750) {
    return "GOOD";
  }
  return "EXCELLENT";
}

function formatChartLabel(value) {
  if (!value) {
    return "";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return String(value).slice(0, 3);
  }
  return parsed.toLocaleDateString("en-IN", { weekday: "short" });
}

export default function DashboardScreen() {
  const navigation = useNavigation();
  const [state, setState] = useState({ loading: true, error: "", data: createEmptyDashboardData() });
  const [tipVisible, setTipVisible] = useState(true);
  const [isFemale, setIsFemale] = useState(false);

  const openFeature = (screen) => {
    if (["Home", "Income", "Score", "Shield"].includes(screen)) {
      navigation.navigate(screen);
      return;
    }
    navigation.navigate("More", { screen });
  };

  React.useEffect(() => {
    getSessionWorker().then((w) => setIsFemale(w?.gender === "female"));
  }, []);

  useFocusEffect(useCallback(() => {
    const load = async () => {
      const workerRaw = await AsyncStorage.getItem("zorva_worker");
      const worker = workerRaw ? JSON.parse(workerRaw) : {};
      const emptyData = createEmptyDashboardData(worker);
      
      // Raju demo dashboard data for offline demo
      const rajuDemoData = {
        worker: { ...emptyData.worker, ...worker, gigscore: 724 },
        summary: {
          total_this_month: 18400,
          total_last_month: 16550,
          by_platform: { swiggy: 8200, ola: 6100, zomato: 4100 },
          daily_chart: Array.from({ length: 30 }, (_, i) => {
            const date = new Date();
            date.setDate(date.getDate() - (29 - i));
            return {
              date: date.toISOString().split("T")[0],
              amount: [0, 450, 520, 0, 680, 590, 0, 750, 620, 0, 710, 550, 0, 800, 670, 0, 680, 610, 0, 700, 560, 0, 820, 650, 0, 770, 580, 0, 780, 620][i] || 0,
            };
          }),
          hourly_average: 612,
          best_day: "Thursday",
          total_hours_this_month: 30,
        },
        recent: [
          { id: 1, platform: "swiggy", amount: 245, date: new Date(Date.now() - 86400000).toISOString(), type: "delivery" },
          { id: 2, platform: "ola", amount: 380, date: new Date(Date.now() - 172800000).toISOString(), type: "ride" },
          { id: 3, platform: "zomato", amount: 190, date: new Date(Date.now() - 259200000).toISOString(), type: "delivery" },
        ],
        optimiser: {
          best_zones: [{ zone: "Koramangala", avg_earnings_per_hour: 185, peak_time: "7PM-10PM" }],
          estimated_extra_monthly: 3800,
          personalized: true,
        },
        insuranceActive: true,
      };
      
      try {
        const [incomeRes, historyRes, insuranceRes, workerRes, optimiserRes] = await Promise.allSettled([
          api.get("/income/summary"),
          api.get("/income/history?limit=5&page=1"),
          api.get("/insurance/policy"),
          api.get("/worker/profile"),
          api.get("/optimiser/recommendations"),
        ]);
        const workerProfile = workerRes.status === "fulfilled" ? workerRes.value.data.data : {};
        
        // Try to fetch real data from APIs first
        // Use Raju demo data ONLY if API calls fail completely
        const useRajuDemo = worker.offline && incomeRes.status === "rejected";
        
        setState({
          loading: false,
          error: "",
          data: useRajuDemo
            ? rajuDemoData
            : {
                worker: {
                  ...emptyData.worker,
                  ...worker,
                  ...workerProfile,
                  gigscore: workerProfile.gigscore ?? worker.gigscore ?? 0,
                },
                summary: incomeRes.status === "fulfilled"
                  ? {
                      ...emptyData.summary,
                      ...incomeRes.value.data.data,
                      by_platform: {
                        ...DEFAULT_PLATFORM_TOTALS,
                        ...(incomeRes.value.data.data.by_platform || {}),
                      },
                    }
                  : emptyData.summary,
                recent: historyRes.status === "fulfilled" ? historyRes.value.data.data.items : emptyData.recent,
                optimiser: optimiserRes.status === "fulfilled"
                  ? {
                      ...emptyData.optimiser,
                      ...optimiserRes.value.data.data,
                    }
                  : emptyData.optimiser,
                insuranceActive: insuranceRes.status === "fulfilled" ? insuranceRes.value.data.data.status === "active" : workerProfile.active_insurance ?? false,
              },
        });
      } catch (error) {
        setState({ loading: false, error: handleApiError(error), data: emptyData });
      }
    };
    load();
  }, []));

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }, []);

  if (state.loading) {
    return <View style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: "center" }}><LoadingSpinner label="Loading your dashboard..." /></View>;
  }

  const chartData = state.data.summary.daily_chart.slice(-7).map((item, index) => ({ x: index + 1, y: item.amount, label: formatChartLabel(item.date) }));
  const platformTotal = Object.values(state.data.summary.by_platform).reduce((sum, value) => sum + value, 0);
  const platformCount = state.data.worker.platforms?.length || Object.values(state.data.summary.by_platform).filter((value) => value > 0).length;
  const chartWidth = Math.max(Dimensions.get("window").width - 76, 260);
  const chartHeight = 180;
  const linePath = buildChartPath(chartData, chartWidth, chartHeight);
  const areaPath = `${linePath} L ${chartWidth - 18} ${chartHeight - 18} L 18 ${chartHeight - 18} Z`;
  const topZone = state.data.optimiser.best_zones?.[0];
  const hasPersonalisedOptimiser = Boolean(state.data.optimiser.personalized && topZone);
  const monthlyChange = state.data.summary.total_last_month
    ? (((state.data.summary.total_this_month - state.data.summary.total_last_month) / state.data.summary.total_last_month) * 100).toFixed(1)
    : state.data.summary.total_this_month ? "100.0" : "0.0";
  const monthlyChangeText = state.data.summary.total_this_month || state.data.summary.total_last_month
    ? `${Number(monthlyChange) >= 0 ? "+" : ""}${monthlyChange}% vs last month`
    : "Start tracking to unlock trends";
  const loanAmount = state.data.worker.gigscore >= 700 ? 100000 : state.data.worker.gigscore >= 500 ? 50000 : state.data.worker.gigscore >= 300 ? 20000 : 0;
  const displayedPlatforms = Array.from(
    new Set([...(state.data.worker.platforms || []), ...Object.keys(state.data.summary.by_platform || {}).filter((key) => state.data.summary.by_platform[key] > 0)])
  ).slice(0, 3);
  const platformKeys = displayedPlatforms.length ? displayedPlatforms : ["swiggy", "ola", "zomato"];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
        <View>
          <Text style={{ color: COLORS.gray, fontWeight: "700", letterSpacing: 0.5 }}>LIVE PROTECTION OS</Text>
          <Text style={{ color: COLORS.gray, marginTop: 8 }}>{greeting},</Text>
          <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: "800" }}>{state.data.worker.name || "Worker"}</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <View style={{ backgroundColor: COLORS.card, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 }}>
            <Text style={{ color: COLORS.teal, fontWeight: "800" }}>Bengaluru live</Text>
          </View>
          <Text style={{ color: COLORS.gray, marginTop: 10 }}>3 systems armed</Text>
        </View>
      </View>

      <Pressable onPress={() => navigation.navigate("Score")}>
        <GigScoreCard
          score={state.data.worker.gigscore || 0}
          label={scoreLabel(state.data.worker.gigscore || 0)}
          subtitle={loanAmount ? `Eligible for formal loans up to ${formatCurrency(loanAmount)}` : "Add work history to unlock formal credit access"}
        />
      </Pressable>

      <View style={{ flexDirection: "row", marginTop: 18 }}>
        <StatCard title="This Month" value={formatCurrency(state.data.summary.total_this_month)} accent={COLORS.teal} subtitle={monthlyChangeText} />
        <StatCard title="Platforms" value={`${platformCount} active`} accent={COLORS.purple} subtitle="Cross-platform identity" />
        <View style={{ flex: 1, backgroundColor: COLORS.card, borderRadius: 20, padding: 16 }}>
          <Text style={{ color: COLORS.gray, fontSize: 12 }}>Insurance</Text>
          <View style={{ marginTop: 10 }}><InsuranceBadge active={state.data.insuranceActive} /></View>
          <Text style={{ color: COLORS.gray, fontSize: 11, marginTop: 10 }}>Cross-platform shield</Text>
        </View>
      </View>

      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 18 }}>
        <Pressable
          onPress={() => openFeature("Saathi")}
          style={{
            width: "48%",
            backgroundColor: COLORS.card,
            borderRadius: 24,
            padding: 18,
            borderWidth: 1,
            borderColor: "rgba(0,212,168,0.30)",
          }}
        >
          <Text style={{ color: COLORS.teal, fontWeight: "800", letterSpacing: 1.2 }}>SAATHI AI</Text>
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: "800", marginTop: 10 }}>Talk in your language. Hear replies back.</Text>
          <Text style={{ color: COLORS.gray, marginTop: 10, lineHeight: 20 }}>Loans, claims, safer routes, appeals, and schemes with voice support.</Text>
        </Pressable>

        {isFemale && (
        <Pressable
          onPress={() => openFeature("Women Mode")}
          style={{
            width: "48%",
            backgroundColor: COLORS.card,
            borderRadius: 24,
            padding: 18,
            borderWidth: 1,
            borderColor: "rgba(236,72,153,0.28)",
          }}
        >
          <Text style={{ color: COLORS.pink, fontWeight: "800", letterSpacing: 1.2 }}>SAKHI MODE</Text>
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: "800", marginTop: 10 }}>Women-first protection designed for late shifts.</Text>
          <Text style={{ color: COLORS.gray, marginTop: 10, lineHeight: 20 }}>Guardian pulse, safer stops, stealth phrase, and verified responder priority.</Text>
        </Pressable>
        )}
      </View>

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 20 }}>
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700" }}>Income This Week</Text>
        <View style={{ height: 220, marginTop: 18 }}>
          <Svg width={chartWidth} height={chartHeight}>
            <Defs>
              <LinearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="rgba(0,212,168,0.38)" />
                <Stop offset="100%" stopColor="rgba(0,212,168,0.04)" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width={chartWidth} height={chartHeight} rx="20" fill={COLORS.card} />
            <Path d={areaPath} fill="url(#chartFill)" />
            <Path d={linePath} fill="none" stroke={COLORS.teal} strokeWidth="3" />
          </Svg>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 10, paddingHorizontal: 4 }}>
            {chartData.map((item) => (
              <Text key={item.label} style={{ color: COLORS.gray, fontSize: 11 }}>{item.label}</Text>
            ))}
          </View>
        </View>
      </View>

      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700", marginTop: 24, marginBottom: 12 }}>Earnings by Platform</Text>
      <View style={{ flexDirection: "row" }}>
        {platformKeys.map((key) => (
          <PlatformCard
            key={key}
            label={PLATFORMS[key]?.label || key}
            amount={formatCurrency(state.data.summary.by_platform[key] || 0)}
            color={PLATFORMS[key]?.color || COLORS.teal}
            percentage={platformTotal ? Math.round(((state.data.summary.by_platform[key] || 0) / platformTotal) * 100) : 0}
          />
        ))}
      </View>

      {tipVisible && hasPersonalisedOptimiser ? (
        <View style={{ backgroundColor: "rgba(252,211,77,0.14)", borderRadius: 24, padding: 18, marginTop: 20 }}>
          <Text style={{ color: COLORS.amber, fontWeight: "800", fontSize: 16 }}>Tonight&apos;s Best Zone</Text>
          <Text style={{ color: COLORS.white, marginTop: 8, fontSize: 18 }}>
            {topZone.zone} {topZone.peak_time} - Avg {formatCurrency(topZone.avg_earnings_per_hour)}/hr
          </Text>
          <Text style={{ color: COLORS.gray, marginTop: 8 }}>
            Following this window can add about {formatCurrency(state.data.optimiser.estimated_extra_monthly || 0)} this month.
          </Text>
          <View style={{ flexDirection: "row", marginTop: 12 }}>
            <Pressable onPress={() => openFeature("Optimiser")} style={{ alignSelf: "flex-start", backgroundColor: COLORS.card, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 }}>
              <Text style={{ color: COLORS.white, fontWeight: "700" }}>Open optimiser</Text>
            </Pressable>
            <Pressable onPress={() => setTipVisible(false)} style={{ alignSelf: "flex-start", marginLeft: 10, backgroundColor: COLORS.card, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 }}>
              <Text style={{ color: COLORS.gray }}>Dismiss</Text>
            </Pressable>
          </View>
        </View>
      ) : tipVisible ? (
        <View style={{ backgroundColor: "rgba(139,92,246,0.12)", borderRadius: 24, padding: 18, marginTop: 20 }}>
          <Text style={{ color: COLORS.purple, fontWeight: "800", fontSize: 16 }}>Unlock Personalised Tips</Text>
          <Text style={{ color: COLORS.white, marginTop: 8, fontSize: 18 }}>
            Add a few income entries and Zorva will start suggesting your best zones and peak windows.
          </Text>
          <Text style={{ color: COLORS.gray, marginTop: 8 }}>
            We&apos;ll build your weekly trendline, route intelligence, and smarter earning windows from your own work history.
          </Text>
          <View style={{ flexDirection: "row", marginTop: 12 }}>
            <Pressable onPress={() => openFeature("Income")} style={{ alignSelf: "flex-start", backgroundColor: COLORS.card, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 }}>
              <Text style={{ color: COLORS.white, fontWeight: "700" }}>Add income</Text>
            </Pressable>
            <Pressable onPress={() => setTipVisible(false)} style={{ alignSelf: "flex-start", marginLeft: 10, backgroundColor: COLORS.card, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 }}>
              <Text style={{ color: COLORS.gray }}>Dismiss</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700", marginTop: 24, marginBottom: 12 }}>Quick Actions</Text>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Pressable onPress={() => openFeature("SOS")} style={{ width: "48%", backgroundColor: COLORS.card, borderRadius: 22, padding: 18 }}>
          <Text style={{ color: COLORS.red, fontWeight: "800", letterSpacing: 1.1 }}>SOS SHIELD</Text>
          <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: "800", marginTop: 10 }}>One press opens peer and police escalation.</Text>
        </Pressable>
        <View style={{ width: "48%", justifyContent: "space-between" }}>
          {[
            ["Income", "Income"],
            ["GigScore", "Score"],
            ["Insurance", "Shield"],
          ].map(([label, route]) => (
            <Pressable key={label} onPress={() => openFeature(route)} style={{ backgroundColor: COLORS.card, borderRadius: 18, paddingVertical: 16, paddingHorizontal: 16, marginBottom: 10 }}>
              <Text style={{ color: COLORS.white, fontWeight: "800" }}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700", marginTop: 24, marginBottom: 12 }}>Recent Activity</Text>
      {state.error ? <Text style={{ color: COLORS.red, marginBottom: 10 }}>{state.error}</Text> : null}
      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 16 }}>
        {state.data.recent.length ? state.data.recent.map((item) => (
          <View key={item.id} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.card2 }}>
            <View>
              <Text style={{ color: COLORS.white, fontWeight: "600" }}>{PLATFORMS[item.platform]?.label || item.platform}</Text>
              <Text style={{ color: COLORS.gray, fontSize: 12 }}>{item.date}</Text>
            </View>
            <Text style={{ color: COLORS.teal, fontWeight: "700" }}>{formatCurrency(item.amount)}</Text>
          </View>
        )) : (
          <Text style={{ color: COLORS.gray, lineHeight: 22 }}>
            No income activity yet. Add your first shift to start building your GigScore, earnings trends, and protection insights.
          </Text>
        )}
      </View>
    </ScrollView>
  );
}
