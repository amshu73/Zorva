import React, { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { COLORS, DEFAULT_COORDS } from "../config";
import SOSButton from "../components/SOSButton";

const nearbyWorkers = [
  { name: "Mohan", distance: "0.3km", status: "🟢" },
  { name: "Priya", distance: "0.8km", status: "🟡" },
  { name: "Ravi", distance: "1.2km", status: "🟡" },
];

export default function SOSScreen() {
  const [active, setActive] = useState(false);
  const [arrived, setArrived] = useState(false);

  const triggerSOS = () => {
    setActive(true);
    setTimeout(() => setArrived(true), 3500);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: active ? "#180A10" : COLORS.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Text style={{ color: active ? COLORS.red : COLORS.white, fontSize: 30, fontWeight: "800", textAlign: "center" }}>
        {active ? "🆘 SOS ACTIVE" : "Emergency SOS"}
      </Text>
      <Text style={{ color: COLORS.gray, textAlign: "center", marginTop: 12 }}>
        {active ? "Help arriving in ~4 minutes" : "Hold for 2 seconds to trigger emergency alert"}
      </Text>

      {!active ? (
        <>
          <View style={{ marginTop: 28 }}>
            <SOSButton onLongPress={triggerSOS} />
          </View>
          <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700", marginTop: 30 }}>Nearby Zorva Workers: 3</Text>
          <View style={{ backgroundColor: COLORS.card, borderRadius: 22, padding: 18, marginTop: 14 }}>
            {nearbyWorkers.map((worker) => (
              <Text key={worker.name} style={{ color: COLORS.white, marginBottom: 12 }}>{worker.status} {worker.name} - {worker.distance} away</Text>
            ))}
          </View>
        </>
      ) : (
        <>
          <View style={{ backgroundColor: COLORS.card, borderRadius: 22, padding: 20, marginTop: 24 }}>
            <Text style={{ color: COLORS.green, fontWeight: "800" }}>Alert sent to 3 nearby workers ✅</Text>
            <Text style={{ color: COLORS.green, fontWeight: "800", marginTop: 10 }}>Police notified — Koramangala PS ✅</Text>
            <Text style={{ color: COLORS.white, marginTop: 16 }}>Mohan is on the way (0.3km)</Text>
            <Text style={{ color: COLORS.gray, marginTop: 8 }}>Priya has been notified</Text>
            {arrived ? <Text style={{ color: COLORS.amber, marginTop: 12, fontWeight: "800" }}>Hero Badge awarded to responder</Text> : null}
          </View>

          <View style={{ height: 240, borderRadius: 22, overflow: "hidden", marginTop: 18 }}>
            <MapView
              style={{ flex: 1 }}
              initialRegion={{
                ...DEFAULT_COORDS,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              }}
            >
              <Marker coordinate={DEFAULT_COORDS} title="You" pinColor={COLORS.red} />
              <Marker coordinate={{ latitude: 12.934, longitude: 77.626 }} title="Mohan" pinColor={COLORS.teal} />
              <Marker coordinate={{ latitude: 12.937, longitude: 77.628 }} title="Koramangala PS" pinColor={COLORS.amber} />
            </MapView>
          </View>

          <Pressable onPress={() => { setActive(false); setArrived(false); }} style={{ backgroundColor: COLORS.card2, borderRadius: 18, paddingVertical: 16, alignItems: "center", marginTop: 18 }}>
            <Text style={{ color: COLORS.white, fontWeight: "800" }}>Cancel SOS</Text>
          </Pressable>
        </>
      )}
    </ScrollView>
  );
}
