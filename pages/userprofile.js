


"use client"

import { useState, useEffect } from "react"
import {
  View,
  Text,
  FlatList,
  Image,
  StyleSheet,
  Alert,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Platform,
} from "react-native"
import axios from "axios"
import { useNavigation, useRoute } from "@react-navigation/native"
import { useTheme } from "../context/themecontext"
import Icon from "react-native-vector-icons/MaterialCommunityIcons"
import { getCurrentUserId } from "../utils/getid"

const API_URL = "https://kanu-youtube.onrender.com"

const UserProfile = () => {
  const navigation = useNavigation()
  const route = useRoute()
  const { colors } = useTheme()

  const { userId: targetUserId, userName, userProfilePicture } = route.params

  const [currentUserId, setCurrentUserId] = useState("")
  const [activeTab, setActiveTab] = useState("posts")
  const [userPosts, setUserPosts] = useState([])
  const [userCourses, setUserCourses] = useState([])
  const [userPlaylists, setUserPlaylists] = useState([])
  const [userAchievements, setUserAchievements] = useState([])
  const [userData, setUserData] = useState({})
  const [loading, setLoading] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState("none")
  const [connectionCount, setConnectionCount] = useState(0)

  useEffect(() => {
    const loadCurrentUserId = async () => {
      const id = await getCurrentUserId()
      setCurrentUserId(id)
    }
    loadCurrentUserId()
  }, [])

  useEffect(() => {
    if (currentUserId && targetUserId) {
      fetchUserProfile()
      checkConnectionStatus()
      fetchConnectionCount()
    }
  }, [currentUserId, targetUserId])

  const fetchUserProfile = async () => {
    try {
      setLoading(true)

      const userRes = await axios.get(`${API_URL}/api/users/profile/${targetUserId}`)
      if (userRes.data.success) {
        setUserData(userRes.data.user)
      }

      const [postsRes, coursesRes, playlistsRes, achievementsRes] = await Promise.all([
        axios.get(`${API_URL}/api/posts/user/${targetUserId}`),
        axios.get(`${API_URL}/api/courses/user/${targetUserId}`),
        axios.get(`${API_URL}/api/course-playlists/user/${targetUserId}`),
        axios.get(`${API_URL}/api/users/achievements/${targetUserId}`),
      ])

      setUserPosts(postsRes.data.posts || [])
      setUserCourses(coursesRes.data.courses || [])
      setUserPlaylists(playlistsRes.data.playlists || [])
      setUserAchievements(achievementsRes.data.achievements || [])
    } catch (err) {
      console.error("Error fetching user profile:", err)
      Alert.alert("Error", "Failed to load user profile")
    } finally {
      setLoading(false)
    }
  }

  const fetchConnectionCount = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/connections/accepted/${targetUserId}`)
      if (res.data.success) {
        setConnectionCount(res.data.connections.length)
      }
    } catch (err) {
      console.error("Error fetching connection count:", err)
    }
  }

  const checkConnectionStatus = async () => {
    try {
      const connectionsRes = await axios.get(`${API_URL}/api/connections/accepted/${currentUserId}`)
      const connections = connectionsRes.data.connections || []
      const isConnected = connections.some((conn) => conn._id === targetUserId)

      if (isConnected) {
        setConnectionStatus("connected")
        return
      }

      const sentRes = await axios.get(`${API_URL}/api/connections/sent/${currentUserId}`)
      const sentRequests = sentRes.data.requests || []
      const isPendingSent = sentRequests.some((req) => req.receiver._id === targetUserId)

      if (isPendingSent) {
        setConnectionStatus("pending")
        return
      }

      setConnectionStatus("none")
    } catch (err) {
      console.error("Error checking connection status:", err)
    }
  }

  const handleSendConnectionRequest = async () => {
    try {
      const res = await axios.post(`${API_URL}/api/connections/request`, {
        senderId: currentUserId,
        receiverId: targetUserId,
      })

      if (res.data.success) {
        Alert.alert("Success", "Connection request sent!")
        setConnectionStatus("pending")
      } else {
        Alert.alert("Error", res.data.message || "Failed to send connection request.")
      }
    } catch (error) {
      console.error("Error sending connection request:", error)
      Alert.alert("Error", "Failed to send connection request.")
    }
  }

  const handleSendMessage = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/chats/find/${currentUserId}/${targetUserId}`)
      if (res.data.success && res.data.chat) {
        navigation.navigate("PrivateChatScreen", {
          chatId: res.data.chat._id,
          otherUserId: targetUserId,
          otherUserName: userData.name,
        })
      } else {
        Alert.alert("Error", "Failed to open chat.")
      }
    } catch (error) {
      console.error("Error opening private chat:", error)
      Alert.alert("Error", "Failed to open private chat.")
    }
  }

  const getFilteredContent = () => {
    switch (activeTab) {
      case "posts":
        return userPosts
      case "courses":
        return userCourses
      case "playlists":
        return userPlaylists
      case "achievements":
        return userAchievements
      default:
        return userPosts
    }
  }

  const renderPost = ({ item }) => {
    return (
      <TouchableOpacity
        style={[styles.postCard, { backgroundColor: colors.surface }]}
        onPress={() => {
          if (item.videoUrl) {
            navigation.navigate("VideoPlayer", {
              videoUrl: item.videoUrl,
              postData: item,
            })
          }
        }}
        activeOpacity={0.8}
      >
        <View style={styles.postContent}>
          <Text style={[styles.postCaption, { color: colors.text }]}>{item.caption}</Text>
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={styles.postImage} />
          ) : item.videoUrl ? (
            <View style={styles.postVideoContainer}>
              <Image source={{ uri: item.videoUrl }} style={styles.postImage} />
              <View style={styles.videoOverlay}>
                <Text style={styles.videoIcon}>▶</Text>
              </View>
            </View>
          ) : null}
        </View>
        <View style={styles.postActions}>
          <View style={styles.actionItem}>
            <Icon name="heart-outline" size={20} color="#0a66c2" />
            <Text style={[styles.actionCount, { color: colors.textSecondary }]}>{item.likes?.length || 0}</Text>
          </View>
          <View style={styles.actionItem}>
            <Icon name="comment-outline" size={20} color="#0a66c2" />
            <Text style={[styles.actionCount, { color: colors.textSecondary }]}>{item.comments?.length || 0}</Text>
          </View>
        </View>
      </TouchableOpacity>
    )
  }

  const renderCourse = ({ item }) => {
    return (
      <TouchableOpacity
        style={[styles.postCard, { backgroundColor: colors.surface }]}
        onPress={() => {
          if (item.videoUrl) {
            navigation.navigate("VideoPlayer", {
              videoUrl: item.videoUrl,
              postData: item,
            })
          }
        }}
        activeOpacity={0.8}
      >
        <View style={styles.postContent}>
          <Text style={[styles.postCaption, { color: colors.text }]}>{item.title}</Text>
          {item.thumbnailUrl ? (
            <Image source={{ uri: item.thumbnailUrl }} style={styles.postImage} />
          ) : item.videoUrl ? (
            <View style={styles.postVideoContainer}>
              <Image source={{ uri: item.videoUrl }} style={styles.postImage} />
              <View style={styles.videoOverlay}>
                <Text style={styles.videoIcon}>▶</Text>
              </View>
            </View>
          ) : null}
          <Text style={[styles.courseDescription, { color: colors.textSecondary }]}>{item.description}</Text>
        </View>
      </TouchableOpacity>
    )
  }

  const renderPlaylist = ({ item }) => {
    return (
      <TouchableOpacity
        style={[styles.postCard, { backgroundColor: colors.surface }]}
        onPress={() => navigation.navigate("CoursePlaylistView", { playlistId: item._id })}
        activeOpacity={0.8}
      >
        <View style={styles.postContent}>
          <Text style={[styles.postCaption, { color: colors.text }]}>{item.name}</Text>
          {item.videos && item.videos.length > 0 && (
            <Image source={{ uri: item.videos[0].thumbnailUrl }} style={styles.postImage} />
          )}
          <Text style={[styles.courseDescription, { color: colors.textSecondary }]}>
            {item.videos?.length || 0} videos • {item.views || 0} views
          </Text>
        </View>
      </TouchableOpacity>
    )
  }

  const renderAchievement = ({ item }) => {
    return (
      <View style={[styles.postCard, { backgroundColor: colors.surface }]}>
        <View style={styles.postContent}>
          <View style={styles.achievementHeader}>
            <Icon name="trophy" size={24} color="#FFD700" />
            <Text style={[styles.postCaption, { color: colors.text, marginLeft: 10 }]}>{item.name}</Text>
          </View>
          <Text style={[styles.courseDescription, { color: colors.textSecondary }]}>{item.description}</Text>
          <Text style={[styles.achievementDate, { color: colors.textSecondary }]}>Awarded: {item.date}</Text>
        </View>
      </View>
    )
  }

  const renderContentItem = ({ item }) => {
    switch (activeTab) {
      case "posts":
        return renderPost({ item })
      case "courses":
        return renderCourse({ item })
      case "playlists":
        return renderPlaylist({ item })
      case "achievements":
        return renderAchievement({ item })
      default:
        return renderPost({ item })
    }
  }

  const getEmptyContentMessage = () => {
    switch (activeTab) {
      case "posts":
        return "No posts yet"
      case "courses":
        return "No courses yet"
      case "playlists":
        return "No playlists yet"
      case "achievements":
        return "No achievements yet"
      default:
        return "No content yet"
    }
  }

  const getEmptyContentIcon = () => {
    switch (activeTab) {
      case "posts":
        return "post-outline"
      case "courses":
        return "school-outline"
      case "playlists":
        return "playlist-music"
      case "achievements":
        return "trophy-outline"
      default:
        return "post-outline"
    }
  }

  const ProfileHeader = () => (
    <View style={[styles.profileHeader, { backgroundColor: colors.surface }]}>
      <View style={styles.topHeaderBar}>
        {/* <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerIcon}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity> */}
        {/* <Text style={[styles.headerTitle, { color: colors.text }]}>{userData.name || "Profile"}</Text> */}
        {/* <View style={styles.headerIcon} /> */}
      </View>

      <View style={styles.profileBanner}>
        <View style={styles.avatarContainer}>
          <View style={[styles.avatar, { backgroundColor: "#f8f9fa" }]}>
            {userData.profilePicture ? (
              <Image source={{ uri: userData.profilePicture }} style={styles.avatarImage} />
            ) : (
              <Text style={[styles.avatarText, { color: "#0a66c2" }]}>
                {userData.name ? userData.name.charAt(0).toUpperCase() : "U"}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.userInfo}>
          <View style={styles.nameContainer}>
            <Text style={[styles.userName, { color: colors.text }]}>{userData.name || "User"}</Text>
            {userData.isVerified && <Text style={styles.verifiedBadge}>✅</Text>}
            {userData.isPrivate && <Text style={styles.privateBadge}>🔒</Text>}
          </View>

          {userData.bio && <Text style={[styles.userBio, { color: colors.textSecondary }]}>{userData.bio}</Text>}

          <View style={styles.linkedInStats}>
            <Text style={[styles.connectionText, { color: "#0a66c2" }]}>{connectionCount} connections</Text>
          </View>

          <View style={styles.actionButtonsContainer}>
            {connectionStatus === "connected" ? (
              <>
                <TouchableOpacity style={[styles.actionButton, styles.messageButton]} onPress={handleSendMessage}>
                  <Icon name="message-outline" size={18} color="#fff" />
                  <Text style={styles.actionButtonText}>Message</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.connectButton]}
                  onPress={() =>
                    navigation.navigate("ConnectionsListScreen", {
                      userId: targetUserId,
                      userName: userData.name,
                    })
                  }
                >
                  <Icon name="account-group" size={18} color="#fff" />
                  <Text style={styles.actionButtonText}>Connections</Text>
                </TouchableOpacity>
              </>
            ) : connectionStatus === "pending" ? (
              <View style={[styles.actionButton, styles.pendingButton]}>
                <Icon name="clock-outline" size={18} color="#fff" />
                <Text style={styles.actionButtonText}>Pending</Text>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.actionButton, styles.connectButton]}
                onPress={handleSendConnectionRequest}
              >
                <Icon name="account-plus" size={18} color="#fff" />
                <Text style={styles.actionButtonText}>Connect</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      <View style={[styles.tabsContainer, { backgroundColor: colors.surface }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "posts" && styles.activeTab]}
          onPress={() => setActiveTab("posts")}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === "posts" && styles.activeTabText,
              { color: activeTab === "posts" ? "#0a66c2" : colors.textSecondary },
            ]}
          >
            Posts
          </Text>
          <View
            style={[styles.tabBadge, { backgroundColor: activeTab === "posts" ? "#0a66c2" : colors.textSecondary }]}
          >
            <Text style={styles.tabBadgeText}>{userPosts.length}</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === "courses" && styles.activeTab]}
          onPress={() => setActiveTab("courses")}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === "courses" && styles.activeTabText,
              { color: activeTab === "courses" ? "#0a66c2" : colors.textSecondary },
            ]}
          >
            Courses
          </Text>
          <View
            style={[styles.tabBadge, { backgroundColor: activeTab === "courses" ? "#0a66c2" : colors.textSecondary }]}
          >
            <Text style={styles.tabBadgeText}>{userCourses.length}</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === "playlists" && styles.activeTab]}
          onPress={() => setActiveTab("playlists")}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === "playlists" && styles.activeTabText,
              { color: activeTab === "playlists" ? "#0a66c2" : colors.textSecondary },
            ]}
          >
            Playlists
          </Text>
          <View
            style={[styles.tabBadge, { backgroundColor: activeTab === "playlists" ? "#0a66c2" : colors.textSecondary }]}
          >
            <Text style={styles.tabBadgeText}>{userPlaylists.length}</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === "achievements" && styles.activeTab]}
          onPress={() => setActiveTab("achievements")}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === "achievements" && styles.activeTabText,
              { color: activeTab === "achievements" ? "#0a66c2" : colors.textSecondary },
            ]}
          >
            Awards
          </Text>
          <View
            style={[
              styles.tabBadge,
              { backgroundColor: activeTab === "achievements" ? "#0a66c2" : colors.textSecondary },
            ]}
          >
            <Text style={styles.tabBadgeText}>{userAchievements.length}</Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  )

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={getFilteredContent()}
        keyExtractor={(item) => item._id}
        renderItem={renderContentItem}
        numColumns={1}
        ListHeaderComponent={<ProfileHeader />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            {loading ? (
              <ActivityIndicator size="large" color="#0a66c2" />
            ) : (
              <>
                <View style={styles.emptyIconContainer}>
                  <Icon name={getEmptyContentIcon()} size={64} color="#e1e5e9" />
                </View>
                <Text style={[styles.emptyText, { color: colors.text }]}>{getEmptyContentMessage()}</Text>
                <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
                  This user hasn't shared any {activeTab} yet.
                </Text>
              </>
            )}
          </View>
        }
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchUserProfile} />}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContainer: {
    paddingBottom: 20,
  },
  profileHeader: {
    paddingBottom: 0,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  topHeaderBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
   
    borderBottomWidth: 1,
    borderBottomColor: "#e1e5e9",
  },
  headerIcon: {
    padding: 8,
    width: 40,
    borderRadius: 20,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  profileBanner: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  avatarContainer: {
    alignItems: "center",
    paddingTop: 24,
    paddingBottom: 16,
  },
  avatar: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "#f8f9fa",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 4,
    borderColor: "#0a66c2",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  avatarImage: {
    width: "100%",
    height: "100%",
    borderRadius: 70,
  },
  avatarText: {
    fontSize: 56,
    fontWeight: "700",
    color: "#0a66c2",
  },
  userInfo: {
    alignItems: "center",
  },
  nameContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  userName: {
    fontSize: 32,
    fontWeight: "700",
    marginRight: 8,
    letterSpacing: -0.5,
  },
  verifiedBadge: {
    fontSize: 20,
    marginRight: 4,
  },
  privateBadge: {
    fontSize: 18,
  },
  userBio: {
    fontSize: 16,
    textAlign: "center",
    marginHorizontal: 24,
    marginBottom: 20,
    lineHeight: 24,
    fontWeight: "400",
  },
  linkedInStats: {
    marginBottom: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#f3f6f8",
    borderRadius: 20,
  },
  connectionText: {
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
    color: "#0a66c2",
  },
  actionButtonsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
    marginBottom: 20,
    flexWrap: "wrap",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 28,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  messageButton: {
    backgroundColor: "#0a66c2",
  },
  connectButton: {
    backgroundColor: "#057642",
  },
  pendingButton: {
    backgroundColor: "#666",
  },
  actionButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  tabsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    borderTopWidth: 1,
    borderTopColor: "#e1e5e9",
    paddingTop: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: "center",
    borderBottomWidth: 3,
    borderBottomColor: "transparent",
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  activeTab: {
    borderBottomColor: "#0a66c2",
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
  },
  activeTabText: {
    color: "#0a66c2",
    fontWeight: "700",
  },
  tabBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    minWidth: 24,
    alignItems: "center",
  },
  tabBadgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  postCard: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 16,
    backgroundColor: "#fff",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  postContent: {
    padding: 20,
  },
  postCaption: {
    fontSize: 17,
    lineHeight: 24,
    marginBottom: 12,
    fontWeight: "500",
  },
  courseDescription: {
    fontSize: 15,
    color: "#666",
    marginTop: 8,
    lineHeight: 22,
  },
  achievementHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  achievementDate: {
    fontSize: 13,
    color: "#666",
    marginTop: 8,
    fontStyle: "italic",
    fontWeight: "500",
  },
  postImage: {
    width: "100%",
    height: 220,
    borderRadius: 12,
    marginBottom: 12,
  },
  postVideoContainer: {
    position: "relative",
  },
  videoOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: 12,
  },
  videoIcon: {
    fontSize: 48,
    color: "#fff",
  },
  postActions: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: "#f0f2f5",
    backgroundColor: "#fafbfc",
  },
  actionItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 24,
  },
  actionCount: {
    fontSize: 15,
    marginLeft: 8,
    fontWeight: "500",
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#f8f9fa",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: "600",
    marginBottom: 12,
    textAlign: "center",
  },
  emptySubtext: {
    fontSize: 16,
    textAlign: "center",
    lineHeight: 24,
    opacity: 0.7,
  },
})

export default UserProfile
