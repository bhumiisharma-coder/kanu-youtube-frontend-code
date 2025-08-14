



"use client"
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
import { useNavigation, useRoute } from "@react-navigation/native"
import axios from "axios"
import { getCurrentUserId } from "../utils/getid"
import { useTheme } from "../context/themecontext"
import Icon from "react-native-vector-icons/MaterialCommunityIcons"

const API_URL = "https://kanu-youtube.onrender.com"

export default function ConnectionsListScreen({ route }) {
  const navigation = useNavigation()
  const { colors } = useTheme()
  const { userId: targetUserId, userName } = route?.params || {}

  const [displayUserId, setDisplayUserId] = useState("")
  const [currentUserId, setCurrentUserId] = useState("")
  const [activeTab, setActiveTab] = useState("connections")
  const [pendingReceived, setPendingReceived] = useState([])
  const [pendingSent, setPendingSent] = useState([])
  const [acceptedConnections, setAcceptedConnections] = useState([])
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  // Load user ID and set display user
  useEffect(() => {
    const loadUser = async () => {
      try {
        const id = await getCurrentUserId()
        setCurrentUserId(id)
        setDisplayUserId(targetUserId || id)
      } catch (error) {
        console.error("Error loading user ID:", error)
        Alert.alert("Error", "Failed to load user information")
      }
    }
    loadUser()
  }, [targetUserId])

  // Fetch connection data
  const fetchData = useCallback(async () => {
    if (!displayUserId) return

    try {
      setLoading(true)
      
      // Only fetch pending requests if viewing own profile
      const pendingRequests = !targetUserId ? await Promise.all([
        axios.get(`${API_URL}/api/connections/pending/${displayUserId}`),
        axios.get(`${API_URL}/api/connections/sent/${displayUserId}`)
      ]) : [{ data: { requests: [] } }, { data: { requests: [] } }]

      const acceptedRes = await axios.get(`${API_URL}/api/connections/accepted/${displayUserId}`)

      setPendingReceived(pendingRequests[0].data.requests || [])
      setPendingSent(pendingRequests[1].data.requests || [])
      setAcceptedConnections(acceptedRes.data.connections || [])
    } catch (error) {
      console.error("Error fetching connections:", error)
      Alert.alert("Error", "Failed to load connections")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [displayUserId, targetUserId])

  // Initial data load and refresh on focus
  useEffect(
    useCallback(() => {
      fetchData()
    }, [fetchData])
  )

  // Handle pull-to-refresh
  const onRefresh = useCallback(() => {
    setRefreshing(true)
    fetchData()
  }, [fetchData])

  // Handle accepting connection request
  const handleAcceptRequest = async (requestId) => {
    try {
      setLoading(true)
      await axios.put(`${API_URL}/api/connections/accept/${requestId}`, { userId: currentUserId })
      await fetchData() // Refresh the data
      Alert.alert("Success", "Connection accepted!")
    } catch (error) {
      console.error("Error accepting request:", error)
      Alert.alert("Error", "Failed to accept connection")
    } finally {
      setLoading(false)
    }
  }

  // Handle rejecting connection request
  const handleRejectRequest = async (requestId) => {
    try {
      setLoading(true)
      await axios.put(`${API_URL}/api/connections/reject/${requestId}`, { userId: currentUserId })
      await fetchData() // Refresh the data
      Alert.alert("Success", "Request rejected")
    } catch (error) {
      console.error("Error rejecting request:", error)
      Alert.alert("Error", "Failed to reject request")
    } finally {
      setLoading(false)
    }
  }

  // Handle sending message
  const handleSendMessage = async (otherUserId, otherUserName) => {
    try {
      const res = await axios.get(`${API_URL}/api/chats/find/${currentUserId}/${otherUserId}`)
      if (res.data.success && res.data.chat) {
        navigation.navigate("PrivateChatScreen", {
          chatId: res.data.chat._id,
          otherUserId,
          otherUserName
        })
      } else {
        Alert.alert("Error", "Failed to open chat")
      }
    } catch (error) {
      console.error("Error opening chat:", error)
      Alert.alert("Error", "Failed to open chat")
    }
  }

  // Render received request item
  const renderReceivedRequest = ({ item }) => (
    <View style={[styles.requestCard, { backgroundColor: colors.surface }]}>
      <View style={styles.userInfo}>
        {item.sender.profilePicture ? (
          <Image source={{ uri: item.sender.profilePicture }} style={styles.profilePicture} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>{item.sender.name?.charAt(0).toUpperCase() || "U"}</Text>
          </View>
        )}
        <View style={styles.userDetails}>
          <Text style={[styles.userName, { color: colors.text }]}>{item.sender.name || "Unknown User"}</Text>
          <Text style={[styles.requestTime, { color: colors.textSecondary }]}>
            {new Date(item.createdAt).toLocaleDateString()}
          </Text>
        </View>
      </View>
      {!targetUserId && (
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={[styles.actionButton, styles.acceptButton]}
            onPress={() => handleAcceptRequest(item._id)}
            disabled={loading}
          >
            <Text style={styles.buttonText}>Accept</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.actionButton, styles.rejectButton]}
            onPress={() => handleRejectRequest(item._id)}
            disabled={loading}
          >
            <Text style={styles.buttonText}>Reject</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  )

  // Render sent request item
  const renderSentRequest = ({ item }) => (
    <View style={[styles.requestCard, { backgroundColor: colors.surface }]}>
      <View style={styles.userInfo}>
        {item.receiver.profilePicture ? (
          <Image source={{ uri: item.receiver.profilePicture }} style={styles.profilePicture} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>{item.receiver.name?.charAt(0).toUpperCase() || "U"}</Text>
          </View>
        )}
        <View style={styles.userDetails}>
          <Text style={[styles.userName, { color: colors.text }]}>{item.receiver.name || "Unknown User"}</Text>
          <Text style={[styles.requestTime, { color: colors.textSecondary }]}>
            Sent on {new Date(item.createdAt).toLocaleDateString()}
          </Text>
        </View>
      </View>
      <View style={styles.pendingBadge}>
        <Text style={styles.pendingText}>Pending</Text>
      </View>
    </View>
  )

  // Render connection item
  const renderConnection = ({ item }) => (
    <View style={[styles.requestCard, { backgroundColor: colors.surface }]}>
      <View style={styles.userInfo}>
        {item.profilePicture ? (
          <Image source={{ uri: item.profilePicture }} style={styles.profilePicture} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>{item.name?.charAt(0).toUpperCase() || "U"}</Text>
          </View>
        )}
        <View style={styles.userDetails}>
          <Text style={[styles.userName, { color: colors.text }]}>{item.name || "Unknown User"}</Text>
          <Text style={[styles.requestTime, { color: colors.textSecondary }]}>Connected</Text>
        </View>
      </View>
      {!targetUserId && (
        <TouchableOpacity 
          style={[styles.actionButton, styles.messageButton]}
          onPress={() => handleSendMessage(item._id, item.name)}
          disabled={loading}
        >
          <Icon name="message-outline" size={20} color="#fff" />
          <Text style={styles.buttonText}>Message</Text>
        </TouchableOpacity>
      )}
    </View>
  )

  // Get data for current tab
  const getCurrentData = () => {
    switch (activeTab) {
      case "received": return pendingReceived
      case "sent": return pendingSent
      case "connections": return acceptedConnections
      default: return []
    }
  }

  // Get render function for current tab
  const getCurrentRenderItem = () => {
    switch (activeTab) {
      case "received": return renderReceivedRequest
      case "sent": return renderSentRequest
      case "connections": return renderConnection
      default: return renderReceivedRequest
    }
  }

  // Show loading indicator if initial load
  if (loading && !refreshing && getCurrentData().length === 0) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.text }]}>Loading connections...</Text>
      </View>
    )
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {targetUserId ? `${userName}'s Network` : "My Network"}
        </Text>
      </View>

      {/* Tabs */}
      <View style={[styles.tabsContainer, { backgroundColor: colors.surface }]}>
        {!targetUserId && (
          <>
            <TouchableOpacity
              style={[styles.tab, activeTab === "received" && styles.activeTab]}
              onPress={() => setActiveTab("received")}
              disabled={loading}
            >
              <Text style={[styles.tabText, activeTab === "received" && styles.activeTabText]}>
                Received ({pendingReceived.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === "sent" && styles.activeTab]}
              onPress={() => setActiveTab("sent")}
              disabled={loading}
            >
              <Text style={[styles.tabText, activeTab === "sent" && styles.activeTabText]}>
                Sent ({pendingSent.length})
              </Text>
            </TouchableOpacity>
          </>
        )}
        <TouchableOpacity
          style={[styles.tab, activeTab === "connections" && styles.activeTab]}
          onPress={() => setActiveTab("connections")}
          disabled={loading}
        >
          <Text style={[styles.tabText, activeTab === "connections" && styles.activeTabText]}>
            Connected ({acceptedConnections.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <FlatList
        data={getCurrentData()}
        keyExtractor={(item) => item._id}
        renderItem={getCurrentRenderItem()}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="account-group-outline" size={64} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {activeTab === "received" ? "No pending requests" :
               activeTab === "sent" ? "No sent requests" : "No connections yet"}
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              {activeTab === "received" ? "Connection requests will appear here" :
               activeTab === "sent" ? "Your sent requests will appear here" :
               "Start connecting with other users"}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: Platform.OS === 'android' ? 50 : 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    marginRight: 16,
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  tabsContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#007AFF',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
  },
  activeTabText: {
    fontWeight: 'bold',
  },
  listContainer: {
    padding: 16,
  },
  requestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  profilePicture: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  requestTime: {
    fontSize: 12,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  acceptButton: {
    backgroundColor: '#28a745',
  },
  rejectButton: {
    backgroundColor: '#dc3545',
  },
  messageButton: {
    backgroundColor: '#007AFF',
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  pendingBadge: {
    backgroundColor: '#ffc107',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  pendingText: {
    color: '#000',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
})