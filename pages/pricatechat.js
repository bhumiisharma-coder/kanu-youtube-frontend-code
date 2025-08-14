"use client"
import { useState, useEffect, useCallback, useRef } from "react"
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Alert,
} from "react-native"
import { useRoute, useNavigation } from "@react-navigation/native"
import io from "socket.io-client"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { formatDistanceToNowStrict } from "date-fns"
import Icon from "react-native-vector-icons/MaterialCommunityIcons"

const API_URL = "https://kanu-youtube.onrender.com" // Fixed API URL for Android emulator

export default function PrivateChatScreen() {
  const route = useRoute()
  const navigation = useNavigation()
  const {
    chatId: initialChatId,
    otherUserId,
    otherUserName,
    recipientId,
    recipientName,
    recipientProfilePicture,
  } = route.params

  // Handle both parameter formats
  const actualRecipientId = otherUserId || recipientId
  const actualRecipientName = otherUserName || recipientName
  const actualRecipientPicture = recipientProfilePicture

  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState("")
  const [chatId, setChatId] = useState(initialChatId || null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [currentUserId, setCurrentUserId] = useState(null)
  const [sending, setSending] = useState(false)
  const socket = useRef(null)
  const flatListRef = useRef(null)
  const [currentUserName, setCurrentUserName] = useState(null)

  const initializeChat = async () => {
    try {
      setLoading(true)
      setError(null)

      const storedUserId = await AsyncStorage.getItem("userId")
      const storedUserName = await AsyncStorage.getItem("userName")

      if (!storedUserId) {
        setError("User not logged in.")
        setLoading(false)
        return
      }
      setCurrentUserId(storedUserId)
      setCurrentUserName(storedUserName)

      let finalChatId = chatId

      // Find or create chat if we don't have chatId
      if (!finalChatId) {
        console.log(`🔍 Finding/creating chat between ${storedUserId} and ${actualRecipientId}`)
        const chatResponse = await fetch(`${API_URL}/api/chats/find/${storedUserId}/${actualRecipientId}`)

        if (!chatResponse.ok) {
          throw new Error(`Failed to find chat: ${chatResponse.status}`)
        }

        const chatData = await chatResponse.json()
        if (!chatData.success || !chatData.chat) {
          throw new Error(chatData.message || "Failed to find or create chat.")
        }

        finalChatId = chatData.chat._id
        setChatId(finalChatId)
      }

      // Fetch messages
      console.log(`📨 Fetching messages for chat: ${finalChatId}`)
      const messagesResponse = await fetch(`${API_URL}/api/chats/${finalChatId}/messages`)

      if (!messagesResponse.ok) {
        throw new Error(`Failed to fetch messages: ${messagesResponse.status}`)
      }

      const messagesData = await messagesResponse.json()
      if (!messagesData.success) {
        throw new Error(messagesData.message || "Failed to fetch messages.")
      }

      setMessages(messagesData.messages || [])
      setLoading(false)

      // Initialize Socket.io
      if (socket.current) {
        socket.current.disconnect()
      }

      socket.current = io(API_URL, {
        transports: ["websocket", "polling"],
        timeout: 20000,
        forceNew: true,
      })

      socket.current.on("connect", () => {
        console.log("✅ Socket connected for private chat:", socket.current.id)
        socket.current.emit("joinPrivateChat", finalChatId)
      })

      socket.current.on("receivePrivateMessage", (message) => {
        console.log("📨 Received private message:", message)
        setMessages((prevMessages) => {
          // Avoid duplicates
          const exists = prevMessages.some((msg) => msg._id === message._id)
          if (exists) return prevMessages
          return [...prevMessages, message]
        })

        // Scroll to bottom when new message arrives
        setTimeout(() => {
          if (flatListRef.current) {
            flatListRef.current.scrollToEnd({ animated: true })
          }
        }, 100)
      })

      // ✅ Add listener for message sent confirmation
      socket.current.on("privateMessageSent", (message) => {
        console.log("✅ Private message sent confirmation:", message)
        // Message already added via receivePrivateMessage, so no need to add again
      })

      socket.current.on("disconnect", () => {
        console.log("🔴 Socket disconnected from private chat")
      })

      socket.current.on("connect_error", (err) => {
        console.error("❌ Socket connection error:", err.message)
        setError("Failed to connect to chat server.")
      })
    } catch (err) {
      console.error("❌ Chat initialization error:", err)
      setError(err.message || "Failed to load chat.")
      setLoading(false)
    }
  }

  useEffect(() => {
    if (actualRecipientId) {
      initializeChat()
    } else {
      setError("Missing recipient information")
      setLoading(false)
    }

    return () => {
      if (socket.current) {
        socket.current.disconnect()
      }
    }
  }, [actualRecipientId, chatId])

  const sendMessage = useCallback(async () => {
    if (!newMessage.trim() || !chatId || !currentUserId || sending) return

    try {
      setSending(true)
      const messageText = newMessage.trim()
      setNewMessage("") // Clear input immediately

      const messageData = {
        chatId,
        senderId: currentUserId,
        text: messageText,
        senderName: currentUserName || "User",
      }

      console.log("📤 Sending private message via socket:", messageData)

      // ✅ Use socket instead of HTTP API
      socket.current.emit("sendPrivateMessage", messageData)
    } catch (err) {
      console.error("❌ Error sending message:", err)
      Alert.alert("Error", "Failed to send message. Please try again.")
    } finally {
      setSending(false)
    }
  }, [newMessage, chatId, currentUserId, currentUserName, sending])

  const renderMessage = ({ item }) => {
    const isMyMessage = item.sender._id === currentUserId
    const senderName = item.sender.name || "Unknown"
    const senderProfilePicture = item.sender.profilePicture

    return (
      <View style={[styles.messageBubble, isMyMessage ? styles.myMessage : styles.otherMessage]}>
        {!isMyMessage && (
          <View style={styles.avatarContainer}>
            {senderProfilePicture ? (
              <Image source={{ uri: senderProfilePicture }} style={styles.profilePicture} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>{senderName.charAt(0).toUpperCase()}</Text>
              </View>
            )}
          </View>
        )}

        <View style={[styles.messageContent, isMyMessage ? styles.myMessageContent : styles.otherMessageContent]}>
          {!isMyMessage && <Text style={styles.senderName}>{senderName}</Text>}
          <Text style={isMyMessage ? styles.myMessageText : styles.otherMessageText}>{item.text}</Text>
          <Text style={isMyMessage ? styles.myMessageTime : styles.otherMessageTime}>
            {formatDistanceToNowStrict(new Date(item.createdAt), { addSuffix: true })}
          </Text>
        </View>
      </View>
    )
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading chat...</Text>
      </View>
    )
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Error: {error}</Text>
        <TouchableOpacity onPress={initializeChat} style={styles.retryButton}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color="#007AFF" />
        </TouchableOpacity>

        <View style={styles.headerUserInfo}>
          {actualRecipientPicture ? (
            <Image source={{ uri: actualRecipientPicture }} style={styles.headerProfilePicture} />
          ) : (
            <View style={styles.headerAvatarPlaceholder}>
              <Text style={styles.headerAvatarText}>
                {actualRecipientName ? actualRecipientName.charAt(0).toUpperCase() : "U"}
              </Text>
            </View>
          )}
          <Text style={styles.headerTitle}>{actualRecipientName || "Unknown User"}</Text>
        </View>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item._id}
        renderItem={renderMessage}
        contentContainerStyle={styles.messagesContainer}
        onContentSizeChange={() => {
          setTimeout(() => {
            if (flatListRef.current) {
              flatListRef.current.scrollToEnd({ animated: true })
            }
          }, 100)
        }}
        showsVerticalScrollIndicator={false}
      />

      {/* Input */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.textInput}
          value={newMessage}
          onChangeText={setNewMessage}
          placeholder="Type a message..."
          placeholderTextColor="#888"
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[styles.sendButton, (!newMessage.trim() || sending) && styles.sendButtonDisabled]}
          onPress={sendMessage}
          disabled={!newMessage.trim() || sending}
        >
          {sending ? <ActivityIndicator size="small" color="#fff" /> : <Icon name="send" size={20} color="#fff" />}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f0f2f5",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
    paddingTop: Platform.OS === "android" ? 50 : 15,
  },
  backButton: {
    marginRight: 10,
    padding: 5,
  },
  headerUserInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  headerProfilePicture: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 10,
  },
  headerAvatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#e0e0e0",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  headerAvatarText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#666",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  messagesContainer: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    flexGrow: 1,
  },
  messageBubble: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginBottom: 15,
    maxWidth: "85%",
  },
  myMessage: {
    alignSelf: "flex-end",
    flexDirection: "row-reverse",
  },
  otherMessage: {
    alignSelf: "flex-start",
  },
  avatarContainer: {
    marginHorizontal: 8,
  },
  profilePicture: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  avatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#007AFF",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 12,
    color: "#fff",
    fontWeight: "bold",
  },
  messageContent: {
    borderRadius: 18,
    paddingHorizontal: 15,
    paddingVertical: 10,
    maxWidth: "100%",
  },
  myMessageContent: {
    backgroundColor: "#007AFF",
    borderBottomRightRadius: 4,
  },
  otherMessageContent: {
    backgroundColor: "#fff",
    borderBottomLeftRadius: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  myMessageText: {
    color: "#fff",
    fontSize: 16,
    lineHeight: 20,
  },
  otherMessageText: {
    color: "#333",
    fontSize: 16,
    lineHeight: 20,
  },
  senderName: {
    fontSize: 12,
    color: "#666",
    marginBottom: 4,
    fontWeight: "600",
  },
  myMessageTime: {
    fontSize: 11,
    color: "rgba(255,255,255,0.7)",
    alignSelf: "flex-end",
    marginTop: 4,
  },
  otherMessageTime: {
    fontSize: 11,
    color: "#888",
    alignSelf: "flex-start",
    marginTop: 4,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
    backgroundColor: "#fff",
  },
  textInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    borderColor: "#e0e0e0",
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginRight: 10,
    fontSize: 16,
    backgroundColor: "#f9f9f9",
    textAlignVertical: "center",
  },
  sendButton: {
    backgroundColor: "#007AFF",
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  sendButtonDisabled: {
    backgroundColor: "#ccc",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f0f2f5",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: "#555",
  },
  errorText: {
    fontSize: 16,
    color: "red",
    textAlign: "center",
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  retryButton: {
    backgroundColor: "#007AFF",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  retryButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
})
