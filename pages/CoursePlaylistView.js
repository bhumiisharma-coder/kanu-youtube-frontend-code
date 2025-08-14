"use client"
import { useState, useEffect } from "react"
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  StyleSheet,
  Share,
} from "react-native"
import Icon from "react-native-vector-icons/MaterialIcons"
import AsyncStorage from "@react-native-async-storage/async-storage"

const API_URL = "https://kanu-youtube.onrender.com"

const CoursePlaylistView = ({ navigation, route }) => {
  const { playlistId } = route.params
  const [playlist, setPlaylist] = useState(null)
  const [loading, setLoading] = useState(true)
  const [currentUser, setCurrentUser] = useState(null)
  const [currentCourseIndex, setCurrentCourseIndex] = useState(0)

  useEffect(() => {
    fetchPlaylist()
    getCurrentUser()
  }, [])

  const getCurrentUser = async () => {
    try {
      const userData = await AsyncStorage.getItem("userData")
      if (userData) {
        setCurrentUser(JSON.parse(userData))
      }
    } catch (error) {
      console.error("Error getting current user:", error)
    }
  }

  const fetchPlaylist = async () => {
    try {
      setLoading(true)
      const response = await fetch(`${API_URL}/api/course-playlists/${playlistId}`)
      const data = await response.json()

      console.log("📋 Playlist data received:", JSON.stringify(data, null, 2))

      if (data.success) {
        setPlaylist(data.playlist)
      } else {
        Alert.alert("Error", "Playlist not found")
        navigation.goBack()
      }
    } catch (error) {
      console.error("Error fetching playlist:", error)
      Alert.alert("Error", "Failed to load playlist")
      navigation.goBack()
    } finally {
      setLoading(false)
    }
  }

  const removeCourseFromPlaylist = async (courseId) => {
    if (!currentUser || playlist.createdBy._id !== currentUser._id) {
      Alert.alert("Error", "You can only modify your own playlists")
      return
    }

    Alert.alert("Remove Course", "Are you sure you want to remove this course from the playlist?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          try {
            const response = await fetch(`${API_URL}/api/course-playlists/remove-course`, {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                playlistId: playlist._id,
                courseId,
                userId: currentUser._id,
              }),
            })
            const data = await response.json()
            if (data.success) {
              setPlaylist(data.playlist)
              Alert.alert("Success", "Course removed from playlist")
            } else {
              Alert.alert("Error", data.message || "Failed to remove course")
            }
          } catch (error) {
            console.error("Error removing course:", error)
            Alert.alert("Error", "Failed to remove course")
          }
        },
      },
    ])
  }

  const sharePlaylist = async () => {
    try {
      const shareUrl = `https://your-app.com/playlist/${playlist._id}`
      await Share.share({
        message: `Check out this course playlist: "${playlist.name}" by ${playlist.createdBy.name}\n\n${shareUrl}`,
        url: shareUrl,
        title: playlist.name,
      })
    } catch (error) {
      console.error("Error sharing playlist:", error)
    }
  }

  const playCourse = (courseItem, index) => {
    setCurrentCourseIndex(index)

    console.log("🎯 Course item structure:", JSON.stringify(courseItem, null, 2))

    // ✅ FIXED: Handle different data structures
    let courseData = null

    // Check if courseItem has courseId property (populated)
    if (courseItem.courseId && typeof courseItem.courseId === "object") {
      courseData = courseItem.courseId
    }
    // Check if courseItem has _id property (direct course object)
    else if (courseItem._id) {
      courseData = courseItem
    }
    // Check if courseItem is the course data itself
    else if (courseItem.title && courseItem.videoUrl) {
      courseData = courseItem
    }

    if (!courseData || !courseData.videoUrl) {
      Alert.alert("Error", "Course video not available.")
      console.error("❌ Course data not found:", courseItem)
      return
    }

    const postDataForVideoPlayer = {
      _id: courseData._id,
      title: courseData.title,
      caption: courseData.title,
      description: courseData.description,
      videoUrl: courseData.videoUrl,
      thumbnailUrl: courseData.thumbnailUrl,
      createdBy: courseData.createdBy,
      instructorName: courseData.instructorName,
      category: courseData.category,
      price: courseData.price,
      duration: courseData.duration,
      likes: courseData.likes || [],
      comments: courseData.comments || [],
      views: courseData.views || 0,
      createdAt: courseData.createdAt,
    }

    console.log("🎬 Navigating to VideoPlayer with:", postDataForVideoPlayer)

    navigation.navigate("VideoPlayer", {
      videoUrl: courseData.videoUrl,
      postData: postDataForVideoPlayer,
    })
  }

  const playNextCourse = () => {
    if (playlist && playlist.courses && currentCourseIndex < playlist.courses.length - 1) {
      const nextIndex = currentCourseIndex + 1
      const nextCourse = playlist.courses[nextIndex]
      playCourse(nextCourse, nextIndex)
    }
  }

  const playPreviousCourse = () => {
    if (playlist && playlist.courses && currentCourseIndex > 0) {
      const prevIndex = currentCourseIndex - 1
      const prevCourse = playlist.courses[prevIndex]
      playCourse(prevCourse, prevIndex)
    }
  }

  const renderCourseItem = ({ item, index }) => {
    console.log(`📝 Rendering course item ${index}:`, JSON.stringify(item, null, 2))

    // ✅ FIXED: Handle different data structures safely
    let course = null
    let courseId = null

    // Check different possible structures
    if (item.courseId && typeof item.courseId === "object") {
      // Structure: { courseId: { _id, title, ... }, addedAt }
      course = item.courseId
      courseId = item.courseId._id
    } else if (item._id && item.title) {
      // Structure: { _id, title, videoUrl, ... } (direct course object)
      course = item
      courseId = item._id
    } else if (item.courseId && typeof item.courseId === "string") {
      // Structure: { courseId: "string_id", title, ... }
      course = item
      courseId = item.courseId
    } else {
      // Fallback: treat item as course object
      course = item
      courseId = item._id || item.id
    }

    // If we still don't have course data, skip this item
    if (!course || !courseId) {
      console.warn("⚠️ Skipping invalid course item:", item)
      return null
    }

    return (
      <TouchableOpacity
        style={[styles.courseItem, index === currentCourseIndex && styles.currentCourseItem]}
        onPress={() => playCourse(item, index)}
        activeOpacity={0.7}
      >
        <View style={styles.courseIndex}>
          <Text style={styles.courseIndexText}>{index + 1}</Text>
        </View>
        <Image
          source={{
            uri: course.thumbnailUrl || "https://via.placeholder.com/120x80/f0f0f0/666?text=No+Image",
          }}
          style={styles.courseThumbnail}
          resizeMode="cover"
        />
        <View style={styles.courseInfo}>
          <Text style={styles.courseTitle} numberOfLines={2}>
            {course.title || "Untitled Course"}
          </Text>
          <Text style={styles.courseInstructor} numberOfLines={1}>
            by {course.instructorName || course.createdBy?.name || "Unknown"}
          </Text>
          <View style={styles.courseMeta}>
            <Text style={styles.courseDuration}>{course.duration || "N/A"}</Text>
            {course.price > 0 && <Text style={styles.coursePrice}>₹{course.price}</Text>}
          </View>
        </View>
        <View style={styles.courseActions}>
          {index === currentCourseIndex && <Icon name="play-circle-filled" size={24} color="#007AFF" />}
          {currentUser && playlist.createdBy._id === currentUser._id && (
            <TouchableOpacity onPress={() => removeCourseFromPlaylist(courseId)} style={styles.removeButton}>
              <Icon name="remove-circle-outline" size={20} color="#ff4444" />
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    )
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading playlist...</Text>
      </View>
    )
  }

  if (!playlist) {
    return (
      <View style={styles.errorContainer}>
        <Icon name="error-outline" size={48} color="#ccc" />
        <Text style={styles.errorText}>Playlist not found</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>
          {playlist.name}
        </Text>
        <TouchableOpacity onPress={sharePlaylist} style={styles.shareButton}>
          <Icon name="share" size={24} color="#333" />
        </TouchableOpacity>
      </View>

      <View style={styles.playlistInfo}>
        <Text style={styles.playlistName}>{playlist.name}</Text>
        {playlist.description && <Text style={styles.playlistDescription}>{playlist.description}</Text>}
        <View style={styles.playlistMeta}>
          <Text style={styles.playlistCreator}>by {playlist.createdBy?.name || "Unknown"}</Text>
          <Text style={styles.playlistStats}>
            {playlist.courses?.length || 0} courses • {playlist.views || 0} views
          </Text>
          <Text style={styles.playlistPrivacy}>{playlist.isPrivate ? "🔒 Private" : "🌐 Public"}</Text>
        </View>
      </View>

      {playlist.courses && playlist.courses.length > 0 && (
        <View style={styles.playlistControls}>
          <TouchableOpacity
            style={styles.playAllButton}
            onPress={() => playCourse(playlist.courses[0], 0)}
            activeOpacity={0.7}
          >
            <Icon name="play-arrow" size={20} color="#fff" />
            <Text style={styles.playAllText}>Play All</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.shuffleButton}
            onPress={() => {
              const randomIndex = Math.floor(Math.random() * playlist.courses.length)
              playCourse(playlist.courses[randomIndex], randomIndex)
            }}
            activeOpacity={0.7}
          >
            <Icon name="shuffle" size={20} color="#007AFF" />
            <Text style={styles.shuffleText}>Shuffle</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={playlist.courses || []}
        renderItem={renderCourseItem}
        keyExtractor={(item, index) => {
          // ✅ FIXED: Safe key extraction
          const courseId = item.courseId?._id || item._id || item.id || `course-${index}`
          return `${courseId}-${index}`
        }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="school" size={48} color="#ccc" />
            <Text style={styles.emptyText}>No courses in this playlist</Text>
            <Text style={styles.emptySubtext}>
              {currentUser && playlist.createdBy?._id === currentUser._id
                ? "Add courses to get started"
                : "This playlist is empty"}
            </Text>
          </View>
        }
      />

      {playlist.courses && playlist.courses.length > 1 && (
        <View style={styles.navigationControls}>
          <TouchableOpacity
            style={[styles.navButton, currentCourseIndex === 0 && styles.navButtonDisabled]}
            onPress={playPreviousCourse}
            disabled={currentCourseIndex === 0}
            activeOpacity={0.7}
          >
            <Icon name="skip-previous" size={24} color={currentCourseIndex === 0 ? "#ccc" : "#007AFF"} />
            <Text style={[styles.navButtonText, currentCourseIndex === 0 && styles.navButtonTextDisabled]}>
              Previous
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.navButton, currentCourseIndex === playlist.courses.length - 1 && styles.navButtonDisabled]}
            onPress={playNextCourse}
            disabled={currentCourseIndex === playlist.courses.length - 1}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.navButtonText,
                currentCourseIndex === playlist.courses.length - 1 && styles.navButtonTextDisabled,
              ]}
            >
              Next
            </Text>
            <Icon
              name="skip-next"
              size={24}
              color={currentCourseIndex === playlist.courses.length - 1 ? "#ccc" : "#007AFF"}
            />
          </TouchableOpacity>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: "#666",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    marginTop: 12,
    fontSize: 18,
    color: "#666",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  backButton: {
    padding: 8,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    textAlign: "center",
    marginHorizontal: 16,
  },
  shareButton: {
    padding: 8,
  },
  playlistInfo: {
    padding: 16,
    backgroundColor: "#f8f9fa",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  playlistName: {
    fontSize: 20,
    fontWeight: "700",
    color: "#333",
    marginBottom: 8,
  },
  playlistDescription: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
    lineHeight: 20,
  },
  playlistMeta: {
    gap: 4,
  },
  playlistCreator: {
    fontSize: 14,
    fontWeight: "500",
    color: "#007AFF",
  },
  playlistStats: {
    fontSize: 14,
    color: "#666",
  },
  playlistPrivacy: {
    fontSize: 14,
    color: "#666",
  },
  playlistControls: {
    flexDirection: "row",
    padding: 16,
    gap: 12,
  },
  playAllButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#007AFF",
    borderRadius: 8,
    padding: 12,
  },
  playAllText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginLeft: 8,
  },
  shuffleButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f0f8ff",
    borderRadius: 8,
    padding: 12,
  },
  shuffleText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#007AFF",
    marginLeft: 8,
  },
  courseItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    marginHorizontal: 16,
    marginVertical: 4,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#eee",
  },
  currentCourseItem: {
    backgroundColor: "#f0f8ff",
    borderColor: "#007AFF",
  },
  courseIndex: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#f0f0f0",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  courseIndexText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#666",
  },
  courseThumbnail: {
    width: 80,
    height: 60,
    borderRadius: 8,
    backgroundColor: "#f0f0f0",
    marginRight: 12,
  },
  courseInfo: {
    flex: 1,
  },
  courseTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  courseInstructor: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
  },
  courseMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  courseDuration: {
    fontSize: 12,
    color: "#666",
  },
  coursePrice: {
    fontSize: 12,
    fontWeight: "600",
    color: "#4CAF50",
  },
  courseActions: {
    alignItems: "center",
    gap: 8,
  },
  removeButton: {
    padding: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#666",
    marginTop: 8,
    textAlign: "center",
  },
  navigationControls: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#eee",
    backgroundColor: "#f8f9fa",
  },
  navButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 8,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#007AFF",
  },
  navButtonDisabled: {
    borderColor: "#ccc",
    backgroundColor: "#f5f5f5",
  },
  navButtonText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#007AFF",
    marginHorizontal: 8,
  },
  navButtonTextDisabled: {
    color: "#ccc",
  },
})

export default CoursePlaylistView
