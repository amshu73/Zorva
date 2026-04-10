import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { COLORS } from "../config";
import { getSessionWorker } from "../services/auth";

const sakhiCard = {
  title: "Sakhi Mode",
  subtitle: "Women-first shift protection with guardian pulses, stealth phrase, and safer stop guidance.",
  eyebrow: "WOMEN-FIRST",
  accent: COLORS.pink,
  route: "Women Mode",
};

const baseFeatureCards = [
  {
    title: "Saathi AI",
    subtitle: "Multilingual worker copilot with regional language support and voice replies.",
    eyebrow: "NEW",
    accent: COLORS.teal,
    route: "Saathi",
  },
];

const utilityCards = [
  { title: "Emergency SOS", detail: "Live alert network", route: "SOS", accent: COLORS.red },
  { title: "Legal Shield", detail: "Appeals and rights", route: "Legal Shield", accent: COLORS.purple },
  { title: "Optimiser", detail: "Extra income windows", route: "Optimiser", accent: COLORS.amber },
  { title: "Family Net", detail: "Nominees and backup", route: "Family", accent: COLORS.green },
  { title: "Collective Voice", detail: "Petitions and leverage", route: "Collective", accent: COLORS.teal },
  { title: "Profile", detail: "Identity and settings", route: "Profile", accent: COLORS.steel },
];

export default function MoreHubScreen({ navigation }) {
  const [featureCards, setFeatureCards] = useState(baseFeatureCards);

  useEffect(() => {
    getSessionWorker().then((worker) => {
      if (worker?.gender === "female") {
        setFeatureCards([...baseFeatureCards, sakhiCard]);
      } else {
        setFeatureCards(baseFeatureCards);
      }
    });
  }, []);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 42 }}>
      <View
        style={{
          backgroundColor: COLORS.card,
          borderRadius: 30,
          padding: 22,
          overflow: "hidden",
        }}
      >
        <View style={{ position: "absolute", width: 180, height: 180, borderRadius: 90, backgroundColor: "rgba(236,72,153,0.12)", right: -40, top: -20 }} />
        <View style={{ position: "absolute", width: 160, height: 160, borderRadius: 80, backgroundColor: "rgba(0,212,168,0.10)", left: -30, bottom: -50 }} />
        <Text style={{ color: COLORS.gray, fontSize: 12, fontWeight: "800", letterSpacing: 1.3 }}>ZORVA PULSE</Text>
        <Text style={{ color: COLORS.white, fontSize: 30, fontWeight: "800", marginTop: 12 }}>Pick the layer you need for this shift.</Text>
        <Text style={{ color: COLORS.gray, marginTop: 10, lineHeight: 21 }}>
          Financial identity, legal backup, safety, and community support in one operating layer for gig workers.
        </Text>
      </View>

      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "800", marginTop: 26, marginBottom: 12 }}>Featured</Text>
      {featureCards.map((card) => (
        <Pressable
          key={card.title}
          onPress={() => navigation.navigate(card.route)}
          style={{
            backgroundColor: COLORS.card,
            borderRadius: 26,
            padding: 18,
            marginBottom: 14,
            borderWidth: 1,
            borderColor: `${card.accent}55`,
          }}
        >
          <Text style={{ color: card.accent, fontSize: 11, fontWeight: "800", letterSpacing: 1.2 }}>{card.eyebrow}</Text>
          <Text style={{ color: COLORS.white, fontSize: 24, fontWeight: "800", marginTop: 10 }}>{card.title}</Text>
          <Text style={{ color: COLORS.gray, marginTop: 10, lineHeight: 21 }}>{card.subtitle}</Text>
          <Text style={{ color: card.accent, marginTop: 14, fontWeight: "700" }}>Open now</Text>
        </Pressable>
      ))}

      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "800", marginTop: 12, marginBottom: 12 }}>Toolbox</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
        {utilityCards.map((card) => (
          <Pressable
            key={card.title}
            onPress={() => navigation.navigate(card.route)}
            style={{
              width: "48%",
              backgroundColor: COLORS.card,
              borderRadius: 22,
              padding: 16,
              marginBottom: 12,
            }}
          >
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: card.accent }} />
            <Text style={{ color: COLORS.white, fontWeight: "800", fontSize: 17, marginTop: 14 }}>{card.title}</Text>
            <Text style={{ color: COLORS.gray, marginTop: 8, lineHeight: 20 }}>{card.detail}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
