import React, { useEffect, useRef, useState } from "react";
import { Dimensions, Modal, Pressable, ScrollView, Share, Text, View } from "react-native";
import Svg, { Circle, Line, Rect } from "react-native-svg";
import { COLORS, formatCurrency } from "../config";
import LoadingSpinner from "../components/LoadingSpinner";
import { fetchGigScore } from "../services/gigscore";
import { handleApiError } from "../services/api";

const fallback = {
  score: 724,
  label: "Good",
  breakdown: {
    income_consistency: { score: 76, weight: 30 },
    delivery_record: { score: 62, weight: 20 },
    insurance_history: { score: 84, weight: 15 },
    incident_free: { score: 90, weight: 15 },
    platform_rating: { score: 88, weight: 10 },
    account_age: { score: 65, weight: 10 },
  },
  loan_eligibility: { max_amount: 50000, partner_banks: ["Axis Bank", "IDFC First Bank", "Kreditbee"] },
  improvement_tips: [
    "Work your best 2 peak windows every week to smooth earnings volatility.",
    "Keep monthly insurance active to strengthen lender trust.",
    "Avoid late-night fatigue shifts that could affect platform ratings.",
  ],
  history: [
    { date: "Nov", score: 682 },
    { date: "Dec", score: 690 },
    { date: "Jan", score: 701 },
    { date: "Feb", score: 710 },
    { date: "Mar", score: 718 },
    { date: "Apr", score: 724 },
  ],
};

const ALL_BANKS = [
  { name: "FlexSalary",                  emoji: "⚡",  tenure: "10 – 24 months", rate: "18% p.a.",   note: "Same-day disbursal",           minScore: 400, maxLoanMultiplier: 0.4 },
  { name: "Kreditbee",                   emoji: "📲",  tenure: "3 – 15 months",  rate: "18% p.a.",   note: "2-min approval via app",        minScore: 450, maxLoanMultiplier: 0.5 },
  { name: "MoneyTap",                    emoji: "💳",  tenure: "2 – 36 months",  rate: "15% p.a.",   note: "Revolving credit line",         minScore: 500, maxLoanMultiplier: 0.65 },
  { name: "Fincare Small Finance Bank",  emoji: "🏪",  tenure: "6 – 24 months",  rate: "20% p.a.",   note: "Doorstep documentation",        minScore: 550, maxLoanMultiplier: 0.75 },
  { name: "IDFC First Bank",             emoji: "🏛️", tenure: "12 – 48 months", rate: "15.5% p.a.", note: "Zero foreclosure charges",      minScore: 600, maxLoanMultiplier: 0.9 },
  { name: "Axis Bank",                   emoji: "🏦",  tenure: "6 – 36 months",  rate: "17% p.a.",   note: "Instant digital approval",      minScore: 650, maxLoanMultiplier: 1.0 },
];

function mapPoint(index, total, value, min, max, width, height, padding = 18) {
  const x = padding + (index * (width - padding * 2)) / Math.max(total - 1, 1);
  const range = Math.max(max - min, 1);
  const y = height - padding - ((value - min) / range) * (height - padding * 2);
  return { x, y };
}

