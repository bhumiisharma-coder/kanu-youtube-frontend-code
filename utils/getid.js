// // utils/getid.js
// import AsyncStorage from '@react-native-async-storage/async-storage';

// export async function getCurrentUserId() {
//   return await AsyncStorage.getItem("userId");
// }


import AsyncStorage from "@react-native-async-storage/async-storage"

export async function getCurrentUserId() {
  try {
    const userId = await AsyncStorage.getItem("userId")
    console.log("📱 Retrieved userId:", userId)
    return userId
  } catch (error) {
    console.error("❌ Error getting userId:", error)
    return null
  }
}

export async function setCurrentUserId(userId) {
  try {
    await AsyncStorage.setItem("userId", userId)
    console.log("📱 Saved userId:", userId)
  } catch (error) {
    console.error("❌ Error saving userId:", error)
  }
}

export async function getCurrentUserName() {
  try {
    const userName = await AsyncStorage.getItem("userName")
    return userName
  } catch (error) {
    console.error("❌ Error getting userName:", error)
    return null
  }
}

export async function setCurrentUserName(userName) {
  try {
    await AsyncStorage.setItem("userName", userName)
  } catch (error) {
    console.error("❌ Error saving userName:", error)
  }
}
