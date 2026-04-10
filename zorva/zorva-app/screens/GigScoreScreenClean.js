import React, { useEffect, useRef, useState } from "react";
import { Dimensions, Pressable, ScrollView, Share, Text, View } from "react-native";
import Svg, { Circle, Line, Rect } from "react-native-svg";
import { COLORS, formatCurrency } from "../config";
import LoadingSpinner from "../components/LoadingSpinner";
import { fetchGigScore } from "../services/gigscore";
import { api, handleApiError } from "../services/api";

const fallback = {
  score: 0,
  label: "Building",
  breakdown: {
    income_consistency: { score: 15, weight: 30 },
    delivery_record: { score: 0, weight: 20 },
    insurance_history: { score: 10, weight: 15 },
    incident_free: { score: 55, weight: 15 },
    platform_rating: { score: 50, weight: 10 },
    account_age: { score: 0, weight: 10 },
  },
  loan_eligibility: { max_amount: 0, partner_banks: ["Axis Bank", "IDFC First Bank", "Kreditbee"] },
  improvement_tips: [
    "Add a few verified income entries to start building your work history.",
    "Keep your profile active across your linked platforms each week.",
    "Activate Zorva protection to strengthen trust signals for lenders.",
  ],
  history: [],
};

function mapPoint(index, total, value, min, max, width, height, padding = 18) {
  const x = padding + (index * (width - padding * 2)) / Math.max(total - 1, 1);
  const range = Math.max(max - min, 1);
  const y = height - padding - ((value - min) / range) * (height - padding * 2);
  return { x, y };
}

function labelForHistory(value) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return String(value).slice(0, 3);
  }
  return parsed.toLocaleDateString("en-IN", { month: "short" });
}