export default function GigScoreScreen() {
  const timerRef = useRef(null);
  const [state, setState] = useState({ loading: true, error: "", data: fallback });
  const [animatedScore, setAnimatedScore] = useState(0);
  const [loanModalVisible, setLoanModalVisible] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const result = await fetchGigScore();
        setState({ loading: false, error: "", data: result.data });
        animateScore(result.data.score);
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
      current += Math.max(8, Math.round(target / 24));
      if (current >= target) {
        current = target;
        clearInterval(timerRef.current);
      }
      setAnimatedScore(current);
    }, 40);
  };

  if (state.loading) {
    return <View style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: "center" }}><LoadingSpinner label="Computing GigScore..." /></View>;
  }

  const chartData = state.data.history.map((item, index) => ({ x: index + 1, y: item.score, label: item.date }));
  const progressColor = state.data.score <= 300 ? COLORS.red : state.data.score <= 600 ? COLORS.amber : COLORS.teal;
  const chartWidth = Math.max(Dimensions.get("window").width - 76, 260);
  const chartHeight = 180;
  const values = chartData.map((item) => item.y);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const maxLoan = state.data.loan_eligibility?.max_amount || 0;
  const eligibleBanks = ALL_BANKS.filter((b) => state.data.score >= b.minScore);
  const lockedBanks = ALL_BANKS.filter((b) => state.data.score < b.minScore);

  const shareScore = async () => {
    await Share.share({
      message: `My Zorva GigScore is ${state.data.score}/900. I am currently eligible for up to ${formatCurrency(maxLoan)} in formal credit.`,
    });
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <View style={{ alignItems: "center" }}>
        <View style={{ width: 220, height: 220, borderRadius: 110, borderWidth: 14, borderColor: progressColor, justifyContent: "center", alignItems: "center", marginTop: 10 }}>
          <Text style={{ color: progressColor, fontSize: 52, fontWeight: "800" }}>{animatedScore}</Text>
          <Text style={{ color: COLORS.gray, marginTop: 6 }}>/ 900</Text>
        </View>
        <Text style={{ color: COLORS.white, fontSize: 26, fontWeight: "800", marginTop: 18 }}>{state.data.label.toUpperCase()}</Text>
        <Text style={{ color: COLORS.green, marginTop: 6 }}>You qualify for loans up to {formatCurrency(maxLoan)}</Text>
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

      <Pressable onPress={() => setLoanModalVisible(true)} style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 20 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700" }}>Loan Eligibility</Text>
          <Text style={{ color: COLORS.teal, fontSize: 18 }}>›</Text>
        </View>
        <Text style={{ color: COLORS.green, fontSize: 20, fontWeight: "800", marginTop: 10 }}>You qualify for loans up to {formatCurrency(maxLoan)}</Text>
        <Text style={{ color: COLORS.gray, marginTop: 6, fontSize: 13 }}>{eligibleBanks.length} banks ready to lend · Tap to view offers</Text>
      </Pressable>

      <Modal visible={loanModalVisible} animationType="slide" transparent onRequestClose={() => setLoanModalVisible(false)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: COLORS.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, maxHeight: "85%" }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: "800" }}>Loan Offers</Text>
              <Pressable onPress={() => setLoanModalVisible(false)}>
                <Text style={{ color: COLORS.gray, fontSize: 22, lineHeight: 26 }}>✕</Text>
              </Pressable>
            </View>
            <Text style={{ color: COLORS.gray, fontSize: 13, marginBottom: 18 }}>Your GigScore: <Text style={{ color: progressColor, fontWeight: "700" }}>{state.data.score}/900</Text></Text>
            <ScrollView showsVerticalScrollIndicator={false}>

              {eligibleBanks.length === 0 && (
                <View style={{ alignItems: "center", padding: 24 }}>
                  <Text style={{ fontSize: 36 }}>📉</Text>
                  <Text style={{ color: COLORS.white, fontWeight: "700", marginTop: 12, textAlign: "center" }}>Score too low for any offer</Text>
                  <Text style={{ color: COLORS.gray, marginTop: 8, textAlign: "center" }}>Reach a GigScore of 400+ to unlock your first loan offer.</Text>
                </View>
              )}

              {eligibleBanks.map((bank, idx) => {
                const bankLoan = Math.round(maxLoan * bank.maxLoanMultiplier);
                return (
                  <View key={String(idx)} style={{ backgroundColor: COLORS.bg, borderRadius: 18, padding: 16, marginBottom: 12 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
                      <Text style={{ fontSize: 26, marginRight: 10 }}>{bank.emoji}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: COLORS.white, fontWeight: "700", fontSize: 15 }}>{bank.name}</Text>
                        <Text style={{ color: COLORS.teal, fontSize: 11, marginTop: 2 }}>{bank.note}</Text>
                      </View>
                      <View style={{ backgroundColor: "rgba(0,212,168,0.15)", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
                        <Text style={{ color: COLORS.teal, fontSize: 10, fontWeight: "700" }}>ELIGIBLE ✓</Text>
                      </View>
                    </View>
                    <View style={{ flexDirection: "row" }}>
                      <View style={{ flex: 1, backgroundColor: COLORS.card, borderRadius: 12, padding: 10, marginRight: 6, alignItems: "center" }}>
                        <Text style={{ color: COLORS.gray, fontSize: 10, marginBottom: 4 }}>LOAN AMOUNT</Text>
                        <Text style={{ color: COLORS.green, fontWeight: "800", fontSize: 14 }}>up to {formatCurrency(bankLoan)}</Text>
                      </View>
                      <View style={{ flex: 1, backgroundColor: COLORS.card, borderRadius: 12, padding: 10, marginHorizontal: 3, alignItems: "center" }}>
                        <Text style={{ color: COLORS.gray, fontSize: 10, marginBottom: 4 }}>TENURE</Text>
                        <Text style={{ color: COLORS.white, fontWeight: "700", fontSize: 12, textAlign: "center" }}>{bank.tenure}</Text>
                      </View>
                      <View style={{ flex: 1, backgroundColor: COLORS.card, borderRadius: 12, padding: 10, marginLeft: 6, alignItems: "center" }}>
                        <Text style={{ color: COLORS.gray, fontSize: 10, marginBottom: 4 }}>INTEREST</Text>
                        <Text style={{ color: COLORS.amber, fontWeight: "700", fontSize: 13 }}>{bank.rate}</Text>
                      </View>
                    </View>
                  </View>
                );
              })}

              {lockedBanks.length > 0 && (
                <>
                  <Text style={{ color: COLORS.gray, fontSize: 13, fontWeight: "600", marginTop: 8, marginBottom: 12 }}>🔒 Unlock by improving your score</Text>
                  {lockedBanks.map((bank, idx) => (
                    <View key={String(idx)} style={{ backgroundColor: COLORS.bg, borderRadius: 18, padding: 16, marginBottom: 10, opacity: 0.45 }}>
                      <View style={{ flexDirection: "row", alignItems: "center" }}>
                        <Text style={{ fontSize: 24, marginRight: 10 }}>{bank.emoji}</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: COLORS.white, fontWeight: "700", fontSize: 15 }}>{bank.name}</Text>
                          <Text style={{ color: COLORS.gray, fontSize: 11, marginTop: 2 }}>Requires GigScore {bank.minScore}+</Text>
                        </View>
                        <View style={{ backgroundColor: COLORS.card2, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
                          <Text style={{ color: COLORS.gray, fontSize: 10, fontWeight: "700" }}>NEED {bank.minScore}+</Text>
                        </View>
                      </View>
                    </View>
                  ))}
                </>
              )}

              <View style={{ height: 16 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 20 }}>
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700" }}>Improvement Tips</Text>
        {state.data.improvement_tips.map((tip) => (
          <Text key={tip} style={{ color: COLORS.gray, marginTop: 12 }}>• {tip}</Text>
        ))}
      </View>

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 20 }}>
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700", marginBottom: 12 }}>Score History</Text>
        <View style={{ height: 200 }}>
          <Svg width={chartWidth} height={chartHeight}>
            <Rect x="0" y="0" width={chartWidth} height={chartHeight} rx="20" fill={COLORS.card} />
            {chartData.map((item, index) => {
              const point = mapPoint(index, chartData.length, item.y, minValue, maxValue, chartWidth, chartHeight);
              const next = chartData[index + 1]
                ? mapPoint(index + 1, chartData.length, chartData[index + 1].y, minValue, maxValue, chartWidth, chartHeight)
                : null;
              return (
                <React.Fragment key={String(index)}>
                  {next ? <Line x1={point.x} y1={point.y} x2={next.x} y2={next.y} stroke={progressColor} strokeWidth="3" /> : null}
                  <Circle cx={point.x} cy={point.y} r="5" fill={progressColor} />
                </React.Fragment>
              );
            })}
          </Svg>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 10, paddingHorizontal: 4 }}>
            {chartData.map((item, index) => (
              <Text key={String(index)} style={{ color: COLORS.gray, fontSize: 11 }}>{item.label}</Text>
            ))}
          </View>
        </View>
      </View>

      <Pressable onPress={shareScore} style={{ backgroundColor: COLORS.purple, borderRadius: 18, paddingVertical: 16, alignItems: "center", marginTop: 20 }}>
        <Text style={{ color: COLORS.white, fontWeight: "800" }}>Share My Score</Text>
      </Pressable>
    </ScrollView>
  );
}
