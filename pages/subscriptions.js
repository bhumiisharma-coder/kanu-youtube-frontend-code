"use client"
import { useState, useCallback, useEffect } from "react"
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  Image,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Share
} from "react-native"
import axios from "axios"
import { useNavigation, useFocusEffect } from "@react-navigation/native"
import Icon from "react-native-vector-icons/MaterialCommunityIcons"
import { useTheme } from "../context/themecontext"
import { getCurrentUserId } from "../utils/getid"
import mongoose from 'mongoose';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = "https://kanu-youtube.onrender.com"

export default function Subscriptions() {
  const [feedData, setFeedData] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [activeCategory, setActiveCategory] = useState("All")
  const [activeTab, setActiveTab] = useState("All")
  const [currentUserId, setCurrentUserId] = useState(null)
  const [commentText, setCommentText] = useState("")
  const [expandedComments, setExpandedComments] = useState({})
  const [usersData, setUsersData] = useState({})
  const navigation = useNavigation()
  const { colors } = useTheme()

 
  const tabs = ["All", "Courses", "Playlists"]

  useEffect(() => {
    const loadUser = async () => {
      const id = await getCurrentUserId()
      setCurrentUserId(id)
    }
    loadUser()
  }, [])


 
// Handle save/unsave
 // In your frontend component


  const fetchUserData = async (userIds) => {
    try {
      const uniqueUserIds = [...new Set(userIds.filter((id) => id && !usersData[id]))]
      if (uniqueUserIds.length === 0) return

      const userPromises = uniqueUserIds.map((id) =>
        axios
          .get(`${API_URL}/api/users/profile/${id}`)
          .then((res) => ({ id, data: res.data.user }))
          .catch((err) => ({ id, data: null })),
      )

      const userResults = await Promise.all(userPromises)
      const newUsersData = {}
      userResults.forEach(({ id, data }) => {
        if (data) {
          newUsersData[id] = data
        }
      })

      setUsersData((prev) => ({ ...prev, ...newUsersData }))
    } catch (error) {
      console.error("Error fetching user data:", error)
    }
  }

  const fetchFeedData = async (search = "", category = "") => {
    try {
      setLoading(true)
      
      const params = {
        search: search,
        category: category === "All" ? "" : category,
        page: 1,
        limit: 50,
      }

      const [coursesResponse, playlistsResponse] = await Promise.all([
        axios.get(`${API_URL}/api/courses`, { params }).catch(() => ({ data: { courses: [] } })),
        axios.get(`${API_URL}/api/course-playlists/public/discover`, { params }).catch(() => ({ data: { playlists: [] } })),
      ])

      const fetchedCourses = coursesResponse.data.courses || []
      const fetchedPlaylists = playlistsResponse.data.playlists || []

      const coursesWithType = fetchedCourses.map((course) => ({
        ...course,
        type: "course",
        sortDate: new Date(course.createdAt),
      }))

      const playlistsWithType = fetchedPlaylists.map((playlist) => ({
        ...playlist,
        type: "playlist",
        sortDate: new Date(playlist.createdAt),
      }))

      const combinedFeed = [...coursesWithType, ...playlistsWithType].sort((a, b) => b.sortDate - a.sortDate)
      setFeedData(combinedFeed)

      const commentUserIds = []
      fetchedCourses.forEach((course) => {
        if (course.comments?.length > 0) {
          course.comments.forEach((comment) => {
            const commentUserId = typeof comment.userId === "object" ? comment.userId._id || comment.userId.id : comment.userId
            if (commentUserId) commentUserIds.push(commentUserId)
          })
        }
      })

      if (commentUserIds.length > 0) {
        await fetchUserData(commentUserIds)
      }
    } catch (err) {
      console.error("Error fetching feed data:", err)
      Alert.alert("Error", "Failed to load content")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useFocusEffect(
    useCallback(() => {
      fetchFeedData(searchQuery, activeCategory)
    }, [searchQuery, activeCategory]),
  )

  const onRefresh = useCallback(() => {
    setRefreshing(true)
    fetchFeedData(searchQuery, activeCategory)
  }, [searchQuery, activeCategory])

  const getFilteredData = () => {
    if (activeTab === "Courses") return feedData.filter((item) => item.type === "course")
    if (activeTab === "Playlists") return feedData.filter((item) => item.type === "playlist")
    return feedData
  }

  const getVideoThumbnail = (videoUrl) => {
    if (!videoUrl) return null
    if (videoUrl.includes("cloudinary.com")) {
      return videoUrl
        .replace("/video/upload/", "/video/upload/so_2,w_300,h_200,c_fill,q_auto/")
        .replace(/\.(mp4|mov|avi|mkv)$/, ".jpg")
    }
    return "https://via.placeholder.com/300x200/1a1a1a/ffffff?text=📹+Video"
  }

  const getPlaylistThumbnail = (playlist) => {
    if (playlist.courses?.length > 0) {
      const firstCourse = playlist.courses[0]
      if (firstCourse.courseId?.thumbnailUrl) return firstCourse.courseId.thumbnailUrl
      if (firstCourse.courseId?.videoUrl) return getVideoThumbnail(firstCourse.courseId.videoUrl)
    }
    return "https://via.placeholder.com/300x200/4CAF50/ffffff?text=📚+Playlist"
  }

  const handleLikeCourse = async (courseId) => {
    if (!currentUserId) {
      Alert.alert("Error", "Please login to like courses.")
      return
    }
    try {
      await axios.put(`${API_URL}/api/courses/like/${courseId}`, { userId: currentUserId })
      fetchFeedData(searchQuery, activeCategory)
    } catch (err) {
      console.error("Course like error:", err)
      Alert.alert("Error", "Failed to like course")
    }
  }

  const handleCommentCourse = async (courseId) => {
    if (!commentText.trim()) {
      Alert.alert("Error", "Please enter a comment.")
      return
    }
    if (!currentUserId) {
      Alert.alert("Error", "Please login to comment.")
      return
    }
    try {
      await axios.put(`${API_URL}/api/courses/comment/${courseId}`, {
        userId: currentUserId,
        text: commentText.trim(),
      })
      setCommentText("")
      fetchFeedData(searchQuery, activeCategory)
    } catch (err) {
      console.error("Course comment error:", err)
      Alert.alert("Error", "Failed to post comment")
    }
  }

  const handleViewCourse = async (courseId) => {
    try {
      await axios.put(`${API_URL}/api/courses/view/${courseId}`)
      setFeedData((prevData) =>
        prevData.map((item) =>
          item._id === courseId && item.type === "course" ? { ...item, views: (item.views || 0) + 1 } : item,
        ),
      )
    } catch (err) {
      console.error("Course view increment error:", err)
    }
  }

  const getCommentUserInfo = (comment) => {
    if (typeof comment.userId === "object" && comment.userId?.name) {
      return {
        name: comment.userId.name || comment.userId.email || "User",
        avatar: (comment.userId.name || comment.userId.email || "U").charAt(0).toUpperCase(),
      }
    }
    const userIdString = typeof comment.userId === "object" ? comment.userId._id || comment.userId.id : comment.userId
    if (userIdString && usersData[userIdString]) {
      const userData = usersData[userIdString]
      return {
        name: userData.name || userData.email || "User",
        avatar: (userData.name || userData.email || "U").charAt(0).toUpperCase(),
      }
    }
    return { name: "User", avatar: "U" }
  }

  const toggleExpandComments = (courseId) => {
    setExpandedComments((prev) => ({
      ...prev,
      [courseId]: !prev[courseId],
    }))
  }


  
    const handleShare = async (post) => {
    try {
      const result = await Share.share({
        message: `Check out this post: ${post.caption || 'Amazing content!'}`,
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to share post');
    }
  };


  

  const handlePlaylistPress = (playlist) => {
    if (!playlist._id) {
      Alert.alert("Error", "Playlist ID is missing")
      return
    }
    navigation.navigate("CoursePlaylistView", { playlistId: playlist._id })
  }

  const renderPlaylistItem = (item) => {
    const handleProfilePress = () => {
      if (item.createdBy) {
        const userId = typeof item.createdBy === "object" ? item.createdBy._id : item.createdBy
        navigation.navigate("UserProfile", {
          userId: userId,
          userName: item.createdBy?.name || "Playlist Creator"
        })
      }
    }

    return (
      <View style={[styles.courseCard, { backgroundColor: colors.surface }]}>
        <TouchableOpacity 
          style={styles.courseHeader}
          onPress={handleProfilePress}
          activeOpacity={0.7}
        >
          <View style={styles.courseUserAvatar}>
            {item.createdBy?.profilePicture ? (
              <Image source={{ uri: item.createdBy.profilePicture }} style={styles.courseAvatarImage} />
            ) : (
              <Text style={[styles.courseAvatarText, { color: "#000" }]}>
                {item.createdBy?.name ? item.createdBy.name.charAt(0).toUpperCase() : "U"}
              </Text>
            )}
          </View>
          <View style={styles.courseUserInfo}>
            <Text style={[styles.courseInstructorName, { color: colors.text }]}>
              {item.createdBy?.name || "Unknown Creator"}
            </Text>
            <Text style={[styles.courseTime, { color: colors.textSecondary }]}>
              {item.createdAt ? new Date(item.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "N/A"}
            </Text>
          </View>
          <View style={styles.playlistBadge}>
            <Icon name="playlist-music" size={16} color="#4CAF50" />
            <Text style={styles.playlistBadgeText}>PLAYLIST</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => handlePlaylistPress(item)}
          activeOpacity={0.9}
        >
          <View style={styles.courseContent}>
            <Text style={[styles.courseTitle, { color: colors.text }]}>{item.name}</Text>
            <View style={styles.playlistThumbnailContainer}>
              <Image source={{ uri: getPlaylistThumbnail(item) }} style={styles.courseThumbnail} />
              <View style={styles.playlistOverlay}>
                <View style={styles.playlistInfo}>
                  <Icon name="playlist-music" size={20} color="#fff" />
                  <Text style={styles.playlistCourseCount}>{item.courses?.length || 0} courses</Text>
                </View>
              </View>
            </View>
            {item.description && (
              <Text style={[styles.courseDescription, { color: colors.textSecondary }]}>{item.description}</Text>
            )}
            <View style={styles.courseDetailsRow}>
              <Text style={[styles.courseDetail, { color: colors.textSecondary }]}>
                📚 {item.courses?.length || 0} courses
              </Text>
              <Text style={[styles.courseDetail, { color: colors.textSecondary }]}>👁️ {item.views || 0} views</Text>
              <Text style={[styles.courseDetail, { color: colors.textSecondary }]}>
                {item.isPrivate ? "🔒 Private" : "🌐 Public"}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        <View style={styles.courseActions}>
          <TouchableOpacity style={styles.actionItem}>
            <Icon name="playlist-music" size={18} color="#4CAF50" />
            <Text style={[styles.actionCount, { color: colors.textSecondary }]}>
              {item.courses?.length || 0} courses
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionItem}>
            <Icon name="eye-outline" size={18} color="#666" />
            <Text style={[styles.actionCount, { color: colors.textSecondary }]}>{item.views || 0}</Text>
          </TouchableOpacity>
           <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => handleShare(item)}
          >
            <Icon name="share-outline" size={20} color="#666" />
            <Text style={styles.actionCount}>Share</Text>
          </TouchableOpacity>

        </View>
      </View>
    )
  }

  const renderCourseItem = (item) => {
  
    const isLiked = Array.isArray(item.likes) && item.likes.some((like) => {
      
      const likeId = typeof like === "object" ? like._id : like
      return likeId === currentUserId
    })

    const handleProfilePress = () => {
      if (item.createdBy) {
        const userId = typeof item.createdBy === "object" ? item.createdBy._id : item.createdBy
        navigation.navigate("UserProfile", { 
          userId: userId,
          userName: item.instructorName || item.createdBy?.name || "User"
        })
      }
    }

    const postDataForVideoPlayer = {
      _id: item._id,
      caption: item.title,
      title: item.title,
      description: item.description,
      videoUrl: item.videoUrl,
      thumbnailUrl: item.thumbnailUrl,
      createdBy: item.createdBy,
      instructorName: item.instructorName,
      category: item.category,
      price: item.price,
      duration: item.duration,
      likes: item.likes || [],
      comments: item.comments || [],
      views: item.views || 0,
      createdAt: item.createdAt,
      userId: item.createdBy,
    }

    return (
      <View style={[styles.courseCard, { backgroundColor: colors.surface }]}>
        <TouchableOpacity 
          style={styles.courseHeader}
          onPress={handleProfilePress}
          activeOpacity={0.7}
        >
          <View style={styles.courseUserAvatar}>
            {item.createdBy?.profilePicture ? (
              <Image source={{ uri: item.createdBy.profilePicture }} style={styles.courseAvatarImage} />
            ) : (
              <Text style={[styles.courseAvatarText, { color: "#000" }]}>
                {item.createdBy?.name ? item.createdBy.name.charAt(0).toUpperCase() : "U"}
              </Text>
            )}
          </View>
          <View style={styles.courseUserInfo}>
            <Text style={[styles.courseInstructorName, { color: colors.text }]}>
              {item.instructorName || item.createdBy?.name || "Unknown Instructor"}
            </Text>
            <Text style={[styles.courseTime, { color: colors.textSecondary }]}>
              {item.createdAt ? new Date(item.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "N/A"}
            </Text>
          </View>
          <View style={[styles.playlistBadge, { backgroundColor: "#2196F3" }]}>
            <Icon name="play-circle" size={16} color="#fff" />
            <Text style={[styles.playlistBadgeText, { color: "#fff" }]}>COURSE</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            handleViewCourse(item._id)
            navigation.navigate("VideoPlayer", {
              videoUrl: item.videoUrl,
              postData: postDataForVideoPlayer,
            })
          }}
          activeOpacity={0.9}
        >
          <View style={styles.courseContent}>
            <Text style={[styles.courseTitle, { color: colors.text }]}>{item.title}</Text>
            {item.thumbnailUrl ? (
              <Image source={{ uri: item.thumbnailUrl }} style={styles.courseThumbnail} />
            ) : item.videoUrl ? (
              <View style={styles.courseVideoContainer}>
                <Image source={{ uri: getVideoThumbnail(item.videoUrl) }} style={styles.courseThumbnail} />
                <View style={styles.videoOverlay}>
                  <Text style={styles.videoIcon}>▶</Text>
                </View>
              </View>
            ) : null}
            <Text style={[styles.courseDescription, { color: colors.textSecondary }]}>{item.description}</Text>
            <View style={styles.courseDetailsRow}>
              {item.category && (
                <Text style={[styles.courseDetail, { color: colors.textSecondary }]}>Category: {item.category}</Text>
              )}
              {item.price > 0 && (
                <Text style={[styles.courseDetail, { color: colors.textSecondary }]}>Price: ${item.price}</Text>
              )}
              {item.duration && (
                <Text style={[styles.courseDetail, { color: colors.textSecondary }]}>Duration: {item.duration}</Text>
              )}
            </View>
          </View>
        </TouchableOpacity>

        {/* <View style={styles.courseActions}>
          <TouchableOpacity style={styles.actionItem} onPress={() => handleLikeCourse(item._id)}>
            <Icon name={isLiked ? "heart" : "heart-outline"} size={18} color={isLiked ? "#e50914" : "#666"} />
            <Text style={[styles.actionCount, { color: colors.textSecondary }]}>{item.likes?.length || 0}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionItem}>
            <Icon name="comment-outline" size={18} color="#666" />
            <Text style={[styles.actionCount, { color: colors.textSecondary }]}>{item.comments?.length || 0}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionItem}>
            <Icon name="eye-outline" size={18} color="#666" />
            <Text style={[styles.actionCount, { color: colors.textSecondary }]}>{item.views || 0}</Text>
          </TouchableOpacity>

    


        </View> */}

        <View style={styles.courseActions}>
  {/* Like Button */}
  <TouchableOpacity style={styles.actionItem} onPress={() => handleLikeCourse(item._id)}>
    <Icon name={isLiked ? "heart" : "heart-outline"} size={18} color={isLiked ? "#e50914" : "#666"} />
    <Text style={[styles.actionCount, { color: colors.textSecondary }]}>{item.likes?.length || 0}</Text>
  </TouchableOpacity>

  {/* Comment Button */}
  <TouchableOpacity style={styles.actionItem}>
    <Icon name="comment-outline" size={18} color="#666" />
    <Text style={[styles.actionCount, { color: colors.textSecondary }]}>{item.comments?.length || 0}</Text>
  </TouchableOpacity>

  {/* Views */}
  <TouchableOpacity style={styles.actionItem}>
    <Icon name="eye-outline" size={18} color="#666" />
    <Text style={[styles.actionCount, { color: colors.textSecondary }]}>{item.views || 0}</Text>
  </TouchableOpacity>

  {/* Save Button - Integrated */}
  {/* <TouchableOpacity 
    style={styles.actionItem} 
    onPress={() => handleSaveCourse(item._id)}
    disabled={saving}
  >
    <Icon 
      name={savedVideos.includes(item._id) ? "bookmark" : "bookmark-outline"} 
      size={18} 
      color={savedVideos.includes(item._id) ? colors.primary : "#666"} 
    />
    <Text style={[styles.actionCount, { color: colors.textSecondary }]}>
      {saving ? "..." : (savedVideos.includes(item._id) ? "Saved" : "Save")}
    </Text>
  </TouchableOpacity> */}
</View>

        <View style={styles.commentSection}>
          <TextInput
            placeholder="Add a comment..."
            value={commentText}
            onChangeText={setCommentText}
            style={[styles.commentInput, { backgroundColor: colors.background, color: colors.text }]}
            placeholderTextColor={colors.textSecondary}
          />
          <TouchableOpacity
            style={[styles.commentButton, !commentText.trim() && styles.commentButtonDisabled]}
            onPress={() => handleCommentCourse(item._id)}
            disabled={!commentText.trim()}
          >
            <Text style={styles.commentButtonText}>Post</Text>
          </TouchableOpacity>
        </View>

        {item.comments?.length > 0 && (
          <View style={styles.commentsContainer}>
            {(expandedComments[item._id] ? item.comments : item.comments.slice(0, 2)).map((cmt, index) => {
              const userInfo = getCommentUserInfo(cmt)
              return (
                <View key={index} style={styles.commentItem}>
                  <View style={styles.commentUserAvatar}>
                    <Text style={styles.commentUserAvatarText}>{userInfo.avatar}</Text>
                  </View>
                  <View style={styles.commentContent}>
                    <Text style={[styles.commentText, { color: colors.text }]}>
                      <Text style={[styles.commentUser, { color: colors.text }]}>{userInfo.name}</Text> {String(cmt.text)}
                    </Text>
                  </View>
                </View>
              )
            })}
            {item.comments.length > 2 && (
              <TouchableOpacity style={styles.viewMoreComments} onPress={() => toggleExpandComments(item._id)}>
                <Text style={[styles.moreComments, { color: colors.primary }]}>
                  {expandedComments[item._id] ? "Show less comments" : `View all ${item.comments.length} comments`}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    )
  }

  const renderFeedItem = ({ item }) => {
    return item.type === "playlist" ? renderPlaylistItem(item) : renderCourseItem(item)
  }

  if (loading && !refreshing) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading content...</Text>
      </View>
    )
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerIcon}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Courses & Playlists</Text>
        <View style={styles.headerIconPlaceholder} />
      </View>

      <View style={[styles.searchBarContainer, { backgroundColor: colors.surface }]}>
        <Icon name="magnify" size={20} color={colors.textSecondary} style={styles.searchIcon} />
        <TextInput
          placeholder="Search courses & playlists..."
          placeholderTextColor={colors.textSecondary}
          style={[styles.searchInput, { color: colors.text }]}
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={() => fetchFeedData(searchQuery, activeCategory)}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.tabsContainer, { backgroundColor: colors.surface }]}
        contentContainerStyle={styles.tabsContent}
      >
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[
              styles.tab,
              { backgroundColor: colors.background },
              activeTab === tab && { backgroundColor: "#007AFF" },
            ]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && { color: "#fff" }]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>


      <FlatList
        data={getFilteredData()}
        keyExtractor={(item) => `${item.type}-${item._id}`}
        renderItem={renderFeedItem}
        contentContainerStyle={styles.listContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          !loading && (
            <View style={styles.emptyContainer}>
              <Icon name="playlist-music-outline" size={64} color={colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No content found</Text>
              <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
                {activeTab === "Playlists"
                  ? "No public playlists available. Create one to get started!"
                  : "Try a different search or category."}
              </Text>
              <TouchableOpacity style={styles.refreshButton} onPress={() => fetchFeedData(searchQuery, activeCategory)}>
                <Text style={styles.refreshButtonText}>Refresh</Text>
              </TouchableOpacity>
            </View>
          )
        }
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
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    
    paddingHorizontal: 16,
        paddingVertical: 12,
        paddingTop: Platform.OS === "android" ? 50 : 12,
        borderBottomWidth: 1,
        borderBottomColor: "#e1e5e9",
  },
  headerIcon: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
    flex: 1,
     marginLeft: 16,
 
  },
  headerIconPlaceholder: {
    width: 24,
    height: 24,
    padding: 4,
  },
    backButton: {
    marginRight: 16,
    padding: 4,
  },
  searchBarContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    marginHorizontal: 10,
    marginVertical: 10,
    paddingHorizontal: 15,
    height: 45,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 0,
  },
  tabsContainer: {
    marginVertical: 5,
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  tabsContent: {
    paddingHorizontal: 10,
  },
  tab: {
    paddingHorizontal: 20,
    paddingTop: 5,
    paddingBottom: 5,
    borderRadius: 25,
    marginRight: 10,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    height:30,
    marginBottom: 15,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
  },
  categoryTabsContainer: {
    marginVertical: 5,
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  categoryTabsContent: {
    paddingHorizontal: 10,
  },
  categoryTab: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  categoryTabText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#666",
  },
  listContainer: {
    paddingBottom: 20,
  },
  courseCard: {
    marginHorizontal: 10,
    marginVertical: 8,
    borderRadius: 12,
    overflow: "hidden",
  },
  courseHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    paddingBottom: 10,
  },
  courseUserAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E0F2F1",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    overflow: "hidden",
  },
  courseAvatarImage: {
    width: "100%",
    height: "100%",
    borderRadius: 20,
  },
  courseAvatarText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000",
  },
  courseUserInfo: {
    flex: 1,
  },
  courseInstructorName: {
    fontSize: 16,
    fontWeight: "600",
  },
  courseTime: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  playlistBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#4CAF50",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  playlistBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#fff",
  },
  courseContent: {
    paddingHorizontal: 15,
    paddingBottom: 15,
  },
  courseTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
  },
  courseThumbnail: {
    width: "100%",
    height: 180,
    borderRadius: 8,
    marginBottom: 10,
    resizeMode: "cover",
  },
  courseVideoContainer: {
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
    backgroundColor: "rgba(0,0,0,0.4)",
    borderRadius: 8,
  },
  videoIcon: {
    fontSize: 40,
    color: "#fff",
  },
  playlistThumbnailContainer: {
    position: "relative",
  },
  playlistOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(0,0,0,0.7)",
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    padding: 12,
  },
  playlistInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  playlistCourseCount: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  courseDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  courseDetailsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: 5,
  },
  courseDetail: {
    fontSize: 13,
    color: "#666",
    marginRight: 10,
    marginBottom: 5,
  },
  courseActions: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  actionItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 20,
  },
  actionCount: {
    fontSize: 14,
    marginLeft: 6,
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 50,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "500",
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 8,
    textAlign: "center",
    paddingHorizontal: 20,
  },
  refreshButton: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 16,
  },
  refreshButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  commentSection: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 12,
    backgroundColor: "#f8f8f8",
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  commentInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    backgroundColor: "#fff",
    marginRight: 8,
    fontSize: 14,
  },
  commentButton: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  commentButtonDisabled: {
    backgroundColor: "#ccc",
  },
  commentButtonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 14,
  },
  commentsContainer: {
    paddingHorizontal: 15,
    paddingBottom: 15,
    backgroundColor: "#fff",
  },
  commentItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  commentUserAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#007AFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  commentUserAvatarText: {
    fontSize: 10,
    color: "#fff",
    fontWeight: "600",
  },
  commentContent: {
    flex: 1,
  },
  commentText: {
    fontSize: 14,
    color: "#333",
    lineHeight: 18,
  },
  commentUser: {
    fontWeight: "600",
    color: "#000",
  },
  viewMoreComments: {
    marginTop: 4,
    paddingVertical: 4,
  },
  moreComments: {
    color: "#666",
    fontSize: 12,
  },
})