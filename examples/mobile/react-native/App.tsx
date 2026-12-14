import { useEffect, useState } from "react";
import { AppState, Button, SafeAreaView, Text } from "react-native";
import { usePostHog } from "posthog-react-native";
import { signIn, signOut, tracker, trackFeature } from "./src/tracker";
import { reportPurchase } from "./src/analytics";

export default function App() {
  const [user, setUser] = useState<string | null>(null);

  useEffect(() => {
    trackFeature("rn_app_opened");
    // The OS may kill a backgrounded app; send what is queued when it leaves the foreground.
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "background") void tracker.flush();
    });
    return () => sub.remove();
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, padding: 40, gap: 12 }}>
      <Text>Eventra React Native</Text>
      <Text>User: {user ?? "anonymous"}</Text>
      <Button title="Sign in" onPress={() => { signIn("rn_user_42"); setUser("rn_user_42"); }} />
      <Button title="Export" onPress={() => trackFeature("rn_export_pressed", { format: "csv" })} />
      <Button title="Buy (PostHog, Segment, Amplitude)" onPress={() => reportPurchase("pro")} />
      <PostHogHookButton />
      <Button title="Sign out" onPress={() => { signOut(); setUser(null); }} />
    </SafeAreaView>
  );
}

// posthog-react-native's own hook. Needs a <PostHogProvider> in a real app.
function PostHogHookButton() {
  const ph = usePostHog();
  return <Button title="PostHog hook" onPress={() => ph.capture("rn_posthog_hook_pressed")} />;
}
