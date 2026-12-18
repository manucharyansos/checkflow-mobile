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
function Personal({ me, call, busy, close }) {
  const [name, N] = useState(me.name),
    [email, E] = useState(me.email),
    [password, P] = useState(""),
    [current_password, C] = useState("");
  return (
    <View>
      <Text style={title}>Իմ էջը</Text>
      <Text>Անուն</Text>
      <TextInput style={input} value={name} onChangeText={N} />
      <Text>Էլ․ փոստ</Text>
      <TextInput
        style={input}
        value={email}
        autoCapitalize="none"
        onChangeText={E}
      />
      <Text>Նոր գաղտնաբառ (ըստ ցանկության)</Text>
      <TextInput
        secureTextEntry
        style={input}
        value={password}
        onChangeText={P}
      />
      <Text>Գործող գաղտնաբառ՝ էլ․ փոստը կամ գաղտնաբառը փոխելիս</Text>
      <TextInput
        secureTextEntry
        style={input}
        value={current_password}
        onChangeText={C}
      />
      <Pressable
        disabled={busy}
        onPress={() =>
          call("users/" + me.id, { name, email, password, current_password })
        }
      >
        <Text style={title}>Պահել</Text>
      </Pressable>
      <Pressable onPress={close}>
        <Text style={title}>Հետ</Text>
      </Pressable>
    </View>
  );
}
function Register({ state, start }) {
  const [form, select] = useState(0);
  const forms = Array.from(
    new Map<number, any>(state.grid.map((r) => [r.form_id, r])).values(),
  );
  const active = forms.find((f) => f.form_id === form) || forms[0];
  if (!active) return <Text>Ստուգումներ չկան</Text>;
  const rows = state.grid.filter((r) => r.form_id === active.form_id);
  const qs = Array.from(new Set<string>(rows.flatMap((r) => r.items)));
  const box = {
    width: 155,
    padding: 10,
    borderColor: "#dae2f3",
    borderWidth: 1,
    backgroundColor: "#fff",
  };
  return (
    <View>
      <Text style={title}>Ամսական աղյուսակ</Text>
      <ScrollView horizontal>
        {forms.map((f) => (
          <Pressable
            key={f.form_id}
            onPress={() => select(f.form_id)}
            style={box}
          >
            <Text style={{ color: f === active ? "#165de2" : "#425570" }}>
              {f.site} · {f.phase}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      <ScrollView horizontal>
        <View>
          <View style={{ flexDirection: "row" }}>
            <Text style={box}>Օր / աշխատակից</Text>
            {qs.map((q) => (
              <Text key={q} style={box}>
                {q}
              </Text>
            ))}
          </View>
          {rows.map((r) => {
            const mine =
              r.assignee === state.me.id &&
              ["pending", "draft", "returned"].includes(r.status);
            const name =
              state.users.find((u) => u.id === r.assignee)?.name ||
              (r.assignee === state.me.id ? state.me.name : "Չկցված");
            return (
              <View key={r.id} style={{ flexDirection: "row" }}>
                <Text style={box}>
                  {r.day} · {name}
                </Text>
                {qs.map((q) => {
                  const i = r.items.indexOf(q),
                    a = r.answers?.[i];
                  return (
                    <Pressable
                      key={q}
                      disabled={i < 0 || !mine}
                      style={[
                        box,
                        mine && i >= 0 && { backgroundColor: "#deefff" },
                      ]}
                      onPress={() => start(r)}
                    >
                      <Text>
                        {i < 0
                          ? "—"
                          : { yes: "Այո", no: "Ոչ", na: "Չի կիրառվում" }[
                              a?.value
                            ] || (mine ? "Լրացնել" : "Դատարկ")}
                        {a?.note ? " · " + a.note : ""}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
export default function App() {
  const [profile, showProfile] = useState(false);
  const start = (r) => {
    open(r);
    edit(r.answers || r.items.map(() => ({ value: null, note: "" })));
  };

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
      showProfile(false);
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
          showProfile(false);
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
      showProfile(false);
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
        ) : profile ? (
          <Personal
            me={state.me}
            busy={busy}
            call={call}
            close={() => showProfile(false)}
          />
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
            {btn("Իմ էջը", () => showProfile(true))}
            {state.grid && <Register state={state} start={start} />}
            <Text style={title}>
              {state.lead ? "Սեկցիայի ստուգումներ" : "Իմ ստուգումները"}
            </Text>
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
                  r.assignee === state.me.id &&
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
