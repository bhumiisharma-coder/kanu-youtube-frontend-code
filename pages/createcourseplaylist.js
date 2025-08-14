"use client"

import { useState, useEffect } from "react"
import { View, Text, TextInput, TouchableOpacity, Alert, ActivityIndicator, StyleSheet, ScrollView } from "react-native"
import Icon from "react-native-vector-icons/MaterialIcons"
import AsyncStorage from "@react-native-async-storage/async-storage"

const API_URL = "https://kanu-youtube.onrender.com"

const CreateCoursePlaylist = ({ navigation, route }) => {
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [isPrivate, setIsPrivate] = useState(false)
  const [loading, setLoading] = useState(false)

  // Get initial course if passed from route params
  const initialCourse = route?.params?.course

  // Add a useEffect to test the new endpoint on component mount
  useEffect(() => {
    const testJsonEndpoint = async () => {
      try {
        console.log("Testing /api/test-json endpoint...")
        const response = await fetch(`${API_URL}/api/test-json`)
        const data = await response.json()
        console.log("Response from /api/test-json:", data)
      } catch (error) {
        console.error("Error testing /api/test-json:", error)
      }
    }
    testJsonEndpoint()
  }, []) // Run once on mount

  const createPlaylist = async () => {
    if (!name.trim()) {
      Alert.alert("Error", "Please enter a playlist name")
      return
    }

    try {
      setLoading(true)
      const userId = await AsyncStorage.getItem("userId")
      console.log("Attempting to create playlist. Fetched userId:", userId)
      if (!userId) {
        Alert.alert("Error", "Please login first")
        return
      }

      const requestBody = {
        name: name.trim(),
        description: description.trim(),
        isPrivate,
        createdBy: userId,
      }

      // Add initial course if provided
      if (initialCourse) {
        requestBody.courses = [initialCourse._id]
      }

      const response = await fetch(`${API_URL}/api/course-playlists/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      })

      console.log("Server Response Status:", response.status)
      const responseText = await response.text()
      console.log("Server Raw Response Text:", responseText)
      const data = JSON.parse(responseText) // Parse the text as JSON

      if (data.success) {
        Alert.alert("Success", "Course playlist created successfully!", [
          {
            text: "OK",
            onPress: () => {
              navigation.goBack()
              // Navigate to the created playlist
              navigation.navigate("CoursePlaylistView", {
                playlistId: data.playlist._id,
              })
            },
          },
        ])
      } else {
        Alert.alert("Error", data.message || "Failed to create playlist")
      }
    } catch (error) {
      console.error("Error creating playlist:", error)
      Alert.alert("Error", "Failed to create playlist")
    } finally {
      setLoading(false)
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>Create Course Playlist</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {initialCourse && (
          <View style={styles.initialCourseInfo}>
            <Icon name="info" size={20} color="#007AFF" />
            <Text style={styles.initialCourseText}>"{initialCourse.title}" will be added to this playlist</Text>
          </View>
        )}

        <View style={styles.form}>
          <Text style={styles.label}>Playlist Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter playlist name"
            value={name}
            onChangeText={setName}
            maxLength={100}
          />

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Describe your course playlist (optional)"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            maxLength={500}
            textAlignVertical="top"
          />

          <TouchableOpacity style={styles.privacyToggle} onPress={() => setIsPrivate(!isPrivate)} activeOpacity={0.7}>
            <Icon name={isPrivate ? "check-box" : "check-box-outline-blank"} size={24} color="#007AFF" />
            <View style={styles.privacyInfo}>
              <Text style={styles.privacyText}>Make playlist private</Text>
              <Text style={styles.privacySubtext}>
                {isPrivate ? "Only you can see this playlist" : "Anyone can discover this playlist"}
              </Text>
            </View>
          </TouchableOpacity>

          <View style={styles.features}>
            <Text style={styles.featuresTitle}>What you can do:</Text>
            <View style={styles.featureItem}>
              <Icon name="playlist-add" size={20} color="#4CAF50" />
              <Text style={styles.featureText}>Add courses to your playlist</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="reorder" size={20} color="#4CAF50" />
              <Text style={styles.featureText}>Reorder courses as you like</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="play-arrow" size={20} color="#4CAF50" />
              <Text style={styles.featureText}>Sequential course playback</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="share" size={20} color="#4CAF50" />
              <Text style={styles.featureText}>Share with other learners</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.createButton, loading && styles.createButtonDisabled]}
          onPress={createPlaylist}
          disabled={loading}
          activeOpacity={0.7}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Icon name="playlist-add" size={20} color="#fff" />
              <Text style={styles.createButtonText}>Create Playlist</Text>
            </>
          )}
        </TouchableOpacity>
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
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  initialCourseInfo: {
    flexDirection: "row",
    alignItems: "center",
    margin: 16,
    padding: 12,
    backgroundColor: "#f0f8ff",
    borderRadius: 8,
  },
  initialCourseText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: "#007AFF",
  },
  form: {
    padding: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    marginBottom: 20,
    backgroundColor: "#fff",
  },
  textArea: {
    height: 100,
  },
  privacyToggle: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 24,
  },
  privacyInfo: {
    flex: 1,
    marginLeft: 12,
  },
  privacyText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#333",
    marginBottom: 4,
  },
  privacySubtext: {
    fontSize: 14,
    color: "#666",
  },
  features: {
    backgroundColor: "#f8f9fa",
    borderRadius: 12,
    padding: 16,
  },
  featuresTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 12,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  featureText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 12,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  createButton: {
    backgroundColor: "#007AFF",
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  createButtonDisabled: {
    opacity: 0.6,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginLeft: 8,
  },
})

export default CreateCoursePlaylist
