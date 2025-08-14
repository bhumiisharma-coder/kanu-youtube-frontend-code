



"use client"

import { useState, useEffect, useCallback } from "react"
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
  RefreshControl,
  ActivityIndicator,
  SafeAreaView,
} from "react-native"
import axios from "axios"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { useNavigation, useFocusEffect } from "@react-navigation/native"
import { formatDistanceToNowStrict } from "date-fns"
import Icon from "react-native-vector-icons/MaterialCommunityIcons"

const API_URL = "https://kanu-youtube.onrender.com"

const MessagesList = () => {
  const [chats, setChats] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [userId, setUserId] = useState("")
  const navigation = useNavigation()

  useEffect(() => {
    const loadUserId = async () => {
      const id = await AsyncStorage.getItem("userId")
      setUserId(id)
    }
    loadUserId()
  }, [])

  const fetchUserChats = useCallback(async () => {
    if (!userId) return

    try {
      setLoading(true)
      const response = await axios.get(`${API_URL}/api/chats/user/${userId}`)

      if (response.data.success) {
        setChats(response.data.chats || [])
      }
    } catch (error) {
      console.error("Error fetching user chats:", error)
    } finally {
      setLoading(false)
    }
  }, [userId])

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    await fetchUserChats()
    setRefreshing(false)
  }, [fetchUserChats])

  useFocusEffect(
    useCallback(() => {
      if (userId) {
        fetchUserChats()
      }
    }, [userId, fetchUserChats]),
  )

  const getOtherParticipant = (participants) => {
    return participants.find((p) => p._id !== userId)
  }

  const handleChatPress = (chat) => {
    const otherParticipant = getOtherParticipant(chat.participants)
    navigation.navigate("PrivateChatScreen", {
      chatId: chat._id,
      otherUserId: otherParticipant._id,
      otherUserName: otherParticipant.name,
      recipientProfilePicture: otherParticipant.profilePicture,
    })
  }

  const renderChatItem = ({ item }) => {
    const otherParticipant = getOtherParticipant(item.participants)

    if (!otherParticipant) return null

    return (
      <TouchableOpacity style={styles.chatItem} onPress={() => handleChatPress(item)} activeOpacity={0.8}>
        <View style={styles.avatarContainer}>
          {otherParticipant.profilePicture ? (
            <Image source={{ uri: otherParticipant.profilePicture }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarText}>
                {otherParticipant.name ? otherParticipant.name.charAt(0).toUpperCase() : "U"}
              </Text>
            </View>
          )}
          <View style={styles.onlineIndicator} />
        </View>

        <View style={styles.chatContent}>
          <View style={styles.chatHeader}>
            <Text style={styles.participantName} numberOfLines={1}>
              {otherParticipant.name || "Unknown User"}
            </Text>
            {item.lastMessageAt && (
              <Text style={styles.timestamp}>
                {formatDistanceToNowStrict(new Date(item.lastMessageAt), { addSuffix: true })}
              </Text>
            )}
          </View>

          <Text style={styles.lastMessage} numberOfLines={2}>
            {item.lastMessage?.text || "No messages yet"}
          </Text>
        </View>

        <View style={styles.chevronContainer}>
          <Icon name="chevron-right" size={18} color="#bbb" />
        </View>
      </TouchableOpacity>
    )
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Chat Screen</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading conversations...</Text>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Chat Screen</Text>
        <Text style={styles.headerSubtitle}>{chats.length} conversations</Text>
      </View>

      <View style={styles.listContainer}>
        <FlatList
          data={chats}
          keyExtractor={(item) => item._id}
          renderItem={renderChatItem}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#007AFF"]} tintColor="#007AFF" />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconContainer}>
                <Icon name="message-text-outline" size={80} color="#ddd" />
              </View>
              <Text style={styles.emptyText}>No conversations yet</Text>
              <Text style={styles.emptySubtext}>Start connecting with other users to begin chatting</Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={chats.length === 0 ? styles.emptyListContent : null}
        />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  header: {
    backgroundColor: "#ffffff",
    paddingHorizontal: 16,
        paddingVertical: 12,
        paddingTop: Platform.OS === "android" ? 50 : 12,
        borderBottomWidth: 1,
        borderBottomColor: "#e1e5e9",
    borderBottomColor: "#f0f0f0",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 3,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "600",
    color: "#000",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
    marginTop: 10,
  },
  listContainer: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8f9fa",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#666",
    fontWeight: "500",
  },
  chatItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  avatarContainer: {
    marginRight: 16,
    position: "relative",
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: "#f0f0f0",
  },
  avatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#007AFF",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#f0f0f0",
  },
  avatarText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#ffffff",
  },
  // onlineIndicator: {
  //   position: "absolute",
  //   bottom: 2,
  //   right: 2,
  //   width: 16,
  //   height: 16,
  //   borderRadius: 8,
  //   backgroundColor: "#34C759",
  //   borderWidth: 2,
  //   borderColor: "#ffffff",
  // },
  chatContent: {
    flex: 1,
  },
  chatHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  participantName: {
    fontSize: 17,
    fontWeight: "600",
    color: "#1a1a1a",
    flex: 1,
  },
  timestamp: {
    fontSize: 12,
    color: "#8e8e93",
    marginLeft: 12,
    fontWeight: "500",
  },
  lastMessage: {
    fontSize: 15,
    color: "#8e8e93",
    lineHeight: 20,
  },
  chevronContainer: {
    marginLeft: 12,
    padding: 4,
  },
  emptyListContent: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
    paddingVertical: 60,
  },
  emptyIconContainer: {
    marginBottom: 24,
    opacity: 0.6,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: "600",
    color: "#1a1a1a",
    marginBottom: 12,
    textAlign: "center",
  },
  emptySubtext: {
    fontSize: 16,
    color: "#8e8e93",
    textAlign: "center",
    lineHeight: 22,
    maxWidth: 280,
  },
})

export default MessagesList
