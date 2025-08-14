


"use client"
import { useState } from "react"
import { View, Text, TextInput, TouchableOpacity, Alert, StyleSheet } from "react-native"
import AsyncStorage from "@react-native-async-storage/async-storage"
import axios from "axios"

const Login = ({ onSuccess }) => {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Error", "Please enter email and password")
      return
    }

    try {
      setLoading(true)
      console.log("🔐 Attempting login with:", { email: email.trim() })
      
      const response = await axios.post("https://kanu-youtube.onrender.com/api/auth/login", {
        email: email.trim(),
        password: password.trim(),
      })

      console.log("✅ Login response:", response.data)

      if (response.data.success) {
        const { user, token } = response.data
        const userId = user.id || user._id?.toString()

        if (!userId) {
          console.error("❌ No user ID received:", user)
          throw new Error("No user ID received")
        }
        if (!token) {
          console.error("❌ No token received:", response.data)
          throw new Error("No token received")
        }

        console.log("💾 Storing login data:", {
          userId,
          token: token.substring(0, 20) + "...", // Log partial token for security
          email: user.email,
          name: user.name
        })

        // ✅ FIXED: Store token as "token" (consistent with VideoPlayer)
        await AsyncStorage.multiSet([
          ["userId", userId],
          ["token", token], // ✅ Changed from "userToken" to "token"
          ["userEmail", user.email],
          ["userName", user.name],
        ])

        // ✅ Verify data was stored correctly
        const storedUserId = await AsyncStorage.getItem("userId")
        const storedToken = await AsyncStorage.getItem("token")
        const storedUserName = await AsyncStorage.getItem("userName")

        console.log("✅ Verification - Data stored successfully:", {
          storedUserId,
          storedTokenExists: !!storedToken,
          storedTokenLength: storedToken?.length,
          storedUserName
        })

        if (!storedUserId || !storedToken) {
          throw new Error("Failed to store login data")
        }

        console.log("✅ Login success → triggering onSuccess")
        Alert.alert("Success", `Welcome ${user.name}!`)
        onSuccess()
      } else {
        throw new Error(response.data.error || "Login failed")
      }
    } catch (error) {
      console.error("❌ Login error:", error)
      console.error("❌ Login error response:", error.response?.data)
      Alert.alert("Login Failed", error.response?.data?.error || error.message || "An error occurred")
    } finally {
      setLoading(false)
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Login</Text>
      <View style={styles.inputContainer}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="Enter email"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="Enter password"
          secureTextEntry
        />
        <TouchableOpacity 
          style={[styles.button, styles.loginButton]}
          onPress={handleLogin}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? "Logging in..." : "Login"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 20 },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 20, textAlign: "center" },
  inputContainer: { marginBottom: 20 },
  label: { fontSize: 16, marginBottom: 5 },
  input: { borderWidth: 1, borderColor: "#ccc", padding: 10, borderRadius: 5, marginBottom: 15 },
  button: { padding: 15, borderRadius: 5 },
  loginButton: { backgroundColor: "#007AFF" },
  buttonText: { color: "#fff", textAlign: "center", fontWeight: "bold" },
})

export default Login