export default function GigScoreScreenClean() {
  const timerRef = useRef(null);
  const [state, setState] = useState({ loading: true, error: "", data: fallback });
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    const load = async () => {
      try {
        const [result, profileResponse] = await Promise.all([
          fetchGigScore(),
          api.get("/worker/profile"),
        ]);
        const totalIncomeRecords = profileResponse.data.data?.total_income_records || 0;
        const data = totalIncomeRecords
          ? { ...fallback, ...result.data }
          : fallback;
        setState({ loading: false, error: "", data });
        animateScore(data.score);
      } catch (error) {
        setState({ loading: false, error: handleApiError(error), data: fallback });
        animateScore(fallback.score);
      }
    };

    load();
    return () => clearInterval(timerRef.current);
  }, []);

  const animateScore = (target) => {
    clearInterval(timerRef.current);
    let current = 0;
    timerRef.current = setInterval(() => {
      current += Math.max(6, Math.round(Math.max(target, 60) / 24));
      if (current >= target) {
        current = target;
        clearInterval(timerRef.current);
      }
      setAnimatedScore(current);
    }, 40);
  };

  if (state.loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: "center" }}>
        <LoadingSpinner label="Computing GigScore..." />
      </View>
    );
  }

  const chartData = (state.data.history || []).map((item, index) => ({ x: index + 1, y: item.score, label: labelForHistory(item.date) }));
  const progressColor = state.data.score <= 300 ? COLORS.red : state.data.score <= 600 ? COLORS.amber : COLORS.teal;
  const chartWidth = Math.max(Dimensions.get("window").width - 76, 260);
  const chartHeight = 180;
  const values = chartData.map((item) => item.y);
  const minValue = values.length ? Math.min(...values) : 0;
  const maxValue = values.length ? Math.max(...values) : 1;
  const maxLoan = state.data.loan_eligibility?.max_amount || 0;

  const shareScore = async () => {
    await Share.share({
      message: maxLoan
        ? `My Zorva GigScore is ${state.data.score}/900. I am currently eligible for up to ${formatCurrency(maxLoan)} in formal credit.`
        : `My Zorva GigScore is ${state.data.score}/900. I am building verified work history with Zorva.`,
    });
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <View style={{ alignItems: "center" }}>
        <View style={{ width: 220, height: 220, borderRadius: 110, borderWidth: 14, borderColor: progressColor, justifyContent: "center", alignItems: "center", marginTop: 10 }}>
          <Text style={{ color: progressColor, fontSize: 52, fontWeight: "800" }}>{animatedScore}</Text>
          <Text style={{ color: COLORS.gray, marginTop: 6 }}>/ 900</Text>
        </View>
        <Text style={{ color: COLORS.white, fontSize: 26, fontWeight: "800", marginTop: 18 }}>{String(state.data.label).toUpperCase()}</Text>
        <Text style={{ color: maxLoan ? COLORS.green : COLORS.gray, marginTop: 6 }}>
          {maxLoan ? `You qualify for loans up to ${formatCurrency(maxLoan)}` : "Build your verified history to unlock formal credit"}
        </Text>
      </View>

      {state.error ? <Text style={{ color: COLORS.red, marginTop: 16 }}>{state.error}</Text> : null}

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 22 }}>
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700", marginBottom: 14 }}>Score Breakdown</Text>
        {Object.entries(state.data.breakdown).map(([key, value]) => (
          <View key={key} style={{ marginBottom: 14 }}>
            <Text style={{ color: COLORS.gray, marginBottom: 6 }}>{key.replaceAll("_", " ")} ({value.weight}%)</Text>
            <View style={{ height: 10, borderRadius: 999, backgroundColor: COLORS.card2 }}>
              <View style={{ width: `${value.score}%`, height: 10, borderRadius: 999, backgroundColor: progressColor }} />
            </View>
            <Text style={{ color: COLORS.white, marginTop: 4 }}>{value.score}%</Text>
          </View>
        ))}
      </View>

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 20 }}>
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700" }}>Loan Eligibility</Text>
        <Text style={{ color: maxLoan ? COLORS.green : COLORS.gray, fontSize: 20, fontWeight: "800", marginTop: 10 }}>
          {maxLoan ? `You qualify for loans up to ${formatCurrency(maxLoan)}` : "Not eligible yet"}
        </Text>
        <Text style={{ color: COLORS.gray, marginTop: 8 }}>
          Partner banks: {(state.data.loan_eligibility?.partner_banks || []).join(", ")}
        </Text>
      </View>

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 20 }}>
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700" }}>Improvement Tips</Text>
        {state.data.improvement_tips.map((tip) => (
          <Text key={tip} style={{ color: COLORS.gray, marginTop: 12 }}>• {tip}</Text>
        ))}
      </View>

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 20 }}>
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700", marginBottom: 12 }}>Score History</Text>
        {chartData.length ? (
          <View style={{ height: 200 }}>
            <Svg width={chartWidth} height={chartHeight}>
              <Rect x="0" y="0" width={chartWidth} height={chartHeight} rx="20" fill={COLORS.card} />
              {chartData.map((item, index) => {
                const point = mapPoint(index, chartData.length, item.y, minValue, maxValue, chartWidth, chartHeight);
                const next = chartData[index + 1]
                  ? mapPoint(index + 1, chartData.length, chartData[index + 1].y, minValue, maxValue, chartWidth, chartHeight)
                  : null;
                return (
                  <React.Fragment key={item.label}>
                    {next ? <Line x1={point.x} y1={point.y} x2={next.x} y2={next.y} stroke={progressColor} strokeWidth="3" /> : null}
                    <Circle cx={point.x} cy={point.y} r="5" fill={progressColor} />
                  </React.Fragment>
                );
              })}
            </Svg>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 10, paddingHorizontal: 4 }}>
              {chartData.map((item) => (
                <Text key={item.label} style={{ color: COLORS.gray, fontSize: 11 }}>{item.label}</Text>
              ))}
            </View>
          </View>
        ) : (
          <Text style={{ color: COLORS.gray, lineHeight: 22 }}>
            Your score history will appear after your first few verified work updates.
          </Text>
        )}
      </View>

      <Pressable onPress={shareScore} style={{ backgroundColor: COLORS.purple, borderRadius: 18, paddingVertical: 16, alignItems: "center", marginTop: 20 }}>
        <Text style={{ color: COLORS.white, fontWeight: "800" }}>Share My Score</Text>
      </Pressable>
    </ScrollView>
  );
}
