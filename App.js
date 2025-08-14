"use client"

import { useEffect } from "react"
import { PermissionsAndroid, Platform } from "react-native"
import messaging from "@react-native-firebase/messaging"
import notifee, { AndroidImportance } from "@notifee/react-native"
import "./pages/firebasemesssaigcs"
import Navigation from "./Navigations"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import { ThemeProvider } from "./context/themecontext"
import axios from "axios"
import { getCurrentUserId } from "./utils/getid"

export default function App() {
  useEffect(() => {
    const setupFCM = async () => {
      try {
        // ✅ Request permissions immediately
        if (Platform.OS === "android" && Platform.Version >= 33) {
          await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS)
        }

        // ✅ Create high-priority notification channel
        await notifee.createChannel({
          id: "default",
          name: "Chat Messages",
          importance: AndroidImportance.HIGH,
          sound: "default",
          vibration: true,
          lights: true,
          lightColor: "#FF0000",
          vibrationPattern: [300, 500],
        })

        // ✅ Get FCM token immediately
        const token = await messaging().getToken()
        console.log("🔥 FCM TOKEN:", token)

        // ✅ Send token to server immediately
        const userId = await getCurrentUserId()
        if (userId && token) {
          try {
            await axios.post("https://kanu-youtube.onrender.com/api/users/fcm-token", {
              userId,
              fcmToken: token,
            })
            console.log("✅ FCM token sent to server immediately")
          } catch (error) {
            console.error("❌ Error sending FCM token:", error)
          }
        }

        // ✅ Optimized foreground message handler
        const unsubscribe = messaging().onMessage(async (remoteMessage) => {
          console.log("💬 Foreground Message received:", remoteMessage)

          // ✅ Display notification immediately with high priority
          await notifee.displayNotification({
            title: remoteMessage.notification?.title || remoteMessage.data?.title || "New Message",
            body: remoteMessage.notification?.body || remoteMessage.data?.body || "You have a new message",
            android: {
              channelId: "default",
              importance: AndroidImportance.HIGH,
              pressAction: { id: "default" },
              smallIcon: "ic_launcher",
              sound: "default",
              vibrationPattern: [300, 500],
              lights: [300, 600],
              lightColor: "#FF0000",
              autoCancel: true,
              showTimestamp: true,
              priority: AndroidImportance.HIGH,
            },
            data: remoteMessage.data,
          })
        })

        // ✅ Notification tap handlers
        notifee.onForegroundEvent(({ type, detail }) => {
          if (type === 1) {
            console.log("🔔 Notification tapped (foreground):", detail.notification?.data)
          }
        })

        messaging().onNotificationOpenedApp((remoteMessage) => {
          if (remoteMessage) {
            console.log("🔔 Opened from background:", remoteMessage.data)
          }
        })

        const initialNotification = await messaging().getInitialNotification()
        if (initialNotification) {
          console.log("🔔 Opened from quit state:", initialNotification.data)
        }

        // ✅ Token refresh handler
        messaging().onTokenRefresh(async (newToken) => {
          console.log("🔄 FCM Token refreshed:", newToken)
          const userId = await getCurrentUserId()
          if (userId) {
            await axios.post("https://kanu-youtube.onrender.com/api/users/fcm-token", {
              userId,
              fcmToken: newToken,
            })
          }
        })

        return unsubscribe
      } catch (error) {
        console.error("❌ FCM setup error:", error)
      }
    }

    setupFCM()
  }, [])

  return (
    <ThemeProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Navigation />
      </GestureHandlerRootView>
    </ThemeProvider>
  )
}
