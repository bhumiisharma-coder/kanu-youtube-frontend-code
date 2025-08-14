


import messaging from "@react-native-firebase/messaging" ;
import notifee, { AndroidImportance } from "@notifee/react-native";

messaging().setBackgroundMessageHandler(async (remoteMessage) => {
  console.log("📨 Background Message received:", remoteMessage)

  try {
    await notifee.createChannel({
      id: "default",
      name: "Default Channel",
      importance: AndroidImportance.HIGH,
      sound: "default",
    })

    await notifee.displayNotification({
      title: remoteMessage.notification?.title || remoteMessage.data?.title || "New Message",
      body: remoteMessage.notification?.body || remoteMessage.data?.body || "You have a new message",
      android: {
        channelId: "default",
        pressAction: { id: "default" },
        smallIcon: "ic_launcher",
        importance: AndroidImportance.HIGH,
        sound: "default",
        autoCancel: true,
      },
      data: remoteMessage.data,
    })

    console.log("✅ Background notification displayed")
  } catch (error) {
    console.error("❌ Error displaying background notification:", error)
  }
})
