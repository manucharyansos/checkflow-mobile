import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  Alert,
  SafeAreaView,
  ActivityIndicator,
} from "react-native";
import * as SecureStore from "expo-secure-store";
const root = process.env.EXPO_PUBLIC_API_URL;
const card = {
  padding: 18,
  backgroundColor: "white",
  marginBottom: 14,
  borderRadius: 18,
};
const input = {
  padding: 14,
  borderWidth: 1,
  borderColor: "#d2ddee",
  borderRadius: 12,
  marginVertical: 8,
  color: "#11244a",
};
const title = {
  fontSize: 23,
  fontWeight: "700" as const,
  color: "#11244a",
  marginVertical: 16,
};
export default function App() {
  const [state, set] = useState<any>(),
    [email, user] = useState(""),
    [password, pass] = useState(""),
    [run, open] = useState<any>(),
    [answers, edit] = useState<any[]>([]),
    [busy, wait] = useState(false);
  async function request(path, data?) {
    if (!root) throw Error("EXPO_PUBLIC_API_URL");
    const token = await SecureStore.getItemAsync("session");
    const response = await fetch(root + "/" + path, {
      method: data ? "POST" : "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Bearer " + (token || ""),
      },
      body: JSON.stringify(data),
    });
    if (response.status === 401) {
      await SecureStore.deleteItemAsync("session");
      set(null);
      open(null);
    }
    const result = await response.json();
    if (!response.ok) throw Error(result.message || "Սխալ");
    return result;
  }
  async function call(path = "", data?) {
    wait(true);
    try {
      if (path === "logout") {
        try {
          await request("logout", {});
        } finally {
          await SecureStore.deleteItemAsync("session");
          set(null);
          open(null);
        }
        return;
      }
      if (path) {
        const r = await request(path, data);
        if (path === "login") {
          await SecureStore.setItemAsync("session", r.token);
          pass("");
        }
      }
      set(await request("state"));
      open(null);
    } catch (e) {
      Alert.alert("CheckFlow", e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    SecureStore.getItemAsync("session").then((t) => {
      if (t) call();
    });
  }, []);
  const btn = (label, fn, bg = "#215ee9") => (
    <Pressable
      disabled={busy}
      onPress={fn}
      style={{
        backgroundColor: bg,
        padding: 14,
        borderRadius: 12,
        marginVertical: 5,
        flexGrow: 1,
      }}
    >
      <Text style={{ color: "white", fontWeight: "600", textAlign: "center" }}>
        {label}
      </Text>
    </Pressable>
  );
  const change = (i, v) =>
    edit(answers.map((a, j) => (i === j ? { ...a, ...v } : a)));
  const send = (action) =>
    call("runs/" + run.id, { action, answers, version: run.version });
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f0f5ff" }}>
      <ScrollView
        key={run?.id || 0}
        contentContainerStyle={{
          padding: 20,
          paddingTop: 48,
          paddingBottom: 60,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={{ color: "#225de1", fontWeight: "800", fontSize: 19 }}>
          ✓ CheckFlow
        </Text>
        {busy && <ActivityIndicator />}
        {!state ? (
          <View>
            <Text style={title}>Մուտք</Text>
            <TextInput
              style={input}
              placeholder="Էլ․ փոստ"
              autoCapitalize="none"
              keyboardType="email-address"
              onChangeText={user}
              value={email}
            />
            <TextInput
              style={input}
              secureTextEntry
              placeholder="Գաղտնաբառ"
              onChangeText={pass}
              value={password}
            />
            {btn("Մուտք գործել", () => call("login", { email, password }))}
          </View>
        ) : run ? (
          <View>
            <Text style={title}>
              {run.site} · {run.phase}
            </Text>
            <Text>
              {answers.filter((a) => a.value).length} / {answers.length}{" "}
              {run.feedback}
            </Text>
            {run.items.map((q, i) => (
              <View key={i} style={card}>
                <Text style={{ fontSize: 16, lineHeight: 24 }}>
                  {i + 1}. {q}
                </Text>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  {btn(
                    "Այո",
                    () => change(i, { value: "yes" }),
                    answers[i].value === "yes" ? "#158255" : "#62728b",
                  )}
                  {btn(
                    "Ոչ",
                    () => change(i, { value: "no" }),
                    answers[i].value === "no" ? "#c43c38" : "#62728b",
                  )}
                </View>
                {btn(
                  "Չի կիրառվում",
                  () => change(i, { value: "na" }),
                  answers[i].value === "na" ? "#9d6106" : "#62728b",
                )}
                {["no", "na"].includes(answers[i].value) && (
                  <TextInput
                    multiline
                    style={input}
                    value={answers[i].note || ""}
                    placeholder="Նկարագրություն"
                    onChangeText={(note) => change(i, { note })}
                  />
                )}
              </View>
            ))}
            {btn("Պահել սևագիրը", () => send("save"), "#526683")}
            {btn("Ուղարկել հաստատման", () =>
              answers.some(
                (a) => !a.value || (a.value !== "yes" && !a.note?.trim()),
              )
                ? Alert.alert("Լրացրու բոլոր կետերը և խնդիրների պատճառները")
                : send("submit"),
            )}
            {btn("Հետ", () => open(null), "#526683")}
          </View>
        ) : (
          <View>
            <Text style={title}>Իմ ստուգումները</Text>
            <Text>
              {state.me.name} · {state.day}
            </Text>
            {state.runs.map((r) => (
              <View key={r.id} style={card}>
                <Text style={title}>{r.site}</Text>
                <Text>
                  {r.phase} · {r.due.slice(11, 16)} ·{" "}
                  {
                    {
                      pending: "Սպասում է",
                      submitted: "Հանձնված",
                      approved: "Հաստատված",
                      draft: "Սևագիր",
                      returned: "Վերադարձված",
                    }[r.status]
                  }
                </Text>
                {["pending", "returned", "draft"].includes(r.status) &&
                  (!r.author || r.author === state.me.id) &&
                  btn("Լրացնել", () => {
                    open(r);
                    edit(
                      r.answers ||
                        r.items.map(() => ({ value: null, note: "" })),
                    );
                  })}
              </View>
            ))}
            {btn("Թարմացնել", () => call())}
            {btn("Ելք", () => call("logout"), "#526683")}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
