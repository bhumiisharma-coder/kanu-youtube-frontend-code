"use client"

import { useState, useEffect } from "react"
import {

  View,
  Text,
  Modal,
  TouchableOpacity,
  FlatList,
  TextInput,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from "react-native"
import Icon from "react-native-vector-icons/MaterialIcons"
import AsyncStorage from "@react-native-async-storage/async-storage"

const API_URL = "https://kanu-youtube.onrender.com"

const AddCourseToPlaylist = ({ visible, onClose, course }) => {
  const [playlists, setPlaylists] = useState([])
  const [loading, setLoading] = useState(false)
  const [showCreateNew, setShowCreateNew] = useState(false)
  const [newPlaylistName, setNewPlaylistName] = useState("")
  const [newPlaylistDescription, setNewPlaylistDescription] = useState("")
  const [isPrivate, setIsPrivate] = useState(false)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (visible) {
      fetchUserPlaylists()
    }
  }, [visible])

  const fetchUserPlaylists = async () => {
    try {
      setLoading(true)
      const userId = await AsyncStorage.getItem("userId")
      if (!userId) return

      // ✅ FIXED: Changed to Course Playlist endpoint
      const response = await fetch(`${API_URL}/api/course-playlists/user/${userId}`)
      const data = await response.json()

      if (data.success) {
        setPlaylists(data.playlists)
      }
    } catch (error) {
      console.error("Error fetching course playlists:", error)
      Alert.alert("Error", "Failed to load course playlists")
    } finally {
      setLoading(false)
    }
  }

  const addToPlaylist = async (playlistId) => {
    try {
      const userId = await AsyncStorage.getItem("userId")
      if (!userId) return

      // ✅ FIXED: Changed to Course Playlist endpoint and body parameter
      const response = await fetch(`${API_URL}/api/course-playlists/add-course`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          playlistId,
          courseId: course._id, // Sending courseId
          userId: userId,
        }),
      })

      const data = await response.json()
      if (data.success) {
        Alert.alert("Success", "Course added to playlist!") // Updated message
        onClose()
      } else {
        Alert.alert("Error", data.message || "Failed to add course to playlist") // Updated message
      }
    } catch (error) {
      console.error("Error adding course to playlist:", error)
      Alert.alert("Error", "Failed to add course to playlist") // Updated message
    }
  }

  const createNewPlaylist = async () => {
    if (!newPlaylistName.trim()) {
      Alert.alert("Error", "Please enter a playlist name")
      return
    }

    try {
      setCreating(true)
      const userId = await AsyncStorage.getItem("userId")
      if (!userId) return

      const requestBody = {
        name: newPlaylistName,
        description: newPlaylistDescription,
        isPrivate,
        createdBy: userId,
        courses: [course._id], // ✅ FIXED: Changed from videos to courses
      }

      // ✅ FIXED: Changed to Course Playlist endpoint
      const response = await fetch(`${API_URL}/api/course-playlists/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      })

      const data = await response.json()
      if (data.success) {
        Alert.alert("Success", "Playlist created and course added!") // Updated message
        setNewPlaylistName("")
        setNewPlaylistDescription("")
        setShowCreateNew(false)
        onClose()
      } else {
        Alert.alert("Error", data.message || "Failed to create playlist")
      }
    } catch (error) {
      console.error("Error creating playlist:", error)
      Alert.alert("Error", "Failed to create playlist")
    } finally {
      setCreating(false)
    }
  }

  const renderPlaylistItem = ({ item }) => (
    <TouchableOpacity style={styles.playlistItem} onPress={() => addToPlaylist(item._id)} activeOpacity={0.7}>
      <View style={styles.playlistInfo}>
        <Text style={styles.playlistName}>{item.name}</Text>
        {/* ✅ FIXED: Changed from videos to courses */}
        <Text style={styles.playlistMeta}>
          {item.courses?.length || 0} courses • {item.isPrivate ? "Private" : "Public"}
        </Text>
      </View>
      <Icon name="add" size={24} color="#007AFF" />
    </TouchableOpacity>
  )

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Icon name="close" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.title}>Add to Course Playlist</Text> {/* Updated title */}
          <View style={styles.placeholder} />
        </View>

        <View style={styles.courseInfo}>
          <Text style={styles.courseName}>{course?.title}</Text>
          <Text style={styles.courseInstructor}>by {course?.instructorName}</Text>
        </View>

        {!showCreateNew ? (
          <View style={styles.content}>
            <TouchableOpacity style={styles.createNewButton} onPress={() => setShowCreateNew(true)} activeOpacity={0.7}>
              <Icon name="add" size={24} color="#007AFF" />
              <Text style={styles.createNewText}>Create New Course Playlist</Text> {/* Updated text */}
            </TouchableOpacity>

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>Loading playlists...</Text>
              </View>
            ) : (
              <FlatList
                data={playlists}
                renderItem={renderPlaylistItem}
                keyExtractor={(item) => item._id}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                  <View style={styles.emptyContainer}>
                    <Icon name="playlist-add" size={48} color="#ccc" />
                    <Text style={styles.emptyText}>No course playlists yet</Text> {/* Updated text */}
                    <Text style={styles.emptySubtext}>Create your first course playlist</Text> {/* Updated text */}
                  </View>
                }
              />
            )}
          </View>
        ) : (
          <View style={styles.createForm}>
            <TouchableOpacity style={styles.backButton} onPress={() => setShowCreateNew(false)} activeOpacity={0.7}>
              <Icon name="arrow-back" size={24} color="#007AFF" />
              <Text style={styles.backText}>Back to Playlists</Text>
            </TouchableOpacity>

            <TextInput
              style={styles.input}
              placeholder="Playlist name"
              value={newPlaylistName}
              onChangeText={setNewPlaylistName}
              maxLength={100}
            />

            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Description (optional)"
              value={newPlaylistDescription}
              onChangeText={setNewPlaylistDescription}
              multiline
              numberOfLines={3}
              maxLength={500}
            />

            <TouchableOpacity style={styles.privacyToggle} onPress={() => setIsPrivate(!isPrivate)} activeOpacity={0.7}>
              <Icon name={isPrivate ? "check-box" : "check-box-outline-blank"} size={24} color="#007AFF" />
              <Text style={styles.privacyText}>Make playlist private</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.createButton, creating && styles.createButtonDisabled]}
              onPress={createNewPlaylist}
              disabled={creating}
              activeOpacity={0.7}
            >
              {creating ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.createButtonText}>Create Playlist</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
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
  closeButton: {
    padding: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  placeholder: {
    width: 40,
  },
  courseInfo: {
    padding: 16,
    backgroundColor: "#f8f9fa",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  courseName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  courseInstructor: {
    fontSize: 14,
    color: "#666",
  },
  content: {
    flex: 1,
    padding: 16,
  },
  createNewButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#f0f8ff",
    borderRadius: 12,
    marginBottom: 20,
  },
  createNewText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#007AFF",
    marginLeft: 12,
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
  playlistItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#eee",
  },
  playlistInfo: {
    flex: 1,
  },
  playlistName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  playlistMeta: {
    fontSize: 14,
    color: "#666",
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
  },
  createForm: {
    flex: 1,
    padding: 16,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  backText: {
    fontSize: 16,
    color: "#007AFF",
    marginLeft: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    marginBottom: 16,
    backgroundColor: "#fff",
  },
  textArea: {
    height: 80,
    textAlignVertical: "top",
  },
  privacyToggle: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  privacyText: {
    fontSize: 16,
    color: "#333",
    marginLeft: 12,
  },
  createButton: {
    backgroundColor: "#007AFF",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: "auto",
  },
  createButtonDisabled: {
    opacity: 0.6,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
})

export default AddCourseToPlaylist
