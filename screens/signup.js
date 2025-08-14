"use client"
import { useState } from "react"
import { View, TextInput, Button, Text, Alert, StyleSheet } from "react-native"
import axios from "axios"
import AsyncStorage from "@react-native-async-storage/async-storage"

const Signup = ({ onSuccess }) => {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSignup = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      Alert.alert("Error", "Please fill all fields")
      return
    }

    if (password.length < 6) {
      Alert.alert("Error", "Password must be at least 6 characters")
      return
    }

    try {
      setLoading(true)
      console.log("📝 Attempting signup with:", { 
        name: name.trim(), 
        email: email.trim() 
      })
      
      const res = await axios.post("https://kanu-youtube.onrender.com/api/auth/signup", {
        name: name.trim(),
        email: email.trim(),
        password: password.trim(),
      })

      console.log("✅ Signup response:", res.data)

      if (res.data.success && res.data.token && res.data.user) {
        const { user, token } = res.data
        const userId = user.id || user._id?.toString()

        if (!userId) {
          console.error("❌ No user ID received:", user)
          throw new Error("No user ID received")
        }
        if (!token) {
          console.error("❌ No token received:", res.data)
          throw new Error("No token received")
        }

        console.log("💾 Storing signup data:", {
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
          throw new Error("Failed to store signup data")
        }

        Alert.alert("Success", `Welcome ${user.name}! You are now logged in.`)
        onSuccess()
      } else {
        throw new Error(res.data.error || "Signup failed")
      }
    } catch (err) {
      console.error("❌ Signup error:", err)
      console.error("❌ Signup error response:", err.response?.data)
      Alert.alert(
        "Signup Failed", 
        err.response?.data?.error || err.message || "An error occurred"
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sign Up</Text>
      <Text style={styles.label}>Name</Text>
      <TextInput 
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="Enter your name"
      />
      <Text style={styles.label}>Email</Text>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        placeholder="Enter your email"
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <Text style={styles.label}>Password</Text>
      <TextInput
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        placeholder="Enter your password (min 6 chars)"
        secureTextEntry
      />
      <Button 
        title={loading ? "Creating Account..." : "Sign Up"}
        onPress={handleSignup}
        disabled={loading}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    flex: 1,
    justifyContent: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 30,
  },
  label: {
    fontSize: 16,
    marginBottom: 5,
    fontWeight: "500",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
    fontSize: 16,
  },
})

export default Signup
