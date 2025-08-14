"use client"
import { useState } from "react"
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
  Image,
} from "react-native"
import axios from "axios"
import { useNavigation } from "@react-navigation/native"
import { launchImageLibrary } from "react-native-image-picker"
import { getCurrentUserId, getCurrentUserName } from "../utils/getid" // Assuming getid is in utils folder
import Icon from "react-native-vector-icons/MaterialCommunityIcons"

export default function CreateCourseScreen() {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [category, setCategory] = useState("")
  const [price, setPrice] = useState("")
  const [duration, setDuration] = useState("") // Local URI for selected video
  const [videoUri, setVideoUri] = useState("") // Local URI for selected video
  const [videoThumbnailUri, setVideoThumbnailUri] = useState("") // Local URI for selected thumbnail
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState("") // URL after video upload
  const [uploadedThumbnailUrl, setUploadedThumbnailUrl] = useState("") // URL after thumbnail upload
  const [uploadingVideo, setUploadingVideo] = useState(false)
  const [uploadingThumbnail, setUploadingThumbnail] = useState(false)
  const [creatingCourse, setCreatingCourse] = useState(false)
  const navigation = useNavigation()

  const pickMedia = (mediaType) => {
    console.log(`Attempting to pick ${mediaType}...`) // Debug log
    const options = {
      mediaType: mediaType, // 'video' or 'photo'
      quality: 0.8,
      includeBase64: false,
    }
    launchImageLibrary(options, (response) => {
      if (response.didCancel || response.errorMessage) {
        console.log("Media picking cancelled or error:", response.errorMessage)
        return
      }
      if (response.assets && response.assets[0]) {
        console.log(`Selected ${mediaType} asset:`, response.assets[0].uri) // Debug log
        if (mediaType === "video") {
          setVideoUri(response.assets[0].uri)
          uploadMediaViaBackend(response.assets[0], "video")
        } else {
          setVideoThumbnailUri(response.assets[0].uri)
          uploadMediaViaBackend(response.assets[0], "image")
        }
      }
    })
  }

  const uploadMediaViaBackend = async (asset, type) => {
    try {
      if (type === "video") setUploadingVideo(true)
      else setUploadingThumbnail(true)

      const formData = new FormData()
      // ✅ Change field name based on type
      formData.append(type === "video" ? "video" : "image", {
        uri: asset.uri,
        type: asset.type || (type === "video" ? "video/mp4" : "image/jpeg"),
        name: asset.fileName || `${type}_${Date.now()}.${type === "video" ? "mp4" : "jpg"}`,
      })

      console.log(`Starting ${type} upload to backend...`)
      console.log("FormData content:", formData)

      // ✅ Change endpoint based on type
      const uploadRes = await axios.post(
        `https://kanu-youtube.onrender.com/api/upload/${type}`, // Dynamically choose /video or /image endpoint
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
          timeout: 300000, // 5 minutes timeout for videos
        },
      )

      if (uploadRes.data && uploadRes.data.success) {
        if (type === "video") {
          setUploadedVideoUrl(uploadRes.data.url)
          Alert.alert("✅ Success", "Video uploaded successfully!")
          console.log("Uploaded video URL:", uploadRes.data.url)
        } else {
          setUploadedThumbnailUrl(uploadRes.data.url)
          Alert.alert("✅ Success", "Thumbnail uploaded successfully!")
          console.log("Uploaded thumbnail URL:", uploadRes.data.url)
        }
      } else {
        throw new Error("Upload failed")
      }
    } catch (err) {
      console.error(`❌ ${type} upload error:`, err.response?.data || err.message)
      let errorMessage = `Could not upload ${type}`
      if (axios.isAxiosError(err)) {
        if (err.code === "ECONNABORTED") {
          errorMessage = "Upload timeout. Try again."
        } else if (err.message.includes("Network Error")) {
          errorMessage = "Network error. Check your internet connection."
        } else if (err.response?.status === 413) {
          errorMessage = "File too large. Try with a smaller file."
        } else if (err.response?.data?.message) {
          errorMessage = err.response.data.message
        }
      }
      Alert.alert("Upload Failed", errorMessage)
    } finally {
      if (type === "video") setUploadingVideo(false)
      else setUploadingThumbnail(false)
    }
  }

  const handleCreateCourse = async () => {
    console.log("Create Course button clicked!") // Debug log
    console.log("Current title:", title.trim()) // Debug log
    console.log("Current uploadedVideoUrl:", uploadedVideoUrl) // Debug log

    if (!title.trim() || !uploadedVideoUrl) {
      Alert.alert("Error", "Course title and video are required.")
      return
    }

    // ✅ Added validation for duration
    if (!duration.trim()) {
      Alert.alert("Error", "Course duration is required. Please enter in 'Xh Ym' format (e.g., '1h 30m').")
      return
    }
    // Optional: Add a regex check for duration format if strictly needed
    // const durationRegex = /^(\d+h)?\s*(\d+m)?$/;
    // if (!durationRegex.test(duration.trim())) {
    //   Alert.alert("Error", "Invalid duration format. Use 'Xh Ym' (e.g., '1h 30m').");
    //   return;
    // }

    const currentUserId = await getCurrentUserId()
    const currentUserName = await getCurrentUserName()

    if (!currentUserId) {
      Alert.alert("Error", "Please login first.")
      return
    }

    try {
      setCreatingCourse(true)
      console.log("Attempting to create course with:", {
        title: title.trim(),
        description: description.trim(),
        videoUrl: uploadedVideoUrl,
        thumbnailUrl: uploadedThumbnailUrl,
        createdBy: currentUserId,
        instructorName: currentUserName,
        category: category.trim(),
        price: Number.parseFloat(price) || 0,
        duration: duration.trim(), // duration is passed as a string
      })

      await axios.post("https://kanu-youtube.onrender.com/api/courses", {
        title: title.trim(),
        description: description.trim(),
        videoUrl: uploadedVideoUrl,
        thumbnailUrl: uploadedThumbnailUrl,
        createdBy: currentUserId,
        instructorName: currentUserName,
        category: category.trim(),
        price: Number.parseFloat(price) || 0,
        duration: duration.trim(),
      })

      Alert.alert("✅ Success", "Course created successfully!")
      console.log("✅ Course created successfully")
      navigation.goBack() // Go back to profile or courses list
    } catch (err) {
      console.error("❌ Error creating course:", err.response?.data || err.message)
      Alert.alert("Error", err.response?.data?.message || "Failed to create course.")
    } finally {
      setCreatingCourse(false)
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerIcon}>
          <Icon name="arrow-left" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create New Course</Text>
        <View style={styles.headerIconPlaceholder} />
      </View>

      <TextInput
        placeholder="Course Title"
        value={title}
        onChangeText={setTitle}
        style={styles.input}
        placeholderTextColor="#999"
      />
      <TextInput
        placeholder="Course Description"
        value={description}
        onChangeText={setDescription}
        style={[styles.input, styles.textArea]}
        placeholderTextColor="#999"
        multiline
        numberOfLines={4}
        textAlignVertical="top"
      />
      <TextInput
        placeholder="Category (e.g., Math, Science)"
        value={category}
        onChangeText={setCategory}
        style={styles.input}
        placeholderTextColor="#999"
      />
      <TextInput
        placeholder="Price (e.g., 9.99 or 0 for Free)"
        value={price}
        onChangeText={setPrice}
        keyboardType="numeric"
        style={styles.input}
        placeholderTextColor="#999"
      />
      <TextInput
        placeholder="Duration (e.g., 2h 30m)" // ✅ Updated placeholder for clarity
        value={duration}
        onChangeText={setDuration}
        style={styles.input}
        placeholderTextColor="#999"
      />

      <TouchableOpacity
        style={[styles.uploadButton, uploadingVideo && styles.uploadButtonDisabled]}
        onPress={() => pickMedia("video")}
        disabled={uploadingVideo}
      >
        {uploadingVideo ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.uploadButtonText}>{uploadedVideoUrl ? "✅ Video Selected" : "📹 Pick Course Video"}</Text>
        )}
      </TouchableOpacity>
      {uploadedVideoUrl ? (
        <View style={styles.previewContainer}>
          <Text style={styles.successText}>Video ready for upload!</Text>
          <TouchableOpacity style={styles.removeButton} onPress={() => setUploadedVideoUrl("")}>
            <Text style={styles.removeButtonText}>Remove Video</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <TouchableOpacity
        style={[styles.uploadButton, uploadingThumbnail && styles.uploadButtonDisabled]}
        onPress={() => pickMedia("photo")}
        disabled={uploadingThumbnail}
      >
        {uploadingThumbnail ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.uploadButtonText}>
            {uploadedThumbnailUrl ? "✅ Thumbnail Selected" : "🖼️ Pick Thumbnail Image"}
          </Text>
        )}
      </TouchableOpacity>
      {uploadedThumbnailUrl ? (
        <View style={styles.previewContainer}>
          <Image source={{ uri: uploadedThumbnailUrl }} style={styles.imagePreview} />
          <Text style={styles.successText}>Thumbnail ready!</Text>
          <TouchableOpacity style={styles.removeButton} onPress={() => setUploadedThumbnailUrl("")}>
            <Text style={styles.removeButtonText}>Remove Thumbnail</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <TouchableOpacity
        style={[styles.createButton, creatingCourse && styles.createButtonDisabled]}
        onPress={handleCreateCourse}
        disabled={creatingCourse || !title.trim() || !uploadedVideoUrl || !duration.trim()} // ✅ Added duration to disable condition
      >
        {creatingCourse ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.createButtonText}>Create Course</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  contentContainer: {
    padding: 20,
    paddingTop: 0, // Adjusted for header
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 0,
    paddingVertical: 15,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
    marginBottom: 20,
  },
  headerIcon: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#000",
    flex: 1,
    textAlign: "center",
  },
  headerIconPlaceholder: {
    width: 24, // To balance the header title
    height: 24,
    padding: 5,
  },
  input: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
    marginBottom: 15,
    backgroundColor: "#fff",
    fontSize: 16,
    color: "#000",
  },
  textArea: {
    height: 100,
  },
  uploadButton: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 15,
    width: "100%",
  },
  uploadButtonDisabled: {
    backgroundColor: "#ccc",
  },
  uploadButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  previewContainer: {
    marginBottom: 20,
    padding: 15,
    backgroundColor: "#e8f5e8",
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#d4edda",
  },
  imagePreview: {
    width: 150,
    height: 100,
    borderRadius: 8,
    marginBottom: 10,
    resizeMode: "cover",
  },
  successText: {
    color: "#28a745",
    fontWeight: "bold",
    marginBottom: 10,
    fontSize: 14,
  },
  removeButton: {
    backgroundColor: "#dc3545",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  removeButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 14,
  },
  createButton: {
    backgroundColor: "#28a745", // Green for create
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
    marginBottom: 30,
  },
  createButtonDisabled: {
    backgroundColor: "#ccc",
  },
  createButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 18,
  },
})
