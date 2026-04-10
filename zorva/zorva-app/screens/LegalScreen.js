import React, { useEffect, useState } from "react";
import { Linking, Pressable, ScrollView, Share, Text, TextInput, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { COLORS } from "../config";
import LoadingSpinner from "../components/LoadingSpinner";
import { api, handleApiError } from "../services/api";

export default function LegalScreen() {
  const [form, setForm] = useState({
    platform: "swiggy",
    deactivation_date: new Date().toISOString().split("T")[0],
    reason_given: "No reason given",
    worker_statement: "My account was suddenly deactivated even though I completed deliveries responsibly.",
  });
  const [rights, setRights] = useState([]);
  const [openIndex, setOpenIndex] = useState(null);
  const [letter, setLetter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/legal/know-your-rights").then((response) => setRights(response.data.data.rights)).catch(() => {
      setRights([
        { title: "Right to explanation on deactivation", description: "You can demand written reasons.", law: "Code on Social Security 2020" },
        { title: "Right to fair treatment", description: "You can challenge arbitrary treatment.", law: "Equal Remuneration Act" },
      ]);
    });
  }, []);

  const generateAppeal = async () => {
    setLoading(true);
    setError("");
    try {
      const worker = await AsyncStorage.getItem("zorva_worker");
      const workerData = worker ? JSON.parse(worker) : {};
      const response = await api.post("/legal/generate-appeal", {
        ...form,
        worker_id: workerData.worker_id,
      });
      setLetter(response.data.data.appeal_letter);
    } catch (err) {
      setError(handleApiError(err));
      setLetter("To, The Grievance Redressal Officer... I request reinstatement within 7 working days and a written justification for deactivation.");
    } finally {
      setLoading(false);
    }
  };

  const shareLetter = async () => {
    if (!letter) {
      return;
    }
    await Share.share({ message: letter });
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 50 }}>
      <Text style={{ color: COLORS.white, fontSize: 30, fontWeight: "800" }}>Legal Shield</Text>
      <Text style={{ color: COLORS.gray, marginTop: 8 }}>AI-powered legal protection for gig workers</Text>

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 20 }}>
        <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: "700" }}>Platform deactivated you?</Text>
        <TextInput style={inputStyle} value={form.platform} onChangeText={(value) => setForm({ ...form, platform: value })} placeholder="Platform" placeholderTextColor={COLORS.gray} />
        <TextInput style={inputStyle} value={form.deactivation_date} onChangeText={(value) => setForm({ ...form, deactivation_date: value })} placeholder="YYYY-MM-DD" placeholderTextColor={COLORS.gray} />
        <TextInput style={inputStyle} value={form.reason_given} onChangeText={(value) => setForm({ ...form, reason_given: value })} placeholder="Reason" placeholderTextColor={COLORS.gray} />
        <TextInput style={[inputStyle, { height: 120, textAlignVertical: "top" }]} multiline value={form.worker_statement} onChangeText={(value) => setForm({ ...form, worker_statement: value })} placeholder="Tell us what happened" placeholderTextColor={COLORS.gray} />
        {loading ? <LoadingSpinner label="AI is drafting your appeal..." /> : <Pressable onPress={generateAppeal} style={{ backgroundColor: COLORS.purple, borderRadius: 18, paddingVertical: 16, alignItems: "center", marginTop: 12 }}><Text style={{ color: COLORS.white, fontWeight: "800" }}>Generate Appeal Letter</Text></Pressable>}
        {error ? <Text style={{ color: COLORS.red, marginTop: 12 }}>{error}</Text> : null}
      </View>

      {letter ? (
        <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 18 }}>
          <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700" }}>Generated Appeal</Text>
          <Text style={{ color: COLORS.gray, marginTop: 12, lineHeight: 22 }}>{letter}</Text>
          <View style={{ flexDirection: "row", marginTop: 16 }}>
            <Pressable onPress={shareLetter} style={secondaryButton}><Text style={{ color: COLORS.white }}>Share Letter</Text></Pressable>
            <Pressable onPress={() => Linking.openURL("https://shramik.gov.in")} style={[secondaryButton, { marginLeft: 10 }]}><Text style={{ color: COLORS.white }}>File Complaint</Text></Pressable>
          </View>
        </View>
      ) : null}

      <View style={{ marginTop: 22 }}>
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700", marginBottom: 12 }}>Know Your Rights</Text>
        {rights.map((item, index) => {
          const open = openIndex === index;
          return (
            <Pressable key={item.title} onPress={() => setOpenIndex(open ? null : index)} style={{ backgroundColor: COLORS.card, borderRadius: 18, padding: 16, marginBottom: 10 }}>
              <Text style={{ color: COLORS.white, fontWeight: "700" }}>{item.title}</Text>
              <Text style={{ color: COLORS.purple, marginTop: 4 }}>{item.law}</Text>
              {open ? <Text style={{ color: COLORS.gray, marginTop: 10 }}>{item.description}</Text> : null}
            </Pressable>
          );
        })}
      </View>

      <View style={{ backgroundColor: COLORS.card, borderRadius: 22, padding: 18, marginTop: 20 }}>
        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700" }}>Legal Aid Contacts</Text>
        <Text style={{ color: COLORS.gray, marginTop: 10 }}>IFAT (Indian Federation of App-based Transport Workers)</Text>
        <Text style={{ color: COLORS.gray, marginTop: 10 }}>Garment Labour Union</Text>
        <Text style={{ color: COLORS.gray, marginTop: 10 }}>National Platform for Domestic Workers</Text>
      </View>
    </ScrollView>
  );
}

const inputStyle = {
  backgroundColor: COLORS.card2,
  borderRadius: 16,
  paddingHorizontal: 14,
  paddingVertical: 14,
  color: COLORS.white,
  marginTop: 12,
};

const secondaryButton = {
  flex: 1,
  backgroundColor: COLORS.card2,
  borderRadius: 16,
  paddingVertical: 14,
  alignItems: "center",
};
