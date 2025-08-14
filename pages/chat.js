


"use client"

import { useEffect, useState } from "react"
import { View, TextInput, FlatList, Text, TouchableOpacity, Alert, StyleSheet } from "react-native"
import { io } from "socket.io-client"
import axios from "axios"
import moment from "moment"
import { getCurrentUserId, getCurrentUserName } from "../utils/getid"

const socket = io("http://192.168.1.23:5000")


export default function ChatScreen({ route }) {
  const { groupId, groupName } = route.params
  const [messages, setMessages] = useState([])
  const [msg, setMsg] = useState("")
  const [editing, setEditing] = useState(null)
  const [currentUserId, setCurrentUserId] = useState(null)
  const [currentUserName, setCurrentUserName] = useState("")

  useEffect(() => {
    loadUserAndSetup()
  }, [])

  // ✅ Load user data first, then setup everything
  const loadUserAndSetup = async () => {
    try {
      console.log("📱 Loading user data...")

      const userId = await getCurrentUserId()
      const userName = await getCurrentUserName()

      console.log("👤 User data loaded:", { userId, userName })

      if (!userId) {
        Alert.alert("Error", "Please login first")
        return
      }

      setCurrentUserId(userId)
      setCurrentUserName(userName || userId)

      // Now setup socket and join group
      setupSocketListeners()

      // Join group in database first
      await joinGroupInDatabase(userId, groupId)

      // Then join socket room and load messages
      socket.emit("joinGroup", groupId)
      await loadMessages()
    } catch (error) {
      console.error("❌ Error loading user:", error)
      Alert.alert("Error", "Failed to load user data")
    }
  }

  // ✅ Join group in database
  const joinGroupInDatabase = async (userId, groupId) => {
    try {
      console.log(`👥 Adding user ${userId} to group ${groupId} in database`)

      await axios.post("http://192.168.1.23:5000/api/users/join-group", {
        userId: userId,
        groupId: groupId,
      })

      console.log("✅ User added to group in database")
    } catch (error) {
      console.error("❌ Error joining group:", error)
      // Don't show alert, just log the error
    }
  }

  const setupSocketListeners = () => {
    socket.on("receiveMessage", (message) => {
      console.log("📨 Received message:", message)
      setMessages((prev) => [...prev, message])
    })

    socket.on("messageDeleted", (id) => {
      setMessages((prev) => prev.filter((msg) => msg._id !== id))
    })

    socket.on("messageEdited", (updated) => {
      setMessages((prev) => prev.map((m) => (m._id === updated._id ? updated : m)))
    })
  }

  const loadMessages = async () => {
    try {
      const res = await axios.get(`http://192.168.1.23:5000/api/messages/${groupId}`)
      setMessages(res.data)
      console.log(`📨 Loaded ${res.data.length} messages`)
    } catch (error) {
      console.error("❌ Error loading messages:", error)
    }
  }

  // ✅ Fixed sendMessage with proper validation
  const sendMessage = () => {
    if (!msg.trim()) {
      Alert.alert("Error", "Please enter a message")
      return
    }

    if (!currentUserId) {
      Alert.alert("Error", "User not loaded. Please restart the app.")
      return
    }

    if (editing) {
      socket.emit("editMessage", { ...editing, message: msg })
      setEditing(null)
    } else {
      const messageData = {
        sender: currentUserId, // ✅ This should not be undefined now
        senderName: currentUserName || currentUserId,
        message: msg,
        group: groupId,
        seenBy: [currentUserId], // ✅ This should not be null now
      }

      console.log("📤 Sending message:", messageData)
      socket.emit("sendMessage", messageData)
    }
    setMsg("")
  }

  const deleteMessage = (id) => {
    Alert.alert("Confirm", "Delete this message?", [
      { text: "Cancel" },
      { text: "Delete", onPress: () => socket.emit("deleteMessage", id) },
    ])
  }

  const renderMsg = ({ item }) => (
    <TouchableOpacity
      onLongPress={() => {
        if (item.sender === currentUserId) {
          setMsg(item.message)
          setEditing(item)
        }
      }}
      style={[
        styles.messageContainer,
        {
          backgroundColor: item.sender === currentUserId ? "#DCF8C6" : "#EEE",
          alignSelf: item.sender === currentUserId ? "flex-end" : "flex-start",
        },
      ]}
    >
      <Text style={styles.messageText}>
        <Text style={styles.senderName}>{item.senderName || item.sender}: </Text>
        {item.message}
        {item.edited && " ✏️"}
      </Text>
      <Text style={styles.timestamp}>{moment(item.createdAt).fromNow()}</Text>

      {item.sender === currentUserId && (
        <View style={styles.messageActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => {
              setMsg(item.message)
              setEditing(item)
            }}
          >
            <Text style={styles.actionText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionButton, styles.deleteButton]} onPress={() => deleteMessage(item._id)}>
            <Text style={styles.actionText}>Delete</Text>
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  )

  // ✅ Show loading if user not loaded
  if (!currentUserId) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text>Loading user data...</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.groupName}>📢 {groupName}</Text>
        <Text style={styles.userInfo}>
          👤 {currentUserName} ({currentUserId})
        </Text>
      </View>

      <FlatList data={messages} keyExtractor={(item) => item._id} renderItem={renderMsg} style={styles.messagesList} />

      <View style={styles.inputContainer}>
        <TextInput value={msg} onChangeText={setMsg} placeholder="Type message..." style={styles.textInput} multiline />
        <TouchableOpacity style={styles.sendButton} onPress={sendMessage}>
          <Text style={styles.sendButtonText}>{editing ? "Edit" : "Send"}</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  centered: { justifyContent: "center", alignItems: "center" },
  header: { padding: 15, borderBottomWidth: 1, borderBottomColor: "#eee", backgroundColor: "#f8f8f8" },
  groupName: { fontSize: 18, fontWeight: "bold" },
  userInfo: { fontSize: 12, color: "#666", marginTop: 2 },
  messagesList: { flex: 1, padding: 10 },
  messageContainer: { maxWidth: "80%", padding: 10, borderRadius: 10, marginVertical: 5 },
  messageText: { fontSize: 16 },
  senderName: { fontWeight: "bold" },
  timestamp: { fontSize: 10, color: "gray", marginTop: 5 },
  messageActions: { flexDirection: "row", marginTop: 5, gap: 10 },
  actionButton: { backgroundColor: "#007AFF", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 5 },
  deleteButton: { backgroundColor: "#FF3B30" },
  actionText: { color: "white", fontSize: 12 },
  inputContainer: {
    flexDirection: "row",
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: "#eee",
    alignItems: "flex-end",
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginRight: 10,
    maxHeight: 100,
  },
  sendButton: { backgroundColor: "#007AFF", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
  sendButtonText: { color: "white", fontWeight: "bold" },
})



