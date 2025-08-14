import { useState, useEffect, useCallback } from "react"
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
  Image,
  Platform,
  ActivityIndicator,
} from "react-native"
import { useNavigation, useFocusEffect } from "@react-navigation/native"
import axios from "axios"
import { getCurrentUserId } from "../utils/getid"
import { useTheme } from "../context/themecontext"
import Icon from "react-native-vector-icons/MaterialCommunityIcons"

const API_URL = "https://kanu-youtube.onrender.com"

const Explore = ({ route }) => {
  const navigation = useNavigation()
  const { colors } = useTheme()
  const { initialTab = "discover" } = route?.params || {}

  const [activeTab, setActiveTab] = useState(initialTab)
  const [allUsers, setAllUsers] = useState([])
  const [userConnections, setUserConnections] = useState([])
  const [pendingReceived, setPendingReceived] = useState([])
  const [pendingSent, setPendingSent] = useState([])
  const [loading, setLoading] = useState(false)
  const [connectionLoading, setConnectionLoading] = useState(false)
  const [userId, setUserId] = useState("")

  useEffect(() => {
    const loadUserId = async () => {
      const id = await getCurrentUserId()
      setUserId(id)
    }
    loadUserId()
  }, [])

  const fetchAllUsers = async () => {
    try {
      const id = await getCurrentUserId()
      if (!id) return

      setConnectionLoading(true)
      const url = `${API_URL}/api/users/discoverable/${id}`
      const res = await axios.get(url)

      if (res.data.success) {
        setAllUsers(res.data.users || [])
      } else {
        setAllUsers([])
      }
    } catch (err) {
      console.error("Error fetching all users:", err.response?.data || err.message)
      setAllUsers([])
    } finally {
      setConnectionLoading(false)
    }
  }

  const fetchUserConnections = async () => {
    try {
      const id = await getCurrentUserId()
      if (!id) return

      const res = await axios.get(`${API_URL}/api/connections/accepted/${id}`)
      if (res.data.success) {
        setUserConnections(res.data.connections)
      } else {
        setUserConnections([])
      }
    } catch (err) {
      console.error("Error fetching user connections:", err)
      setUserConnections([])
    }
  }

  const fetchConnectionRequests = useCallback(async () => {
    if (!userId) return

    try {
      setLoading(true)
      const [receivedRes, sentRes] = await Promise.all([
        axios.get(`${API_URL}/api/connections/pending/${userId}`),
        axios.get(`${API_URL}/api/connections/sent/${userId}`),
      ])

      setPendingReceived(receivedRes.data.requests || [])
      setPendingSent(sentRes.data.requests || [])
    } catch (error) {
      console.error("Error fetching connection requests:", error.response?.data || error.message)
      Alert.alert("Error", "Failed to load connection requests.")
    } finally {
      setLoading(false)
    }
  }, [userId])

  useFocusEffect(
    useCallback(() => {
      if (userId) {
        fetchAllUsers()
        fetchUserConnections()
        fetchConnectionRequests()
      }
    }, [userId, fetchConnectionRequests]),
  )

  const handleUserProfilePress = (user) => {
    navigation.navigate("UserProfile", {
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
      userProfilePicture: user.profilePicture,
    })
  }

  const handleSendConnectionRequest = async (receiverId) => {
    try {
      if (!userId) {
        Alert.alert("Error", "Please login to send connection requests.")
        return
      }

      setConnectionLoading(true)
      const res = await axios.post(`${API_URL}/api/connections/request`, {
        senderId: userId,
        receiverId: receiverId,
      })

      if (res.data.success) {
        Alert.alert("Success", "Connection request sent!")
        await fetchConnectionRequests()
      } else {
        Alert.alert("Error", res.data.message || "Failed to send connection request.")
      }
    } catch (error) {
      console.error("Error sending connection request:", error.response?.data || error.message)
      Alert.alert("Error", error.response?.data?.message || "Failed to send connection request.")
    } finally {
      setConnectionLoading(false)
    }
  }

  const handleAcceptRequest = async (requestId) => {
    try {
      const res = await axios.put(`${API_URL}/api/connections/accept/${requestId}`, {
        userId: userId,
      })
      if (res.data.success) {
        Alert.alert("Success", "Connection request accepted!")
        fetchConnectionRequests()
        fetchUserConnections()
      } else {
        Alert.alert("Error", res.data.message || "Failed to accept request.")
      }
    } catch (error) {
      console.error("Error accepting request:", error.response?.data || error.message)
      Alert.alert("Error", error.response?.data?.message || "Failed to accept request.")
    }
  }

  const handleRejectRequest = async (requestId) => {
    try {
      const res = await axios.put(`${API_URL}/api/connections/reject/${requestId}`, {
        userId: userId,
      })
      if (res.data.success) {
        Alert.alert("Success", "Connection request rejected.")
        fetchConnectionRequests()
      } else {
        Alert.alert("Error", res.data.message || "Failed to reject request.")
      }
    } catch (error) {
      console.error("Error rejecting request:", error.response?.data || error.message)
      Alert.alert("Error", error.response?.data?.message || "Failed to reject request.")
    }
  }

  const handleSendMessage = async (otherUserId, otherUserName) => {
    try {
      const res = await axios.get(`${API_URL}/api/chats/find/${userId}/${otherUserId}`)
      if (res.data.success && res.data.chat) {
        navigation.navigate("PrivateChatScreen", {
          chatId: res.data.chat._id,
          otherUserId: otherUserId,
          otherUserName: otherUserName,
        })
      } else {
        Alert.alert("Error", "Failed to open chat.")
      }
    } catch (error) {
      console.error("Error opening private chat:", error.response?.data || error.message)
      Alert.alert("Error", "Failed to open private chat.")
    }
  }

  const renderDiscoverUser = ({ item }) => {
    const isConnected = userConnections.some((conn) => conn._id === item._id)
    const isPendingSent = pendingSent.some((req) => req.receiver._id === item._id)
    const isPendingReceived = pendingReceived.some((req) => req.sender._id === item._id)

    let buttonContent
    let buttonAction
    let buttonStyle

    if (isConnected) {
      buttonContent = "Message"
      buttonAction = () => handleSendMessage(item._id, item.name)
      buttonStyle = styles.messageButton
    } else if (isPendingSent) {
      buttonContent = "Requested"
      buttonAction = null
      buttonStyle = styles.pendingButton
    } else if (isPendingReceived) {
      buttonContent = "Accept"
      buttonAction = () => handleAcceptRequest(pendingReceived.find((req) => req.sender._id === item._id)?._id)
      buttonStyle = styles.acceptButton
    } else {
      buttonContent = "Connect"
      buttonAction = () => handleSendConnectionRequest(item._id)
      buttonStyle = styles.connectButton
    }

    return (
      <View style={[styles.linkedinCard, { backgroundColor: colors.surface }]}>
        <TouchableOpacity style={styles.cardContent} onPress={() => handleUserProfilePress(item)} activeOpacity={0.7}>
          {item.profilePicture ? (
            <Image source={{ uri: item.profilePicture }} style={styles.linkedinProfilePicture} />
          ) : (
            <View style={styles.linkedinAvatarPlaceholder}>
              <Text style={styles.linkedinAvatarText}>{item.name ? item.name.charAt(0).toUpperCase() : "U"}</Text>
            </View>
          )}
          <View style={styles.linkedinUserDetails}>
            <Text style={[styles.linkedinUserName, { color: colors.text }]}>{item.name || "Unknown User"}</Text>
           
            <Text style={[styles.linkedinUserBio, { color: colors.textSecondary }]} numberOfLines={2}>
              {item.bio || "Professional looking to connect and grow network"}
            </Text>
             <Text style={[styles.linkedinUserEmail, { color: colors.textSecondary }]}>{item.email || ""}</Text>
          </View>
        </TouchableOpacity>
        <View style={styles.linkedinButtonContainer}>
          {buttonAction ? (
            <TouchableOpacity
              style={[styles.linkedinActionButton, buttonStyle]}
              onPress={buttonAction}
              disabled={connectionLoading}
            >
              {connectionLoading && buttonContent === "Connect" ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.linkedinButtonText}>{buttonContent}</Text>
              )}
            </TouchableOpacity>
          ) : (
            <View style={[styles.linkedinActionButton, buttonStyle]}>
              <Text style={styles.linkedinButtonText}>{buttonContent}</Text>
            </View>
          )}
        </View>
      </View>
    )
  }

  const renderConnection = ({ item }) => (
    <View style={[styles.linkedinCard, { backgroundColor: colors.surface }]}>
      <TouchableOpacity style={styles.cardContent} onPress={() => handleUserProfilePress(item)} activeOpacity={0.7}>
        {item.profilePicture ? (
          <Image source={{ uri: item.profilePicture }} style={styles.linkedinProfilePicture} />
        ) : (
          <View style={styles.linkedinAvatarPlaceholder}>
            <Text style={styles.linkedinAvatarText}>{item.name ? item.name.charAt(0).toUpperCase() : "U"}</Text>
          </View>
        )}
        <View style={styles.linkedinUserDetails}>
          <Text style={[styles.linkedinUserName, { color: colors.text }]}>{item.name}</Text>
          <Text style={[styles.linkedinConnectionStatus, { color: "#0a66c2" }]}>• Connected</Text>
          <Text style={[styles.linkedinUserBio, { color: colors.textSecondary }]} numberOfLines={2}>
            {item.bio || "Connected professional in your network"}
          </Text>
        </View>
      </TouchableOpacity>
      <View style={styles.linkedinButtonContainer}>
        <TouchableOpacity style={styles.linkedinMessageButton} onPress={() => handleSendMessage(item._id, item.name)}>
          <Icon name="message-outline" size={18} color="#fff" />
          <Text style={styles.linkedinButtonText}>Message</Text>
        </TouchableOpacity>
      </View>
    </View>
  )

  const renderReceivedRequest = ({ item }) => (
    <View style={[styles.linkedinCard, { backgroundColor: colors.surface }]}>
      <TouchableOpacity
        style={styles.cardContent}
        onPress={() => handleUserProfilePress(item.sender)}
        activeOpacity={0.7}
      >
        {item.sender.profilePicture ? (
          <Image source={{ uri: item.sender.profilePicture }} style={styles.linkedinProfilePicture} />
        ) : (
          <View style={styles.linkedinAvatarPlaceholder}>
            <Text style={styles.linkedinAvatarText}>
              {item.sender.name ? item.sender.name.charAt(0).toUpperCase() : "U"}
            </Text>
          </View>
        )}
        <View style={styles.linkedinUserDetails}>
          <Text style={[styles.linkedinUserName, { color: colors.text }]}>{item.sender.name}</Text>
          <Text style={[styles.linkedinUserEmail, { color: colors.textSecondary }]}>
            {new Date(item.createdAt).toLocaleDateString()}
          </Text>
          <Text style={[styles.linkedinUserBio, { color: colors.textSecondary }]} numberOfLines={2}>
            {item.sender.bio || "Wants to connect with you"}
          </Text>
        </View>
      </TouchableOpacity>
      <View style={styles.linkedinActionButtons}>
        <TouchableOpacity style={styles.linkedinAcceptButton} onPress={() => handleAcceptRequest(item._id)}>
          <Text style={styles.linkedinButtonText}>Accept</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.linkedinRejectButton} onPress={() => handleRejectRequest(item._id)}>
          <Text style={styles.linkedinButtonText}>Reject</Text>
        </TouchableOpacity>
      </View>
    </View>
  )

  const renderSentRequest = ({ item }) => (
    <View style={[styles.linkedinCard, { backgroundColor: colors.surface }]}>
      <TouchableOpacity
        style={styles.cardContent}
        onPress={() => handleUserProfilePress(item.receiver)}
        activeOpacity={0.7}
      >
        {item.receiver.profilePicture ? (
          <Image source={{ uri: item.receiver.profilePicture }} style={styles.linkedinProfilePicture} />
        ) : (
          <View style={styles.linkedinAvatarPlaceholder}>
            <Text style={styles.linkedinAvatarText}>
              {item.receiver.name ? item.receiver.name.charAt(0).toUpperCase() : "U"}
            </Text>
          </View>
        )}
        <View style={styles.linkedinUserDetails}>
          <Text style={[styles.linkedinUserName, { color: colors.text }]}>{item.receiver.name}</Text>
          <Text style={[styles.linkedinUserEmail, { color: colors.textSecondary }]}>
            Sent on {new Date(item.createdAt).toLocaleDateString()}
          </Text>
          <Text style={[styles.linkedinUserBio, { color: colors.textSecondary }]} numberOfLines={2}>
            {item.receiver.bio || "Connection request pending"}
          </Text>
        </View>
      </TouchableOpacity>
      <View style={styles.linkedinButtonContainer}>
        <View style={styles.linkedinPendingButton}>
          <Text style={styles.linkedinPendingText}>Pending</Text>
        </View>
      </View>
    </View>
  )

  const getCurrentData = () => {
    switch (activeTab) {
      case "discover":
        return allUsers
      case "connections":
        return userConnections
      case "received":
        return pendingReceived
      case "sent":
        return pendingSent
      default:
        return []
    }
  }

  const getCurrentRenderItem = () => {
    switch (activeTab) {
      case "discover":
        return renderDiscoverUser
      case "connections":
        return renderConnection
      case "received":
        return renderReceivedRequest
      case "sent":
        return renderSentRequest
      default:
        return renderDiscoverUser
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Connections</Text>
      </View>

      <View style={[styles.linkedinTabsContainer, { backgroundColor: colors.surface }]}>
        <TouchableOpacity
          style={[styles.linkedinTab, activeTab === "discover" && styles.linkedinActiveTab]}
          onPress={() => setActiveTab("discover")}
        >
          <Text style={[styles.linkedinTabText, activeTab === "discover" && styles.linkedinActiveTabText]}>
            Discover
          </Text>
          <View style={[styles.linkedinTabBadge, { backgroundColor: colors.textSecondary }]}>
            <Text style={styles.linkedinTabBadgeText}>{allUsers.length}</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.linkedinTab, activeTab === "connections" && styles.linkedinActiveTab]}
          onPress={() => setActiveTab("connections")}
        >
          <Text style={[styles.linkedinTabText, activeTab === "connections" && styles.linkedinActiveTabText]}>
            Connected
          </Text>
          <View style={[styles.linkedinTabBadge, { backgroundColor: colors.textSecondary }]}>
            <Text style={styles.linkedinTabBadgeText}>{userConnections.length}</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.linkedinTab, activeTab === "received" && styles.linkedinActiveTab]}
          onPress={() => setActiveTab("received")}
        >
          <Text style={[styles.linkedinTabText, activeTab === "received" && styles.linkedinActiveTabText]}>
            Received
          </Text>
          <View style={[styles.linkedinTabBadge, { backgroundColor: colors.textSecondary }]}>
            <Text style={styles.linkedinTabBadgeText}>{pendingReceived.length}</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.linkedinTab, activeTab === "sent" && styles.linkedinActiveTab]}
          onPress={() => setActiveTab("sent")}
        >
          <Text style={[styles.linkedinTabText, activeTab === "sent" && styles.linkedinActiveTabText]}>Sent</Text>
          <View style={[styles.linkedinTabBadge, { backgroundColor: colors.textSecondary }]}>
            <Text style={styles.linkedinTabBadgeText}>{pendingSent.length}</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <FlatList
        data={getCurrentData()}
        keyExtractor={(item) => item._id}
        renderItem={getCurrentRenderItem()}
        contentContainerStyle={styles.linkedinListContainer}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchConnectionRequests} />}
        ListEmptyComponent={
          <View style={styles.linkedinEmptyContainer}>
            <Icon name="account-group-outline" size={64} color={colors.textSecondary} />
            <Text style={[styles.linkedinEmptyText, { color: colors.textSecondary }]}>
              {activeTab === "discover"
                ? "No users to discover"
                : activeTab === "connections"
                  ? "No connections yet"
                  : activeTab === "received"
                    ? "No pending requests"
                    : "No sent requests"}
            </Text>
            <Text style={[styles.linkedinEmptySubtext, { color: colors.textSecondary }]}>
              {activeTab === "discover"
                ? "Check back later for new users to connect with"
                : activeTab === "connections"
                  ? "Start connecting with other users"
                  : activeTab === "received"
                    ? "Connection requests will appear here"
                    : "Your sent requests will appear here"}
            </Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: Platform.OS === "android" ? 50 : 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e1e5e9",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  backButton: {
    marginRight: 16,
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  linkedinTabsContainer: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#e1e5e9",
    paddingHorizontal: 8,
  },
  linkedinTab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: "center",
    borderBottomWidth: 3,
    borderBottomColor: "transparent",
    flexDirection: "row",
    justifyContent: "center",
  },
  linkedinActiveTab: {
    borderBottomColor: "#0a66c2",
  },
  linkedinTabText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#666",
    marginRight: 6,
  },
  linkedinActiveTabText: {
    color: "#0a66c2",
    fontWeight: "700",
  },
  linkedinTabBadge: {
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    minWidth: 20,
    alignItems: "center",
  },
  linkedinTabBadgeText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "600",
  },
  linkedinListContainer: {
    padding: 16,
  },
  linkedinCard: {
    marginBottom: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: "#e1e5e9",
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  linkedinProfilePicture: {
    width: 72,
    height: 72,
    borderRadius: 36,
    marginRight: 16,
    borderWidth: 2,
    borderColor: "#0a66c2",
  },
  linkedinAvatarPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#0a66c2",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
    borderWidth: 2,
    borderColor: "#0a66c2",
  },
  linkedinAvatarText: {
    fontSize: 24,
    fontWeight: "700",
    color: "#fff",
  },
  linkedinUserDetails: {
    flex: 1,
    paddingTop: 4,
  },
  linkedinUserName: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 4,
    lineHeight: 22,
  },
  linkedinUserEmail: {
    fontSize: 14,
    marginBottom: 6,
    fontWeight: "500",
  },
  linkedinConnectionStatus: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 6,
  },
  linkedinUserBio: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400",
  },
  linkedinButtonContainer: {
    alignItems: "flex-end",
  },
  linkedinActionButtons: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "flex-end",
  },
  linkedinActionButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 24,
    minWidth: 90,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  linkedinMessageButton: {
    backgroundColor: "#0a66c2",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 24,
    gap: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  connectButton: {
    backgroundColor: "#0a66c2",
  },
  linkedinPendingButton: {
    backgroundColor: "#f3f2ef",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#666",
  },
  linkedinUserEmail: {
    marginTop: 12,
  },
  linkedinAcceptButton: {
    backgroundColor: "#0a66c2",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  linkedinRejectButton: {
    backgroundColor: "#666",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  linkedinButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  linkedinPendingText: {
    color: "#666",
    fontSize: 14,
    fontWeight: "600",
  },
  linkedinEmptyContainer: {
    alignItems: "center",
    paddingVertical: 60,
  },
  linkedinEmptyText: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 8,
  },
  linkedinEmptySubtext: {
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 32,
    lineHeight: 20,
  },
})

export default Explore
