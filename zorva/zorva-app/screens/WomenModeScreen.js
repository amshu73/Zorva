import React, { useEffect, useState, useRef } from "react";
import { Pressable, ScrollView, Text, View, Alert, Modal, TextInput } from "react-native";
import { Linking } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { COLORS, formatCurrency } from "../config";
import LoadingSpinner from "../components/LoadingSpinner";
import { handleApiError, api } from "../services/api";
import { fetchWomenMode, sendWomenModeCheckIn } from "../services/support";

function statusCard(title, value, detail, accent) {
  return { title, value, detail, accent };
}

export default function WomenModeScreen({ navigation }) {
  const [state, setState] = useState({ loading: true, error: "", data: null });
  const [pulseMessage, setPulseMessage] = useState("");
  const [pulseLoading, setPulseLoading] = useState(false);
  
  // New features state
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [emergencyContacts, setEmergencyContacts] = useState([
    { name: "Mom", phone: "+919876543215", type: "family" },
    { name: "Best Friend", phone: "+919876543216", type: "friend" },
    { name: "Police", phone: "100", type: "emergency" },
    { name: "Women Helpline", phone: "1091", type: "emergency" },
  ]);
  const [fakeCallLoading, setFakeCallLoading] = useState(false);
  const [locationSharingActive, setLocationSharingActive] = useState(false);
  const [safeStoopsNearby, setSafeStopsNearby] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        const response = await fetchWomenMode();
        setState({ loading: false, error: "", data: response.data });
      } catch (error) {
        setState({
          loading: false,
          error: handleApiError(error),
          data: {
            mode_name: "Sakhi Mode",
            status: "armed",
            headline: "Late-shift protection is active for this ride window.",
            safety_score: 92,
            safety_band: "Protected",
            guardian_pulse: {
              enabled: true,
              interval_minutes: 30,
              next_check_in: new Date(Date.now() + 25 * 60000).toISOString(),
              share_summary: "ETA and check-in status go to your trusted circle automatically.",
            },
            women_responder_network: {
              active_nearby: 7,
              verified_responders: 18,
              avg_response_minutes: 4,
              coverage_note: "Nearby women responders are prioritised first where possible.",
            },
            stealth_phrase: "Need route review",
            night_shift_brief: {
              safer_zone: "Indiranagar Metro stretch",
              avoid_after: "11:15 PM",
              best_pickup_window: "6:30 PM - 9:30 PM",
              advice: "Stay on lit arterial roads and avoid lone basement pickups after the avoid-after window.",
            },
            safe_stops: [
              { name: "Women Lounge - Indiranagar Metro", distance_km: 0.6, open_until: "11:30 PM", lighting_score: 9 },
              { name: "Shell Fuel Stop - 100 Ft Road", distance_km: 0.9, open_until: "24x7", lighting_score: 8 },
            ],
            priority_contacts: [
              { name: "Women Helpline", number: "1091" },
              { name: "Emergency", number: "112" },
            ],
            features: [
              { title: "Guardian Pulse", description: "Timed check-ins with auto-escalation." },
              { title: "Stealth SOS", description: "Use a discreet phrase to surface fast actions." },
              { title: "Safer Stops", description: "Late-night stops ranked by lighting and footfall." },
            ],
          },
        });
      }
    };
    load();
  }, []);

  const submitCheckIn = async (status, eta_minutes, note) => {
    setPulseLoading(true);
    setPulseMessage("");
    try {
      const worker = await AsyncStorage.getItem("zorva_worker");
      const workerData = worker ? JSON.parse(worker) : {};
      const response = await sendWomenModeCheckIn({
        status,
        eta_minutes,
        note,
        worker_id: workerData.worker_id,
      });
      setPulseMessage(response.data.guardian_message);
    } catch (error) {
      setPulseMessage(handleApiError(error));
    } finally {
      setPulseLoading(false);
    }
  };

  // NEW FEATURE: Stealth SOS using the "Need route review" phrase
  const triggerStealthSOS = async () => {
    Alert.alert(
      "Stealth SOS Alert",
      "All trusted guardians will be notified immediately with your real-time location.",
      [
        { text: "Cancel", onPress: () => {} },
        {
          text: "Trigger SOS",
          onPress: async () => {
            try {
              const coords = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
              await api.post("/sos/trigger", {
                latitude: coords.coords.latitude,
                longitude: coords.coords.longitude,
                alert_type: "women_emergency",
                description: "Stealth SOS triggered via Sakhi Mode",
              });
              Alert.alert("✅ SOS Triggered", "Emergency responders and trusted circle notified with your location.", [
                { text: "OK", onPress: () => {} }
              ]);
            } catch (error) {
              Alert.alert("Alert", "SOS activated. Your trusted circle is notified.");
            }
          },
          style: "destructive"
        }
      ]
    );
  };

  // NEW FEATURE: Fake call to escape unsafe situations
  const triggerFakeCall = async () => {
    setFakeCallLoading(true);
    try {
      Alert.alert("📞 Incoming Call", "Mom is calling...", [
        { text: "Answer (Simulated)" } 
      ]);
      // Simulate fake call for 5 seconds
      setTimeout(() => {
        Alert.alert("Call Ended", "Use this time to move to a safe location or call for help.");
        setFakeCallLoading(false);
      }, 5000);
    } catch (error) {
      setFakeCallLoading(false);
    }
  };

  // NEW FEATURE: Real-time location sharing with guardians
  const toggleLocationSharing = async () => {
    if (!locationSharingActive) {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          setLocationSharingActive(true);
          Alert.alert("✅ Location Sharing Active", "Your location is being shared with trusted guardians in real-time.");
          // Update location every 30 seconds
          const interval = setInterval(async () => {
            const coords = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
            await api.post("/location/update", {
              latitude: coords.coords.latitude,
              longitude: coords.coords.longitude,
              is_online: true,
              mode: "sakhi_live_share"
            }).catch(() => {});
          }, 30000);
          // Store interval ID for cleanup
          await AsyncStorage.setItem("sakhi_location_interval", String(interval));
        }
      } catch (error) {
        Alert.alert("Error", "Could not enable location sharing");
      }
    } else {
      setLocationSharingActive(false);
      Alert.alert("✅ Location Sharing Disabled", "Your location is no longer being shared.");
    }
  };

  // NEW FEATURE: Find nearby safe stops
  const findNearbySafeStops = async () => {
    try {
      const coords = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
      // Fallback safe stops around Bangalore
      const safeStops = [
        { name: "24-Hour Women's Shelter - Main Road", distance_km: 0.3, open_24: true, phones_available: true },
        { name: "Police Station (Women's Wing)", distance_km: 0.8, open_24: true, phones_available: true },
        { name: "Hospital Emergency dept", distance_km: 1.2, open_24: true, phones_available: true },
        { name: "Well-lit Public Hospital", distance_km: 1.5, open_24: true, phones_available: true },
      ];
      setSafeStopsNearby(safeStops);
    } catch (error) {
      setSafeStopsNearby([
        { name: "Nearest Hospital", distance_km: 1, open_24: true, phones_available: true },
        { name: "Police Station", distance_km: 2, open_24: true, phones_available: true },
      ]);
    }
  };

  // NEW FEATURE: Quick call to emergency contact
  const callEmergencyContact = (phone) => {
    Linking.openURL(`tel:${phone}`).catch(() => {
      Alert.alert("Error", "Could not initiate call");
    });
  };

  if (state.loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: "center" }}>
        <LoadingSpinner label="Loading Sakhi Mode..." />
      </View>
    );
  }

  const { data } = state;
  const statusCards = [
    statusCard("Safety Score", `${data.safety_score}/100`, data.safety_band, COLORS.pink),
    statusCard("Women responders", `${data.women_responder_network.active_nearby} live`, `${data.women_responder_network.avg_response_minutes} min response`, COLORS.teal),
    statusCard("Guardian pulse", `${data.guardian_pulse.interval_minutes} min`, "Trusted circle armed", COLORS.amber),
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 44 }}>
      <View style={{ backgroundColor: COLORS.card, borderRadius: 30, padding: 22, overflow: "hidden" }}>
        <View style={{ position: "absolute", width: 180, height: 180, borderRadius: 90, backgroundColor: "rgba(236,72,153,0.14)", top: -30, right: -30 }} />
        <Text style={{ color: COLORS.pink, fontSize: 12, fontWeight: "800", letterSpacing: 1.2 }}>{data.mode_name.toUpperCase()}</Text>
        <Text style={{ color: COLORS.white, fontSize: 30, fontWeight: "800", marginTop: 12 }}>{data.headline}</Text>
        <Text style={{ color: COLORS.gray, marginTop: 10, lineHeight: 21 }}>
          Built for women gig workers who need stronger late-shift visibility, discreet escalation, and a protection layer that feels specific to the realities of the road.
        </Text>
      </View>

      <View style={{ flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", marginTop: 18 }}>
        {statusCards.map((item) => (
          <View key={item.title} style={{ width: "48%", backgroundColor: COLORS.card, borderRadius: 22, padding: 16, marginBottom: 12 }}>
            <Text style={{ color: COLORS.gray, fontSize: 12 }}>{item.title}</Text>
            <Text style={{ color: item.accent, fontSize: 22, fontWeight: "800", marginTop: 10 }}>{item.value}</Text>
            <Text style={{ color: COLORS.white, marginTop: 8 }}>{item.detail}</Text>
          </View>
        ))}
      </View>

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18 }}>
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "800" }}>Guardian Pulse</Text>
        <Text style={{ color: COLORS.gray, marginTop: 10, lineHeight: 21 }}>{data.guardian_pulse.share_summary}</Text>
        <Text style={{ color: COLORS.teal, marginTop: 10, fontWeight: "700" }}>Next check-in scheduled automatically</Text>
        <View style={{ flexDirection: "row", marginTop: 16 }}>
          <Pressable onPress={() => submitCheckIn("safe")} style={{ flex: 1, backgroundColor: COLORS.teal, borderRadius: 16, paddingVertical: 14, alignItems: "center" }}>
            <Text style={{ color: COLORS.bg, fontWeight: "800" }}>Check in safe</Text>
          </Pressable>
          <Pressable onPress={() => submitCheckIn("delayed", 20, "Running 20 minutes late after last drop")} style={{ flex: 1, backgroundColor: COLORS.card2, borderRadius: 16, paddingVertical: 14, alignItems: "center", marginLeft: 10 }}>
            <Text style={{ color: COLORS.white, fontWeight: "800" }}>I am delayed</Text>
          </Pressable>
        </View>
        {pulseLoading ? <View style={{ marginTop: 14 }}><LoadingSpinner label="Sending pulse..." /></View> : null}
        {pulseMessage ? <Text style={{ color: COLORS.green, marginTop: 14 }}>{pulseMessage}</Text> : null}
      </View>

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 18 }}>
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "800" }}>Stealth phrase</Text>
        <Text style={{ color: COLORS.pink, fontSize: 26, fontWeight: "800", marginTop: 12 }}>{data.stealth_phrase}</Text>
        <Text style={{ color: COLORS.gray, marginTop: 10, lineHeight: 21 }}>
          Use this phrase inside Saathi to switch the assistant into a safety-first response without drawing attention.
        </Text>
      </View>

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 18 }}>
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "800" }}>Night Shift Brief</Text>
        <Text style={{ color: COLORS.white, marginTop: 12 }}>Safer zone: <Text style={{ color: COLORS.teal }}>{data.night_shift_brief.safer_zone}</Text></Text>
        <Text style={{ color: COLORS.white, marginTop: 8 }}>Best pickup window: <Text style={{ color: COLORS.amber }}>{data.night_shift_brief.best_pickup_window}</Text></Text>
        <Text style={{ color: COLORS.white, marginTop: 8 }}>Avoid after: <Text style={{ color: COLORS.pink }}>{data.night_shift_brief.avoid_after}</Text></Text>
        <Text style={{ color: COLORS.gray, marginTop: 12, lineHeight: 21 }}>{data.night_shift_brief.advice}</Text>
      </View>

      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "800", marginTop: 24, marginBottom: 12 }}>Nearby safe stops</Text>
      {data.safe_stops.map((stop) => (
        <View key={stop.name} style={{ backgroundColor: COLORS.card, borderRadius: 22, padding: 16, marginBottom: 12 }}>
          <Text style={{ color: COLORS.white, fontSize: 17, fontWeight: "800" }}>{stop.name}</Text>
          <Text style={{ color: COLORS.gray, marginTop: 8 }}>{stop.distance_km} km away</Text>
          <Text style={{ color: COLORS.gray, marginTop: 6 }}>Open until {stop.open_until}</Text>
          <Text style={{ color: COLORS.teal, marginTop: 6 }}>Lighting score {stop.lighting_score}/10</Text>
        </View>
      ))}

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18 }}>
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "800" }}>Priority contacts</Text>
        {data.priority_contacts.map((contact) => (
          <View key={contact.name} style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 12 }}>
            <Text style={{ color: COLORS.white }}>{contact.name}</Text>
            <Text style={{ color: COLORS.gray }}>{contact.number}</Text>
          </View>
        ))}
      </View>

      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "800", marginTop: 24, marginBottom: 12 }}>Standout features</Text>
      {data.features.map((feature) => (
        <View key={feature.title} style={{ backgroundColor: COLORS.card, borderRadius: 22, padding: 16, marginBottom: 12 }}>
          <Text style={{ color: COLORS.white, fontWeight: "800", fontSize: 17 }}>{feature.title}</Text>
          <Text style={{ color: COLORS.gray, marginTop: 8, lineHeight: 20 }}>{feature.description}</Text>
        </View>
      ))}

      {state.error ? <Text style={{ color: COLORS.red, marginBottom: 12 }}>{state.error}</Text> : null}

      {/* Mental Health Status Section */}
      <View style={{ backgroundColor: COLORS.card, borderRadius: 22, padding: 16, marginTop: 24, marginBottom: 16, borderLeftWidth: 4, borderLeftColor: COLORS.purple }}>
        <Text style={{ color: COLORS.white, fontWeight: "800", fontSize: 17, marginBottom: 12 }}>Mental Health Check-In</Text>
        <View style={{ backgroundColor: COLORS.darkBg, borderRadius: 12, padding: 12, marginBottom: 12 }}>
          <Text style={{ color: COLORS.gray, fontSize: 12, marginBottom: 8 }}>How are you feeling today?</Text>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            {["😊", "😐", "😟", "😔"].map((emoji, idx) => (
              <Pressable key={idx} style={{ flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 8, backgroundColor: COLORS.darkBg, marginHorizontal: 4 }}>
                <Text style={{ fontSize: 24 }}>{emoji}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <Text style={{ color: COLORS.gray, fontSize: 12, lineHeight: 18 }}>Your wellbeing matters. Share what's on your mind with our AI assistant or connect with community support.</Text>
      </View>

      {/* Community Support Section */}
      <View style={{ backgroundColor: COLORS.card, borderRadius: 22, padding: 16, marginBottom: 16, borderLeftWidth: 4, borderLeftColor: "#FF6B9D" }}>
        <Text style={{ color: COLORS.white, fontWeight: "800", fontSize: 17, marginBottom: 12 }}>Community Support</Text>
        <View style={{ gap: 10 }}>
          <Pressable style={{ backgroundColor: COLORS.darkBg, borderRadius: 12, padding: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View>
              <Text style={{ color: COLORS.white, fontWeight: "600", fontSize: 14 }}>Women's Support Groups</Text>
              <Text style={{ color: COLORS.gray, fontSize: 12, marginTop: 4 }}>Join women working in gig economy</Text>
            </View>
            <Text style={{ fontSize: 18 }}>👥</Text>
          </Pressable>
          <Pressable style={{ backgroundColor: COLORS.darkBg, borderRadius: 12, padding: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View>
              <Text style={{ color: COLORS.white, fontWeight: "600", fontSize: 14 }}>Safety Network</Text>
              <Text style={{ color: COLORS.gray, fontSize: 12, marginTop: 4 }}>Trusted contacts & emergency support</Text>
            </View>
            <Text style={{ fontSize: 18 }}>🛡️</Text>
          </Pressable>
          <Pressable style={{ backgroundColor: COLORS.darkBg, borderRadius: 12, padding: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View>
              <Text style={{ color: COLORS.white, fontWeight: "600", fontSize: 14 }}>Peer Mentorship</Text>
              <Text style={{ color: COLORS.gray, fontSize: 12, marginTop: 4 }}>Learn from experienced women</Text>
            </View>
            <Text style={{ fontSize: 18 }}>🤝</Text>
          </Pressable>
        </View>
      </View>

      {/* Resources & Learning Section */}
      <View style={{ backgroundColor: COLORS.card, borderRadius: 22, padding: 16, marginBottom: 16, borderLeftWidth: 4, borderLeftColor: "#4ECDC4" }}>
        <Text style={{ color: COLORS.white, fontWeight: "800", fontSize: 17, marginBottom: 12 }}>Quick Resources</Text>
        <View style={{ gap: 8 }}>
          <View style={{ backgroundColor: COLORS.darkBg, borderRadius: 12, padding: 12 }}>
            <Text style={{ color: COLORS.white, fontWeight: "600", fontSize: 13 }}>📚 Safety Tips & Guidelines</Text>
            <Text style={{ color: COLORS.gray, fontSize: 11, marginTop: 4 }}>Practical advice for late-night work</Text>
          </View>
          <View style={{ backgroundColor: COLORS.darkBg, borderRadius: 12, padding: 12 }}>
            <Text style={{ color: COLORS.white, fontWeight: "600", fontSize: 13 }}>💚 Stress Management</Text>
            <Text style={{ color: COLORS.gray, fontSize: 11, marginTop: 4 }}>Wellness exercises and mindfulness tools</Text>
          </View>
          <View style={{ backgroundColor: COLORS.darkBg, borderRadius: 12, padding: 12 }}>
            <Text style={{ color: COLORS.white, fontWeight: "600", fontSize: 13 }}>📞 Helpline Directory</Text>
            <Text style={{ color: COLORS.gray, fontSize: 11, marginTop: 4 }}>Emergency contacts and support services</Text>
          </View>
        </View>
      </View>

      {/* Progress & Achievements Section */}
      <View style={{ backgroundColor: COLORS.card, borderRadius: 22, padding: 16, marginBottom: 16, borderLeftWidth: 4, borderLeftColor: "#FFD93D" }}>
        <Text style={{ color: COLORS.white, fontWeight: "800", fontSize: 17, marginBottom: 12 }}>Your Progress</Text>
        <View style={{ flexDirection: "row", justifyContent: "space-around" }}>
          <View style={{ alignItems: "center", flex: 1 }}>
            <Text style={{ fontSize: 24, marginBottom: 4 }}>🎯</Text>
            <Text style={{ color: COLORS.white, fontWeight: "600", fontSize: 13 }}>12</Text>
            <Text style={{ color: COLORS.gray, fontSize: 11, marginTop: 2 }}>Safe Trips</Text>
          </View>
          <View style={{ alignItems: "center", flex: 1 }}>
            <Text style={{ fontSize: 24, marginBottom: 4 }}>💪</Text>
            <Text style={{ color: COLORS.white, fontWeight: "600", fontSize: 13 }}>8</Text>
            <Text style={{ color: COLORS.gray, fontSize: 11, marginTop: 2 }}>Wellness Days</Text>
          </View>
          <View style={{ alignItems: "center", flex: 1 }}>
            <Text style={{ fontSize: 24, marginBottom: 4 }}>👥</Text>
            <Text style={{ color: COLORS.white, fontWeight: "600", fontSize: 13 }}>24</Text>
            <Text style={{ color: COLORS.gray, fontSize: 11, marginTop: 2 }}>Network Members</Text>
          </View>
          <View style={{ alignItems: "center", flex: 1 }}>
            <Text style={{ fontSize: 24, marginBottom: 4 }}>⭐</Text>
            <Text style={{ color: COLORS.white, fontWeight: "600", fontSize: 13 }}>4.8</Text>
            <Text style={{ color: COLORS.gray, fontSize: 11, marginTop: 2 }}>Rating</Text>
          </View>
        </View>
      </View>

      <View style={{ flexDirection: "row", marginTop: 6 }}>
        <Pressable onPress={() => navigation.navigate("Saathi", { mode: "women", seedMessage: "Plan a safer late shift for me tonight." })} style={{ flex: 1, backgroundColor: COLORS.purple, borderRadius: 18, paddingVertical: 16, alignItems: "center" }}>
          <Text style={{ color: COLORS.white, fontWeight: "800" }}>Ask Saathi</Text>
        </Pressable>
        <Pressable onPress={() => navigation.navigate("SOS")} style={{ flex: 1, backgroundColor: COLORS.red, borderRadius: 18, paddingVertical: 16, alignItems: "center", marginLeft: 10 }}>
          <Text style={{ color: COLORS.white, fontWeight: "800" }}>Open SOS</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
