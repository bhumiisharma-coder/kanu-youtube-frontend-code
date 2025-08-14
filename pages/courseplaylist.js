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
  TextInput,
} from "react-native"
import Icon from "react-native-vector-icons/MaterialIcons"
import AsyncStorage from "@react-native-async-storage/async-storage"

const API_URL = "https://kanu-youtube.onrender.com"

const CoursePlaylistManager = ({ navigation }) => {
  const [playlists, setPlaylists] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [currentUser, setCurrentUser] = useState(null)

  useEffect(() => {
    getCurrentUser()
  }, [])

  useEffect(() => {
    if (currentUser) {
      fetchPlaylists()
    }
  }, [currentUser])

  const getCurrentUser = async () => {
    try {
      const userId = await AsyncStorage.getItem("userId")
      if (userId) {
        setCurrentUser({ _id: userId })
      }
    } catch (error) {
      console.error("Error getting current user:", error)
    }
  }

  const fetchPlaylists = async () => {
    if (!currentUser) return
    try {
      setLoading(true)
      const response = await fetch(`${API_URL}/api/course-playlists/user/${currentUser._id}`)
      const data = await response.json()
      if (data.success) {
        setPlaylists(data.playlists)
      }
    } catch (error) {
      console.error("Error fetching playlists:", error)
      Alert.alert("Error", "Failed to load playlists")
    } finally {
      setLoading(false)
    }
  }

  const deletePlaylist = async (playlistId, playlistName) => {
    Alert.alert("Delete Playlist", `Are you sure you want to delete "${playlistName}"? This action cannot be undone.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            const response = await fetch(`${API_URL}/api/course-playlists/${playlistId}?userId=${currentUser._id}`, {
              method: "DELETE",
            })
            const data = await response.json()
            if (data.success) {
              setPlaylists(playlists.filter((p) => p._id !== playlistId))
              Alert.alert("Success", "Playlist deleted successfully")
            } else {
              Alert.alert("Error", data.message || "Failed to delete playlist")
            }
          } catch (error) {
            console.error("Error deleting playlist:", error)
            Alert.alert("Error", "Failed to delete playlist")
          }
        },
      },
    ])
  }

  const filteredPlaylists = playlists.filter(
    (playlist) =>
      playlist.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (playlist.description && playlist.description.toLowerCase().includes(searchQuery.toLowerCase())),
  )

  const renderPlaylistItem = ({ item }) => (
    <TouchableOpacity
      style={styles.playlistItem}
      onPress={() => navigation.navigate("CoursePlaylistView", { playlistId: item._id })}
      activeOpacity={0.7}
    >
      <View style={styles.playlistThumbnail}>
        {item.courses && item.courses.length > 0 ? (
          <Image
            source={{
              uri: item.courses[0].thumbnailUrl || "/placeholder.svg?height=80&width=120",
            }}
            style={styles.thumbnailImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.emptyThumbnail}>
            <Icon name="school" size={32} color="#ccc" />
          </View>
        )}
        <View style={styles.courseCount}>
          <Text style={styles.courseCountText}>{item.courses?.length || 0}</Text>
        </View>
      </View>
      <View style={styles.playlistInfo}>
        <Text style={styles.playlistName} numberOfLines={2}>
          {item.name}
        </Text>
        {item.description && (
          <Text style={styles.playlistDescription} numberOfLines={2}>
            {item.description}
          </Text>
        )}
        <View style={styles.playlistMeta}>
          <Text style={styles.playlistStats}>
            {item.courses?.length || 0} courses • {item.views || 0} views
          </Text>
          <Text style={styles.playlistPrivacy}>{item.isPrivate ? "🔒 Private" : "🌐 Public"}</Text>
        </View>
      </View>
      <View style={styles.playlistActions}>
        <TouchableOpacity onPress={() => deletePlaylist(item._id, item.name)} style={styles.actionButton}>
          <Icon name="delete" size={20} color="#ff4444" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  )

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>My Course Playlists</Text>
        <TouchableOpacity onPress={() => navigation.navigate("CreateCoursePlaylist")} style={styles.addButton}>
          <Icon name="add" size={24} color="#007AFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Icon name="search" size={20} color="#666" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search playlists..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery("")} style={styles.clearButton}>
            <Icon name="clear" size={20} color="#666" />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading playlists...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredPlaylists}
          renderItem={renderPlaylistItem}
          keyExtractor={(item) => item._id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Icon name="playlist-add" size={64} color="#ccc" />
              <Text style={styles.emptyText}>{searchQuery ? "No playlists found" : "No course playlists yet"}</Text>
              <Text style={styles.emptySubtext}>
                {searchQuery ? "Try a different search term" : "Create your first course playlist to get started"}
              </Text>
              {!searchQuery && (
                <TouchableOpacity
                  style={styles.createFirstButton}
                  onPress={() => navigation.navigate("CreateCoursePlaylist")}
                  activeOpacity={0.7}
                >
                  <Icon name="add" size={20} color="#fff" />
                  <Text style={styles.createFirstText}>Create Playlist</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      )}

      <View style={styles.stats}>
        <Text style={styles.statsText}>
          {playlists.length} playlist{playlists.length !== 1 ? "s" : ""} •{" "}
          {playlists.reduce((total, playlist) => total + (playlist.courses?.length || 0), 0)} courses
        </Text>
      </View>
    </View>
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
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  addButton: {
    padding: 8,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    margin: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#f8f9fa",
    borderRadius: 12,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: "#333",
  },
  clearButton: {
    padding: 4,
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
  listContainer: {
    padding: 16,
  },
  playlistItem: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#eee",
    overflow: "hidden",
  },
  playlistThumbnail: {
    position: "relative",
  },
  thumbnailImage: {
    width: 120,
    height: 90,
    backgroundColor: "#f0f0f0",
  },
  emptyThumbnail: {
    width: 120,
    height: 90,
    backgroundColor: "#f0f0f0",
    alignItems: "center",
    justifyContent: "center",
  },
  courseCount: {
    position: "absolute",
    bottom: 4,
    right: 4,
    backgroundColor: "rgba(0,0,0,0.7)",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  courseCountText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#fff",
  },
  playlistInfo: {
    flex: 1,
    padding: 12,
  },
  playlistName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  playlistDescription: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
    lineHeight: 18,
  },
  playlistMeta: {
    gap: 4,
  },
  playlistStats: {
    fontSize: 12,
    color: "#666",
  },
  playlistPrivacy: {
    fontSize: 12,
    color: "#666",
  },
  playlistActions: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    gap: 8,
  },
  actionButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: "#f8f9fa",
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
    textAlign: "center",
  },
  emptySubtext: {
    fontSize: 14,
    color: "#666",
    marginTop: 8,
    textAlign: "center",
    paddingHorizontal: 32,
  },
  createFirstButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#007AFF",
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 20,
  },
  createFirstText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginLeft: 8,
  },
  stats: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#eee",
    backgroundColor: "#f8f9fa",
  },
  statsText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
  },
})

export default CoursePlaylistManager
