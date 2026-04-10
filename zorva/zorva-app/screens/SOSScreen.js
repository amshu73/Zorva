import React, { useState, useEffect, useRef } from "react";
import { Pressable, ScrollView, Text, View, ActivityIndicator, Alert, AppState, TextInput } from "react-native";
import MapView, { Marker } from "react-native-maps";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { COLORS, DEFAULT_COORDS } from "../config";
import * as api_module from "../services/api";
import SOSButton from "../components/SOSButton";

const POLICE_STATIONS = [
  { name: "Koramangala PS", phone: "+91-80-22943735" },
  { name: "Indiranagar PS", phone: "+91-80-25250033" },
  { name: "HSR Layout PS", phone: "+91-80-22943450" },
];

export default function SOSScreen() {
  const [active, setActive] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sosData, setSosData] = useState(null);
  const [sosId, setSosId] = useState(null);
  const [locationStatus, setLocationStatus] = useState("Initializing...");
  const [currentCoords, setCurrentCoords] = useState(DEFAULT_COORDS);
  const [showLocationInput, setShowLocationInput] = useState(false);
  const [manualLat, setManualLat] = useState("");
  const [manualLon, setManualLon] = useState("");
  const appState = useRef(AppState.currentState);
  const locationInterval = useRef(null);

  // Request location permissions on mount
  useEffect(() => {
    const initializeLocation = async () => {
      try {
        await requestLocationPermission();
        await new Promise(resolve => setTimeout(resolve, 1000)); // Wait for permissions to settle
        startLocationTracking();
      } catch (error) {
        console.log("Location initialization error:", error);
      }
    };
    
    initializeLocation();
    
    // Handle app state changes
    const subscription = AppState.addEventListener("change", handleAppStateChange);
    return () => {
      subscription.remove();
      if (locationInterval.current) clearInterval(locationInterval.current);
    };
  }, []);

  const requestLocationPermission = async () => {
    try {
      console.log("🔐 Requesting foreground location permission...");
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      console.log("✅ Foreground permission status:", status);
      
      if (status === "granted") {
        console.log("🔐 Requesting background location permission...");
        const bgStatus = await Location.requestBackgroundPermissionsAsync();
        console.log("✅ Background permission status:", bgStatus.status);
      }
    } catch (error) {
      console.error("❌ Permission request error:", error?.message || error);
    }
  };

  const handleAppStateChange = async (nextAppState) => {
    appState.current = nextAppState;
    if (nextAppState === "active") {
      // App is in foreground, update location and restart tracking
      await updateWorkerLocation();
      startLocationTracking();
    } else if (nextAppState.match(/inactive|background/)) {
      // App is backgrounded, stop frequent updates
      if (locationInterval.current) clearInterval(locationInterval.current);
    }
  };

  const startLocationTracking = () => {
    if (locationInterval.current) clearInterval(locationInterval.current);
    
    // Update location every 10 seconds
    locationInterval.current = setInterval(async () => {
      await updateWorkerLocation();
    }, 10000);
    
    // Initial update
    updateWorkerLocation();
  };

  const updateWorkerLocation = async () => {
    try {
      const coords = await getLocation();
      const token = await AsyncStorage.getItem("zorva_token");
      
      console.log("🌍 Location update attempt:", { coords, hasToken: !!token });
      
      if (!token) {
        console.warn("⚠️ No auth token found - location update skipped");
        return;
      }
      
      if (!coords || !coords.latitude || !coords.longitude) {
        console.warn("⚠️ Invalid coordinates:", coords);
        return;
      }
      
      const response = await api_module.api.post(
        "/location/update",
        {
          latitude: coords.latitude,
          longitude: coords.longitude,
          is_online: true,
          accuracy: coords.accuracy || 0,
        }
      );
      
      console.log("✅ Location updated successfully:", { lat: coords.latitude, lon: coords.longitude });
    } catch (error) {
      console.error("❌ Location update error:", error?.response?.data || error?.message || error);
    }
  };

  const getLocation = async () => {
    try {
      console.log("📍 Requesting location permissions...");
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      console.log("📍 Permission status:", status);
      setLocationStatus(`Permission: ${status}`);
      
      if (status !== "granted") {
        console.warn("⚠️ Location permission not granted");
        setLocationStatus("Permission denied - using manual input");
        return null;
      }
      
      console.log("📍 Getting current position (attempt)...");
      setLocationStatus("Getting GPS location...");
      
      // Try with high accuracy first
      try {
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Highest,
          timeout: 30000,
          maxAge: 5000,
        });
        
        const coords = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          accuracy: location.coords.accuracy,
        };
        
        console.log("✅ HIGH ACCURACY Location obtained:", coords);
        setLocationStatus(`📍 Location: ${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`);
        setCurrentCoords(coords);
        return coords;
      } catch (highAccuracyError) {
        console.warn("⚠️ High accuracy failed, trying balanced...", highAccuracyError?.message);
        
        // Fallback to balanced accuracy
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
          timeout: 20000,
          maxAge: 10000,
        });
        
        const coords = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          accuracy: location.coords.accuracy,
        };
        
        console.log("✅ BALANCED Location obtained:", coords);
        setLocationStatus(`📍 Location: ${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`);
        setCurrentCoords(coords);
        return coords;
      }
    } catch (error) {
      console.error("❌ Location error:", error?.message || error);
      setLocationStatus(`⚠️ Location failed: ${error?.message || "Unknown error"}`);
      
      // Check if using default or should ask for manual input
      if (DEFAULT_COORDS) {
        console.log("📍 Using default Bangalore coordinates");
        setCurrentCoords(DEFAULT_COORDS);
        return DEFAULT_COORDS;
      }
      
      return null;
    }
  };

  const triggerSOS = async () => {
    setLoading(true);
    try {
      let coords = currentCoords;
      
      // Try to get fresh location
      const freshCoords = await getLocation();
      if (freshCoords && freshCoords.latitude !== DEFAULT_COORDS.latitude) {
        coords = freshCoords;
      } else if (manualLat && manualLon) {
        // Use manual input if provided
        coords = {
          latitude: parseFloat(manualLat),
          longitude: parseFloat(manualLon),
        };
        console.log("📍 Using manual coordinates:", coords);
      } else if (!freshCoords || freshCoords.latitude === DEFAULT_COORDS.latitude) {
        // Location failed completely, ask for manual input
        Alert.alert(
          "⚠️ Location Issue",
          "Your device location is not available.\n\nEnter coordinates manually:\nExample: 12.9352, 77.6245",
          [
            { text: "Cancel", onPress: () => setLoading(false) },
            {
              text: "Enter Manually",
              onPress: () => {
                setLoading(false);
                setShowLocationInput(true);
              },
            },
            {
              text: "Use Default",
              onPress: () => continueSOSTrigger(DEFAULT_COORDS),
            },
          ]
        );
        return;
      }

      continueSOSTrigger(coords);
    } catch (error) {
      console.error("❌ SOS Error:", error?.message);
      Alert.alert("Error", "Failed to trigger SOS");
      setLoading(false);
    }
  };

  const continueSOSTrigger = async (coords) => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem("zorva_token");

      console.log("🚨 SOS TRIGGER - Location:", coords);

      const response = await api_module.api.post(
        "/sos/trigger",
        {
          latitude: coords.latitude,
          longitude: coords.longitude,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      console.log("✅ SOS Response:", response.data);

      if (response.data?.success && response.data?.data?.sos_id) {
        setSosId(response.data.data.sos_id);
        setSosData(response.data.data);
        setActive(true);
        setShowLocationInput(false);
        setTimeout(() => setArrived(true), 3500);
      } else {
        Alert.alert("SOS", "Failed to trigger SOS. Try again.");
      }
    } catch (error) {
      console.error("❌ SOS Error:", error?.response?.data || error?.message);
      Alert.alert("SOS Error", `Failed to trigger SOS: ${error?.response?.data?.message || error?.message}`);
    } finally {
      setLoading(false);
    }
  };

  const cancelSOS = async () => {
    try {
      const token = await AsyncStorage.getItem("zorva_token");
      if (sosId && token) {
        await api_module.api.post(
          `/sos/cancel`,
          { sos_id: sosId },
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      }
      setActive(false);
      setSosData(null);
      setArrived(false);
      setSosId(null);
    } catch (error) {
      console.log("Cancel error:", error);
      // Still clear locally
      setActive(false);
      setSosData(null);
      setArrived(false);
      setSosId(null);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: active ? "#180A10" : COLORS.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      {/* Location Status */}
      <View style={{ backgroundColor: COLORS.card, borderRadius: 12, padding: 12, marginBottom: 16 }}>
        <Text style={{ color: COLORS.gray, fontSize: 12 }}>📍 {locationStatus}</Text>
        {currentCoords && currentCoords.latitude !== DEFAULT_COORDS.latitude && (
          <Text style={{ color: COLORS.green, fontSize: 11, marginTop: 4 }}>
            ✅ Real GPS: {currentCoords.latitude.toFixed(4)}, {currentCoords.longitude.toFixed(4)}
          </Text>
        )}
      </View>

      {/* Manual Location Input */}
      {showLocationInput && !active && (
        <View style={{ backgroundColor: COLORS.card, borderRadius: 12, padding: 16, marginBottom: 20 }}>
          <Text style={{ color: COLORS.white, fontWeight: "700", marginBottom: 12 }}>Enter Your Location</Text>
          <Text style={{ color: COLORS.gray, fontSize: 12, marginBottom: 8 }}>Example: Bangalore - 12.9352, 77.6245</Text>
          
          <TextInput
            placeholder="Latitude (e.g., 12.9352)"
            placeholderTextColor={COLORS.gray}
            value={manualLat}
            onChangeText={setManualLat}
            keyboardType="decimal-pad"
            style={{
              backgroundColor: COLORS.bg,
              color: COLORS.white,
              padding: 12,
              borderRadius: 8,
              marginBottom: 12,
              borderWidth: 1,
              borderColor: COLORS.gray,
            }}
          />
          
          <TextInput
            placeholder="Longitude (e.g., 77.6245)"
            placeholderTextColor={COLORS.gray}
            value={manualLon}
            onChangeText={setManualLon}
            keyboardType="decimal-pad"
            style={{
              backgroundColor: COLORS.bg,
              color: COLORS.white,
              padding: 12,
              borderRadius: 8,
              marginBottom: 12,
              borderWidth: 1,
              borderColor: COLORS.gray,
            }}
          />
          
          <Pressable
            onPress={() => {
              if (manualLat && manualLon) {
                continueSOSTrigger({
                  latitude: parseFloat(manualLat),
                  longitude: parseFloat(manualLon),
                });
                setShowLocationInput(false);
              } else {
                Alert.alert("Error", "Please enter both latitude and longitude");
              }
            }}
            style={{ backgroundColor: COLORS.teal, borderRadius: 8, padding: 12, alignItems: "center" }}
          >
            <Text style={{ color: COLORS.white, fontWeight: "700" }}>Trigger SOS with These Coordinates</Text>
          </Pressable>
          
          <Pressable onPress={() => setShowLocationInput(false)} style={{ alignItems: "center", marginTop: 12 }}>
            <Text style={{ color: COLORS.gray }}>Cancel</Text>
          </Pressable>
        </View>
      )}

      <Text style={{ color: active ? COLORS.red : COLORS.white, fontSize: 30, fontWeight: "800", textAlign: "center" }}>
        {active ? "🆘 SOS ACTIVE" : "Emergency SOS"}
      </Text>
      <Text style={{ color: COLORS.gray, textAlign: "center", marginTop: 12 }}>
        {active ? "Help arriving in ~4 minutes" : "Hold for 2 seconds to trigger emergency alert"}
      </Text>

      {/* Map showing your location and nearby workers */}
      {active && sosData ? (
        <>
          <View style={{ marginTop: 20, borderRadius: 12, overflow: "hidden", height: 300, backgroundColor: COLORS.card }}>
            <MapView
              style={{ flex: 1 }}
              initialRegion={{
                latitude: sosData.your_location?.latitude || DEFAULT_COORDS.latitude,
                longitude: sosData.your_location?.longitude || DEFAULT_COORDS.longitude,
                latitudeDelta: 0.05,
                longitudeDelta: 0.05,
              }}
            >
              {/* Your location */}
              <Marker
                coordinate={{
                  latitude: sosData.your_location?.latitude || DEFAULT_COORDS.latitude,
                  longitude: sosData.your_location?.longitude || DEFAULT_COORDS.longitude,
                }}
                title="Your Location"
                description={sosData.your_location?.name || "You"}
                pinColor={COLORS.red}
              />
              
              {/* Nearby workers locations */}
              {(sosData.nearby_workers || []).map((worker, idx) => (
                <Marker
                  key={`worker-${worker.worker_id || idx}`}
                  coordinate={{
                    latitude: worker.latitude,
                    longitude: worker.longitude,
                  }}
                  title={worker.name}
                  description={`${worker.distance_km}km away`}
                  pinColor={COLORS.green}
                />
              ))}
            </MapView>
          </View>

          <View style={{ backgroundColor: COLORS.card, borderRadius: 22, padding: 20, marginTop: 24 }}>
            <Text style={{ color: COLORS.green, fontWeight: "800", fontSize: 16 }}>
              ✅ Alert sent to {sosData.alerted_count || 0} nearby worker{sosData.alerted_count !== 1 ? "s" : ""}
            </Text>
            
            {sosData.nearby_workers && sosData.nearby_workers.length > 0 ? (
              <>
                <Text style={{ color: COLORS.white, fontWeight: "700", marginTop: 16, marginBottom: 12 }}>
                  Notified Workers (within 2km):
                </Text>
                {sosData.nearby_workers.map((worker) => (
                  <View key={`${worker.worker_id}-${worker.phone}`} style={{ backgroundColor: COLORS.bg, borderRadius: 12, padding: 12, marginBottom: 10 }}>
                    <Text style={{ color: COLORS.white, fontWeight: "600", fontSize: 14 }}>🟢 {worker.name}</Text>
                    <Text style={{ color: COLORS.gray, fontSize: 12, marginTop: 4 }}>📍 {worker.distance_km}km away</Text>
                    <Text style={{ color: COLORS.gray, fontSize: 12 }}>📱 {worker.phone}</Text>
                  </View>
                ))}
              </>
            ) : (
              <Text style={{ color: COLORS.gray, marginTop: 12 }}>No workers nearby to notify</Text>
            )}

            <View style={{ backgroundColor: COLORS.bg, borderRadius: 12, padding: 12, marginTop: 16 }}>
              <Text style={{ color: COLORS.white, fontWeight: "700", marginBottom: 8 }}>🚨 Police Stations Alerted:</Text>
              {POLICE_STATIONS?.map((station, idx) => (
                <Text key={idx} style={{ color: COLORS.gray, fontSize: 12, marginBottom: 4 }}>
                  • {station.name} - {station.phone}
                </Text>
              )) || <Text style={{ color: COLORS.gray }}>No police stations data</Text>}
            </View>
          </View>
        </>
      ) : !active ? (
        <>
          <View style={{ marginTop: 28 }}>
            {loading ? <ActivityIndicator size="large" color={COLORS.teal} /> : <SOSButton onLongPress={triggerSOS} />}
          </View>
          <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700", marginTop: 30 }}>Nearby Zorva Workers</Text>
          <Text style={{ color: COLORS.gray, fontSize: 13, marginTop: 4, marginBottom: 14 }}>
            Workers within 2km will receive your alert when you trigger SOS
          </Text>
        </>
      ) : null}

      {active && sosData && (
        <Pressable
          style={{ marginTop: 24, backgroundColor: COLORS.red, borderRadius: 12, padding: 16, alignItems: "center" }}
          onPress={cancelSOS}
        >
          <Text style={{ color: COLORS.white, fontWeight: "700", fontSize: 16 }}>Cancel SOS</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}
