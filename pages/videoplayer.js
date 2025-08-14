"use client"
import { useState, useEffect } from "react"
import { View, StyleSheet, Text, TouchableOpacity, Alert, ScrollView, TextInput, Dimensions, Share } from "react-native"
import { WebView } from "react-native-webview"
import AsyncStorage from "@react-native-async-storage/async-storage"
import axios from "axios"
import { Linking } from "react-native"

const { width: screenWidth } = Dimensions.get("window")
const videoHeight = (screenWidth * 9) / 16 // 16:9 ratio

// ✅ FIXED: Use consistent API URL
const API_URL = "https://kanu-youtube.onrender.com"

const VideoPlayer = ({ route, navigation }) => {
  const { videoUrl, postData } = route.params
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [currentUserId, setCurrentUserId] = useState("")
  const [currentUserName, setCurrentUserName] = useState("")
  const [isFollowing, setIsFollowing] = useState(false)
  const [followersCount, setFollowersCount] = useState(0)
  const [postCreator, setPostCreator] = useState(null)
  const [followLoading, setFollowLoading] = useState(false)
  const [likes, setLikes] = useState(postData?.likes?.length || 0)
  const [hasLiked, setHasLiked] = useState(false)
  const [comments, setComments] = useState(postData?.comments || [])
  const [commentText, setCommentText] = useState("")
  const [isSaved, setIsSaved] = useState(false)
  const [saveLoading, setSaveLoading] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [expandedComments, setExpandedComments] = useState(false)
  const [usersData, setUsersData] = useState({})

  // ✅ FIXED: Determine content type (course vs post)
  const isCourse = postData?.type === "course" || postData?.title || postData?.instructorName
  const contentId = postData._id
  const creatorId = postData?.userId
    ? typeof postData.userId === "object"
      ? postData.userId._id
      : postData.userId
    : postData?.createdBy?._id || postData?.createdBy

  console.log("🎬 VideoPlayer initialized:", {
    isCourse: isCourse,
    contentId,
    creatorId,
    postData: postData,
  })

  // ✅ ENHANCED: Token validation with better debugging
  const validateToken = async () => {
    try {
      const token = await AsyncStorage.getItem("token") // ✅ Consistent key name
      const userId = await AsyncStorage.getItem("userId")
      
      console.log("🔍 Token validation:", {
        tokenExists: !!token,
        userIdExists: !!userId,
        tokenLength: token?.length,
        userId: userId
      })

      if (!token || !userId) {
        console.log("❌ Missing token or userId in AsyncStorage")
        return false
      }

      // Test token validity with a simple API call
      const response = await axios.get(`${API_URL}/api/users/profile/${userId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        timeout: 5000,
      })

      if (response.data.success) {
        console.log("✅ Token is valid")
        return true
      } else {
        console.log("❌ Token validation failed - invalid response")
        return false
      }
    } catch (error) {
      console.error("❌ Token validation error:", error.response?.data || error.message)
      
      // If token is expired or invalid, clear storage
      if (error.response?.status === 401) {
        console.log("🧹 Clearing invalid token from storage")
        await AsyncStorage.multiRemove(["token", "userId", "userName", "userEmail"])
        Alert.alert("Session Expired", "Please login again to continue.")
      }
      
      return false
    }
  }

  // ✅ ENHANCED: Save course function with better error handling
  const handleSaveCourse = async () => {
    try {
      setSaveLoading(true)

      // Check if user is logged in first
      const userId = await AsyncStorage.getItem("userId")
      const token = await AsyncStorage.getItem("token") // ✅ Consistent key name

      console.log("💾 Save course attempt:", {
        userId: userId,
        tokenExists: !!token,
        courseId: postData._id
      })

      if (!userId || !token) {
        Alert.alert("Authentication Required", "Please login to save courses.")
        return
      }

      // Validate token first
      const isTokenValid = await validateToken()
      if (!isTokenValid) {
        Alert.alert("Authentication Error", "Please login again to save courses.")
        return
      }

      console.log("💾 Attempting to save course:", {
        courseId: postData._id,
        userId: userId,
        tokenExists: !!token
      })

      const response = await axios.put(
        `${API_URL}/api/users/save-course/${postData._id}`,
        {}, // Empty body since we're using route params and token
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          timeout: 10000, // 10 second timeout
        }
      )

      console.log("✅ Save course response:", response.data)

      setIsSaved(response.data.isSaved)
      Alert.alert("Success", response.data.message)

    } catch (error) {
      console.error("❌ Save course error:", error)
      
      if (error.response) {
        // Server responded with error
        const errorMessage = error.response.data?.message || "Failed to save course"
        console.error("❌ Server error:", error.response.data)
        
        if (error.response.status === 401) {
          Alert.alert("Authentication Error", "Please login again to save courses.")
          // Clear invalid token
          await AsyncStorage.multiRemove(["token", "userId", "userName", "userEmail"])
        } else {
          Alert.alert("Error", errorMessage)
        }
      } else if (error.request) {
        // Network error
        console.error("❌ Network error:", error.request)
        Alert.alert("Network Error", "Please check your internet connection and try again.")
      } else {
        // Other error
        console.error("❌ Unexpected error:", error.message)
        Alert.alert("Error", "An unexpected error occurred. Please try again.")
      }
    } finally {
      setSaveLoading(false)
    }
  }

  // ✅ ENHANCED: Check saved status
  useEffect(() => {
    const checkSavedStatus = async () => {
      try {
        const token = await AsyncStorage.getItem("token") // ✅ Consistent key name
        const userId = await AsyncStorage.getItem("userId")

        console.log("🔍 Checking saved status:", {
          courseId: postData?._id,
          userId: userId,
          tokenExists: !!token
        })

        if (userId && postData?._id && token) {
          // Validate token first
          const isTokenValid = await validateToken()
          if (!isTokenValid) {
            console.log("❌ Invalid token, skipping saved status check")
            return
          }

          const response = await axios.get(
            `${API_URL}/api/users/check-saved/${postData._id}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
              timeout: 5000, // 5 second timeout
            }
          )

          console.log("✅ Saved status response:", response.data)
          setIsSaved(response.data.isSaved)
        }
      } catch (error) {
        console.error("❌ Error checking saved status:", error)
        
        if (error.response?.status === 401) {
          console.log("❌ Unauthorized - clearing token")
          await AsyncStorage.multiRemove(["token", "userId", "userName", "userEmail"])
        }
      }
    }

    checkSavedStatus()
  }, [postData?._id])

  // ✅ Function to fetch user data for comments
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

  // ✅ Helper function to get user info for comments
  const getCommentUserInfo = (comment) => {
    if (typeof comment.userId === "object" && comment.userId && comment.userId.name) {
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

    if (userIdString === currentUserId && currentUserName) {
      return {
        name: currentUserName,
        avatar: currentUserName.charAt(0).toUpperCase(),
      }
    }

    return {
      name: "User",
      avatar: "U",
    }
  }

  const toggleExpandComments = () => {
    setExpandedComments(!expandedComments)
  }

  // ✅ FIXED: Check if user has liked the content
  useEffect(() => {
    if (currentUserId && postData?.likes) {
      const userHasLiked =
        Array.isArray(postData.likes) &&
        postData.likes.some((like) => {
          const likeId = typeof like === "object" ? like._id : like
          return likeId === currentUserId
        })
      setHasLiked(userHasLiked)
      console.log("👍 User has liked:", userHasLiked)
    }
  }, [currentUserId, postData?.likes])

  const handleDownload = async () => {
    try {
      setIsDownloading(true)
      console.log("Opening video URL:", videoUrl)
      if (!videoUrl || videoUrl === "") {
        Alert.alert("Error", "Video URL not found")
        return
      }

      const supported = await Linking.canOpenURL(videoUrl)
      if (supported) {
        await Linking.openURL(videoUrl)
        Alert.alert("Success", "Video opened in browser for download")
      } else {
        Alert.alert("Error", "Cannot open this video URL")
      }
    } catch (error) {
      console.error("Download error:", error)
      Alert.alert("Error", "Failed to open video")
    } finally {
      setIsDownloading(false)
    }
  }

  const handleShare = async () => {
    try {
      const result = await Share.share({
        message: `${postData?.caption || postData?.title || "Check out this amazing video!"}\n\n${videoUrl}`,
        url: videoUrl,
        title: postData?.caption || postData?.title || "Amazing Video",
      })
      if (result.action === Share.sharedAction) {
        console.log("Video shared successfully!")
      }
    } catch (error) {
      console.error("Share error:", error)
      Alert.alert("Error", "Failed to share video")
    }
  }

  useEffect(() => {
    const initializeData = async () => {
      try {
        const userId = await AsyncStorage.getItem("userId")
        const userName = await AsyncStorage.getItem("userName")
        setCurrentUserId(userId)
        setCurrentUserName(userName)
        console.log("🔧 Initializing with:", { userId, userName, creatorId })

        if (creatorId && userId && creatorId !== userId) {
          const creatorRes = await axios.get(`${API_URL}/api/users/profile/${creatorId}`)
          if (creatorRes.data.success) {
            setPostCreator(creatorRes.data.user)
            setFollowersCount(creatorRes.data.user.followersCount || 0)
          }

          const followRes = await axios.get(`${API_URL}/api/users/check-follow/${creatorId}/${userId}`)
          if (followRes.data.success) {
            setIsFollowing(followRes.data.isFollowing)
            setFollowersCount(followRes.data.followersCount)
          }
        }

        // ✅ Fetch user data for existing comments
        if (comments && comments.length > 0) {
          const commentUserIds = comments
            .map((comment) => {
              const commentUserId =
                typeof comment.userId === "object" ? comment.userId._id || comment.userId.id : comment.userId
              return commentUserId
            })
            .filter(Boolean)
          if (commentUserIds.length > 0) {
            await fetchUserData(commentUserIds)
          }
        }
      } catch (error) {
        console.error("❌ Initialize error:", error)
      }
    }

    initializeData()
  }, [creatorId])

  const handleFollow = async () => {
    if (!currentUserId || !creatorId) {
      Alert.alert("Error", "Please login to follow users")
      return
    }
    if (currentUserId === creatorId) {
      Alert.alert("Error", "You cannot follow yourself")
      return
    }

    try {
      setFollowLoading(true)
      const response = await axios.put(`${API_URL}/api/users/follow/${creatorId}`, {
        currentUserId,
      })
      if (response.data.success) {
        setIsFollowing(response.data.isFollowing)
        setFollowersCount(response.data.followersCount)
        Alert.alert("Success", response.data.message || (response.data.isFollowing ? "Followed!" : "Unfollowed!"))
      }
    } catch (error) {
      console.error("❌ Follow error:", error)
      Alert.alert("Error", error.response?.data?.message || "Failed to follow/unfollow user")
    } finally {
      setFollowLoading(false)
    }
  }

  // ✅ FIXED: Like function with proper API endpoints
  const handleLike = async () => {
    try {
      if (!currentUserId) {
        Alert.alert("Error", "Please login to like the content")
        return
      }

      console.log("👍 Attempting to like:", { isCourse, contentId, currentUserId })
      let response
      if (isCourse) {
        // ✅ Use courses API for courses
        response = await axios.put(`${API_URL}/api/courses/like/${contentId}`, {
          userId: currentUserId,
        })
      } else {
        // ✅ Use posts API for posts
        response = await axios.put(`${API_URL}/api/posts/like/${contentId}`, {
          userId: currentUserId,
        })
      }

      console.log("✅ Like response:", response.data)
      // ✅ Update local state
      setLikes((prev) => prev + (hasLiked ? -1 : 1))
      setHasLiked(!hasLiked)
      Alert.alert("Success", hasLiked ? "Unliked!" : "Liked!")
    } catch (err) {
      console.error("❌ Like error:", err)
      console.error("❌ Like error response:", err.response?.data)
      Alert.alert("Error", err.response?.data?.message || "Failed to like content")
    }
  }

  // ✅ FIXED: Comment function with proper API endpoints
  const handleComment = async () => {
    if (!commentText.trim()) {
      Alert.alert("Error", "Please enter a comment")
      return
    }
    if (!currentUserId) {
      Alert.alert("Error", "Please login to comment")
      return
    }

    try {
      console.log("💬 Posting comment:", { isCourse, contentId, userId: currentUserId, text: commentText })
      let response
      if (isCourse) {
        // ✅ Use courses API for courses
        response = await axios.put(`${API_URL}/api/courses/comment/${contentId}`, {
          userId: currentUserId,
          text: commentText,
        })
      } else {
        // ✅ Use posts API for posts
        response = await axios.put(`${API_URL}/api/posts/comment/${contentId}`, {
          userId: currentUserId,
          text: commentText,
        })
      }

      console.log("✅ Comment response:", response.data)

      // ✅ Fetch updated content data to get latest comments
      let updatedContent
      if (isCourse) {
        const updatedCoursesRes = await axios.get(`${API_URL}/api/courses`)
        updatedContent = updatedCoursesRes.data.courses.find((course) => course._id === contentId)
      } else {
        const updatedPostsRes = await axios.get(`${API_URL}/api/posts/`)
        updatedContent = updatedPostsRes.data.posts.find((post) => post._id === contentId)
      }

      if (updatedContent) {
        setComments(updatedContent.comments || [])
        console.log("✅ Updated comments:", updatedContent.comments)

        // ✅ Fetch user data for new comments
        const commentUserIds = updatedContent.comments
          .map((comment) => {
            const commentUserId =
              typeof comment.userId === "object" ? comment.userId._id || comment.userId.id : comment.userId
            return commentUserId
          })
          .filter(Boolean)
        if (commentUserIds.length > 0) {
          await fetchUserData(commentUserIds)
        }
      }

      setCommentText("")
      Alert.alert("Success", "Comment posted successfully!")
    } catch (err) {
      console.error("❌ Comment error:", err)
      console.error("❌ Comment error response:", err.response?.data)
      Alert.alert("Error", err.response?.data?.message || "Failed to comment")
    }
  }

  const handleError = (syntheticEvent) => {
    const { nativeEvent } = syntheticEvent
    console.error("WebView error: ", nativeEvent)
    setError(true)
    setLoading(false)
  }

  const handleLoad = () => {
    setLoading(false)
    setError(false)
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Failed to load video</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => {
            setError(false)
            setLoading(true)
          }}
        >
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.videoContainer}>
        {loading && (
          <View style={styles.loadingOverlay}>
            <Text style={styles.loadingText}>Loading video...</Text>
          </View>
        )}
        <WebView
          style={styles.webview}
          javaScriptEnabled
          domStorageEnabled
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          onLoad={handleLoad}
          onError={handleError}
          source={{
            html: `
              <!DOCTYPE html>
              <html>
                <head>
                  <meta name="viewport" content="width=device-width, initial-scale=1.0">
                  <style>
                    body { margin: 0; padding: 0; background: black; display: flex; justify-content: center; align-items: center; height: 100vh; }
                    video { width: 100%; height: 100%; object-fit: contain; }
                  </style>
                </head>
                <body>
                  <video controls autoplay playsinline crossorigin="anonymous">
                    <source src="${videoUrl}" type="video/mp4">
                    Your browser does not support the video tag.
                  </video>
                </body>
              </html>
            `,
          }}
        />
      </View>

      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.videoInfoSection}>
          {(postData?.caption || postData?.title) && (
            <Text style={styles.videoTitle}>{postData.caption || postData.title}</Text>
          )}

          <View style={styles.videoStatsRow}>
            <Text style={styles.videoStats}>
              {postData?.views || 0} views • {new Date(postData?.createdAt).toLocaleDateString()}
            </Text>
          </View>

          <View style={styles.actionButtonsRow}>
            <TouchableOpacity style={styles.actionButton} onPress={handleLike}>
              <Text style={[styles.actionButtonIcon, { color: hasLiked ? "#e50914" : "#666" }]}>
                {hasLiked ? "❤️" : "🤍"}
              </Text>
              <Text style={styles.actionButtonText}>{likes}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton}>
              <Text style={styles.actionButtonIcon}>💬</Text>
              <Text style={styles.actionButtonText}>{comments.length}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, saveLoading && { opacity: 0.5 }]}
              onPress={handleSaveCourse}
              disabled={saveLoading}
            >
              <Text style={[styles.actionButtonIcon, { color: isSaved ? "#e50914" : "#666" }]}>
                {isSaved ? "⭐" : "☆"}
              </Text>
              <Text style={styles.actionButtonText}>
                {saveLoading ? "..." : isSaved ? "Saved" : "Save"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, isDownloading && { opacity: 0.5 }]}
              onPress={handleDownload}
              disabled={isDownloading}
            >
              <Text style={styles.actionButtonIcon}>⬇️</Text>
              <Text style={styles.actionButtonText}>{isDownloading ? "Opening..." : "Download"}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
              <Text style={styles.actionButtonIcon}>📤</Text>
              <Text style={styles.actionButtonText}>Share</Text>
            </TouchableOpacity>
          </View>

          {postCreator && (
            <View style={styles.creatorSection}>
              <Text style={styles.creatorName}>{postCreator.name || postCreator.email}</Text>
              <Text style={styles.followersCount}>{followersCount} followers</Text>
              <TouchableOpacity
                style={[styles.followButton, isFollowing ? styles.followingButton : {}]}
                onPress={handleFollow}
                disabled={followLoading}
              >
                <Text style={styles.followButtonText}>
                  {followLoading ? "..." : isFollowing ? "Following" : "Follow"}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.commentSection}>
            <TextInput
              placeholder="Add a comment..."
              value={commentText}
              onChangeText={setCommentText}
              style={styles.input}
              multiline
            />
            <TouchableOpacity style={styles.commentButton} onPress={handleComment}>
              <Text style={styles.commentButtonText}>Post</Text>
            </TouchableOpacity>
          </View>

          {/* ✅ FIXED COMMENTS SECTION WITH EXPAND/COLLAPSE */}
          {comments.length > 0 && (
            <View style={styles.commentsContainer}>
              <Text style={styles.commentsTitle}>Comments ({comments.length})</Text>
              {/* Show comments based on expanded state */}
              {(expandedComments ? comments : comments.slice(0, 5)).map((cmt, index) => {
                const userInfo = getCommentUserInfo(cmt)
                return (
                  <View key={index} style={styles.commentItem}>
                    <View style={styles.commentUserAvatar}>
                      <Text style={styles.commentUserAvatarText}>{userInfo.avatar}</Text>
                    </View>
                    <View style={styles.commentContent}>
                      <Text style={styles.commentText}>
                        <Text style={styles.commentUser}>{userInfo.name}</Text> {cmt.text}
                      </Text>
                    </View>
                  </View>
                )
              })}
              {/* ✅ FIXED: Load More/Show Less Comments Button */}
              {comments.length > 5 && (
                <TouchableOpacity style={styles.viewMoreComments} onPress={toggleExpandComments}>
                  <Text style={styles.moreComments}>
                    {expandedComments ? "Show less comments" : `... and ${comments.length - 5} more comments`}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Text style={styles.backButtonText}>←</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  videoContainer: { width: screenWidth, height: videoHeight, backgroundColor: "#000" },
  webview: { flex: 1 },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.7)",
    zIndex: 1,
  },
  loadingText: { color: "#fff", fontSize: 16 },
  scrollContent: { flex: 1, backgroundColor: "#fff" },
  videoInfoSection: { backgroundColor: "#fff", padding: 16 },
  videoTitle: { fontSize: 18, fontWeight: "bold", color: "#000", marginBottom: 8, lineHeight: 24 },
  videoStatsRow: { marginBottom: 16 },
  videoStats: { fontSize: 14, color: "#666" },
  actionButtonsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#eee",
  },
  actionButton: { alignItems: "center", paddingVertical: 8, paddingHorizontal: 12 },
  actionButtonIcon: { fontSize: 20, marginBottom: 4 },
  actionButtonText: { fontSize: 12, color: "#666", fontWeight: "500" },
  creatorSection: { marginTop: 16, alignItems: "center" },
  creatorName: { fontSize: 16, fontWeight: "bold", color: "#000" },
  followersCount: { fontSize: 12, color: "#666", marginBottom: 8 },
  followButton: { backgroundColor: "#e50914", paddingVertical: 6, paddingHorizontal: 16, borderRadius: 20 },
  followingButton: { backgroundColor: "#666" },
  followButtonText: { color: "#fff", fontWeight: "bold" },
  commentSection: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#fff",
    marginRight: 8,
    fontSize: 14,
    maxHeight: 100,
  },
  commentButton: {
    backgroundColor: "#e50914",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 25,
  },
  commentButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 14,
  },
  commentsContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  commentsTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#000",
    marginBottom: 12,
  },
  commentItem: {
    flexDirection: "row",
    marginTop: 6,
    flexWrap: "wrap",
    alignItems: "flex-start",
  },
  commentUserAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#e50914",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  commentUserAvatarText: {
    fontSize: 10,
    color: "#fff",
    fontWeight: "bold",
  },
  commentContent: {
    flex: 1,
  },
  commentUser: {
    fontWeight: "600",
    color: "#333",
    fontSize: 13,
    marginRight: 4,
  },
  commentText: {
    color: "#444",
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  viewMoreComments: {
    marginTop: 8,
    paddingVertical: 4,
  },
  moreComments: {
    color: "#888",
    fontSize: 12,
    marginTop: 6,
    fontStyle: "italic",
  },
  errorContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#000" },
  errorText: { color: "#fff", fontSize: 18, marginBottom: 20 },
  retryButton: { backgroundColor: "#e50914", padding: 12, borderRadius: 8 },
  retryText: { color: "#fff", fontWeight: "bold" },
  backButton: {
    position: "absolute",
    top: 50,
    left: 20,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  backButtonText: { color: "#fff", fontSize: 20, fontWeight: "bold" },
})

export default VideoPlayer
