import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  Alert,
  SafeAreaView,
  ActivityIndicator,
  Image,
  Keyboard,
  Platform,
  StatusBar,
} from "react-native";
import * as SecureStore from "expo-secure-store";
const root = process.env.EXPO_PUBLIC_API_URL;
const logo = require("./assets/logo.png");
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
const choices = [
  { value: "yes", label: "Այո", color: "#0a7d55" },
  { value: "no", label: "Ոչ", color: "#c43c38" },
  { value: "na", label: "Չի կիրառվում", color: "#516481" },
];
const answered = (a) => !!a.value && (a.value !== "no" || !!a.note?.trim());
const GAP = 14;
/** Equal, centred cards split into pages that fit the screen, so nothing scrolls. */
function Checklist({ run, answers, change, busy, send, close }) {
  const [box, measure] = useState({ w: 0, h: 0 }),
    [first, begin] = useState(0),
    [focus, type] = useState(-1);
  const start = (i) => {
    Keyboard.dismiss();
    begin(i);
  };
  const n = run.items.length;
  const fits = (space, min) =>
    Math.max(1, Math.floor((space + GAP) / (min + GAP)));
  const maxCols = fits(box.w, 280);
  const pages = Math.ceil(n / (maxCols * fits(box.h, 250)));
  const per = Math.ceil(n / pages);
  const rows = Math.ceil(per / maxCols),
    cols = Math.ceil(per / rows);
  const page = Math.min(pages - 1, Math.floor(first / per));
  const width = Math.min(440, Math.floor((box.w - GAP * (cols - 1)) / cols));
  const height = Math.min(380, Math.floor((box.h - GAP * (rows - 1)) / rows));
  // While a problem is typed, its card moves to the top, clear of the keyboard.
  const typing =
    answers[focus]?.value === "no" && Math.floor(focus / per) === page;
  const done = answers.filter(answered).length;
  const valid = done === n;
  const more = !valid && page < pages - 1;
  const small = (label, fn, disabled) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label === "‹" ? "Նախորդ էջ" : "Հաջորդ էջ"}
      disabled={disabled}
      onPress={fn}
      style={{
        width: 44,
        height: 48,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#d2ddee",
        backgroundColor: "white",
        alignItems: "center",
        justifyContent: "center",
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <Text style={{ fontSize: 24, lineHeight: 28, color: "#304563" }}>
        {label}
      </Text>
    </Pressable>
  );
  const action = (label, fn, primary, disabled = false) => (
    <Pressable
      accessibilityRole="button"
      disabled={busy || disabled}
      onPress={fn}
      style={{
        flex: 1,
        height: 48,
        paddingHorizontal: 6,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: primary ? "#215ee9" : "#d2ddee",
        backgroundColor: primary ? "#215ee9" : "white",
        alignItems: "center",
        justifyContent: "center",
        opacity: busy || disabled ? 0.5 : 1,
      }}
    >
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{
          color: primary ? "white" : "#304563",
          fontWeight: "600",
          fontSize: 16,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
  return (
    <View style={{ flex: 1, gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Text
          numberOfLines={2}
          style={{ flex: 1, fontSize: 19, fontWeight: "700", color: "#11244a" }}
        >
          {run.site} · {run.phase}
        </Text>
        <Text
          style={{
            color: "#0a6b48",
            backgroundColor: "#e3f6ee",
            fontWeight: "700",
            paddingHorizontal: 12,
            paddingVertical: 4,
            borderRadius: 10,
            overflow: "hidden",
          }}
        >
          {done} / {n}
        </Text>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: "#dde6f3" }}>
        <View
          style={{
            height: 8,
            borderRadius: 4,
            width: `${(100 * done) / n}%`,
            backgroundColor: "#0a8a5c",
          }}
        />
      </View>
      {!!run.feedback && (
        <Text numberOfLines={3} style={{ color: "#8a4b00" }}>
          {run.feedback}
        </Text>
      )}
      <View
        style={{
          flex: 1,
          flexDirection: "row",
          flexWrap: "wrap",
          gap: GAP,
          alignContent: typing ? "flex-start" : "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
        onLayout={(e) => {
          if (typing) return;
          const { width: w, height: h } = e.nativeEvent.layout;
          measure({ w: Math.floor(w), h: Math.floor(h) });
        }}
      >
        {box.w > 0 &&
          run.items.map((q, i) => {
            if (typing ? i !== focus : Math.floor(i / per) !== page)
              return null;
            const a = answers[i];
            return (
              <View
                key={i}
                style={{
                  width,
                  height,
                  padding: 14,
                  gap: 10,
                  borderRadius: 20,
                  borderWidth: 2,
                  backgroundColor: "white",
                  borderColor:
                    choices.find((c) => c.value === a.value)?.color ||
                    "#dfe7f2",
                }}
              >
                <View
                  style={{
                    flexGrow: a.value === "no" ? 0 : 1,
                    flexShrink: a.value === "no" ? 0 : 1,
                    flexBasis: "auto",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 10,
                    flexDirection: a.value === "no" ? "row" : "column",
                  }}
                >
                  <Text
                    style={{
                      backgroundColor: "#e8effa",
                      color: "#2a4f86",
                      fontWeight: "700",
                      paddingHorizontal: 12,
                      paddingVertical: 5,
                      borderRadius: 14,
                      overflow: "hidden",
                    }}
                  >
                    {i + 1}
                  </Text>
                  <Text
                    numberOfLines={a.value === "no" ? 2 : 6}
                    adjustsFontSizeToFit
                    minimumFontScale={0.6}
                    style={{
                      flexShrink: 1,
                      fontSize: a.value === "no" ? 16 : 20,
                      fontWeight: "600",
                      color: "#11244a",
                      textAlign: a.value === "no" ? "left" : "center",
                    }}
                  >
                    {q}
                  </Text>
                </View>
                {a.value === "no" && (
                  <TextInput
                    multiline
                    maxLength={1500}
                    style={{
                      flex: 1,
                      minHeight: 0,
                      padding: 10,
                      borderWidth: 1,
                      borderColor: "#ec9aa0",
                      borderRadius: 12,
                      color: "#11244a",
                      textAlignVertical: "top",
                    }}
                    value={a.note || ""}
                    placeholder="Նկարագրիր խնդիրը (պարտադիր)"
                    placeholderTextColor="#7a879b"
                    onFocus={() => type(i)}
                    onBlur={() => type(-1)}
                    onChangeText={(note) => change(i, { note })}
                  />
                )}
                <View
                  style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
                >
                  {choices.map((c) => {
                    const on = a.value === c.value;
                    return (
                      <Pressable
                        key={c.value}
                        accessibilityRole="button"
                        accessibilityState={{ selected: on }}
                        disabled={busy}
                        onPress={() => {
                          Keyboard.dismiss();
                          change(i, {
                            value: c.value,
                            note: c.value === "no" ? a.note || "" : "",
                          });
                        }}
                        style={{
                          flexGrow: 1,
                          flexBasis: c.value === "na" ? "100%" : "40%",
                          height: c.value === "na" ? 42 : 52,
                          borderRadius: 14,
                          borderWidth: 2,
                          borderColor: c.color,
                          backgroundColor: on ? c.color : "white",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Text
                          style={{
                            color: on ? "white" : c.color,
                            fontSize: c.value === "na" ? 15 : 18,
                            fontWeight: "600",
                          }}
                        >
                          {c.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}
      </View>
      {pages > 1 && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 16,
          }}
        >
          {small("‹", () => start((page - 1) * per), !page)}
          <Text style={{ fontWeight: "600", color: "#304563" }}>
            {page + 1} / {pages}
          </Text>
          {small("›", () => start((page + 1) * per), page === pages - 1)}
        </View>
      )}
      <View style={{ flexDirection: "row", gap: 8 }}>
        {action("Հետ", close, false)}
        {action("Սևագիր", () => send("save"), false)}
        {more
          ? action("Հաջորդ", () => start((page + 1) * per), true)
          : action("Հանձնել", () => send("submit"), true, !valid)}
      </View>
    </View>
  );
}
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
  const [profile, showProfile] = useState(false),
    [register, showRegister] = useState(false),
    [sent, finish] = useState(false);
  const leaving = useRef(false);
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
      showRegister(false);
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
          showRegister(false);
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
  async function send(action) {
    if (action !== "submit")
      return call("runs/" + run.id, { action, answers, version: run.version });
    if (leaving.current) return;
    leaving.current = true;
    wait(true);
    try {
      await request("runs/" + run.id, {
        action,
        answers,
        version: run.version,
      });
      // A handed-in checklist ends the session on this device.
      finish(true);
      await new Promise((done) => setTimeout(done, 1800));
      await call("logout");
    } catch (e) {
      Alert.alert("CheckFlow", e.message);
    } finally {
      leaving.current = false;
      finish(false);
      wait(false);
    }
  }
  const table = register && state?.grid;
  const header = (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: 18,
        paddingBottom: 10,
        paddingTop:
          Platform.OS === "android" ? (StatusBar.currentHeight || 24) + 8 : 8,
        backgroundColor: "white",
        borderBottomWidth: 1,
        borderColor: "#dfe7f2",
      }}
    >
      <Image
        source={logo}
        accessibilityLabel="Metal Works"
        resizeMode="contain"
        style={{ width: 48, height: 48 }}
      />
      <Text
        style={{ flex: 1, color: "#11244a", fontWeight: "700", fontSize: 19 }}
      >
        CheckFlow
      </Text>
      {busy && <ActivityIndicator />}
    </View>
  );
  if (sent)
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
          padding: 24,
          backgroundColor: "#f0f5ff",
        }}
      >
        <Image
          source={logo}
          accessibilityLabel="Metal Works"
          resizeMode="contain"
          style={{ width: 130, height: 130 }}
        />
        <Text style={{ fontSize: 26, fontWeight: "700", color: "#0a7d55" }}>
          ✓ Հանձնված է
        </Text>
        <Text style={{ fontSize: 16, color: "#304563", textAlign: "center" }}>
          Շնորհակալություն։ Դուրս ենք գալիս հաշվից…
        </Text>
      </View>
    );
  if (state && run && !profile)
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#f0f5ff" }}>
        {header}
        <View style={{ flex: 1, padding: 14, paddingBottom: 24 }}>
          <Checklist
            key={run.id}
            run={run}
            answers={answers}
            change={change}
            busy={busy}
            send={send}
            close={() => open(null)}
          />
        </View>
      </SafeAreaView>
    );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f0f5ff" }}>
      {header}
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: profile || table ? "flex-start" : "center",
          padding: 20,
          width: "100%",
          maxWidth: table ? undefined : 620,
          alignSelf: "center",
        }}
        alwaysBounceVertical={false}
        keyboardShouldPersistTaps="handled"
      >
        {!state ? (
          <View>
            <Image
              source={logo}
              accessibilityLabel="Metal Works"
              resizeMode="contain"
              style={{ width: 150, height: 150, alignSelf: "center" }}
            />
            <Text style={[title, { textAlign: "center" }]}>Մուտք</Text>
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
        ) : table ? (
          <View>
            {btn("Հետ", () => showRegister(false), "#526683")}
            <Register state={state} start={start} />
          </View>
        ) : (
          <View>
            <View style={{ flexDirection: "row", gap: 10 }}>
              {btn("Իմ էջը", () => showProfile(true))}
              {state.grid &&
                btn("Ամսական աղյուսակ", () => showRegister(true), "#526683")}
            </View>
            <Text style={title}>
              {state.lead ? "Սեկցիայի ստուգումներ" : "Իմ ստուգումները"}
            </Text>
            <Text>
              {state.me.name} · {state.day}
            </Text>
            {state.runs.map((r) => (
              <View key={r.id} style={card}>
                <Text style={[title, { marginTop: 0, marginBottom: 6 }]}>
                  {r.site}
                </Text>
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
            <View style={{ flexDirection: "row", gap: 10 }}>
              {btn("Թարմացնել", () => call())}
              {btn("Ելք", () => call("logout"), "#526683")}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
