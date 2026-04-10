import React from "react";
import { View, Text } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { COLORS } from "../config";

export default function GigScoreCard({ score = 0, label = "BUILDING", subtitle = "Add work history to unlock formal credit access" }) {
  const radius = 68;
  const strokeWidth = 12;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(score / 900, 1));
  const dashOffset = circumference - circumference * progress;
  const riskPosture = score >= 700 ? "Stable and improving" : score >= 300 ? "Getting verified" : "Early stage profile";
  return (
    <View
      style={{
        backgroundColor: COLORS.card,
        borderRadius: 28,
        padding: 24,
        borderWidth: 1,
        borderColor: COLORS.teal,
        shadowColor: COLORS.teal,
        shadowOpacity: 0.3,
        shadowRadius: 18,
        elevation: 8,
        overflow: "hidden",
      }}
    >
      <View style={{ position: "absolute", width: 180, height: 180, borderRadius: 90, backgroundColor: "rgba(0,212,168,0.10)", right: -36, top: -42 }} />
      <Text style={{ color: COLORS.gray, fontSize: 16, fontWeight: "700", letterSpacing: 0.4 }}>Your GigScore</Text>
      <View style={{ alignSelf: "center", width: 180, height: 180, justifyContent: "center", alignItems: "center", marginVertical: 18 }}>
        <Svg width="180" height="180" viewBox="0 0 180 180" style={{ position: "absolute" }}>
          <Circle cx="90" cy="90" r={radius} stroke="rgba(148,163,184,0.18)" strokeWidth={strokeWidth} fill="none" />
          <Circle
            cx="90"
            cy="90"
            r={radius}
            stroke={COLORS.teal}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={dashOffset}
            rotation="-90"
            origin="90, 90"
          />
        </Svg>
        <Text style={{ color: COLORS.teal, fontSize: 46, fontWeight: "800" }}>{score}</Text>
        <Text style={{ color: COLORS.gray, marginTop: 4 }}>/ 900</Text>
      </View>
      <View style={{ alignSelf: "center", backgroundColor: "rgba(74,222,128,0.15)", paddingHorizontal: 18, paddingVertical: 8, borderRadius: 999 }}>
        <Text style={{ color: COLORS.green, fontWeight: "800", letterSpacing: 1.2 }}>{label}</Text>
      </View>
      <Text style={{ color: COLORS.green, textAlign: "center", marginTop: 14 }}>{subtitle}</Text>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 18 }}>
        <View>
          <Text style={{ color: COLORS.gray, fontSize: 11 }}>Risk posture</Text>
          <Text style={{ color: COLORS.white, fontWeight: "700", marginTop: 6 }}>{riskPosture}</Text>
        </View>
        <Text style={{ color: COLORS.teal, textAlign: "center", marginTop: 14, fontWeight: "700" }}>View details</Text>
      </View>
    </View>
  );
}
