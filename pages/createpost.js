"use client"

import { useState, useEffect } from "react"
import { View, TextInput, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, Image } from "react-native"
import axios from "axios"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { launchImageLibrary } from "react-native-image-picker"

const API_URL = "https://kanu-youtube.onrender.com"

const CreatePost = () => {
  const [caption, setCaption] = useState("")
  const [imageUrl, setImageUrl] = useState("")
  const [videoUrl, setVideoUrl] = useState("")
  const [tags, setTags] = useState("")
  const [category, setCategory] = useState("")
  const [userId, setUserId] = useState("")
  const [uploading, setUploading] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)

  useEffect(() => {
    const fetchUserId = async () => {
      const id = await AsyncStorage.getItem("userId")
      setUserId(id)
    }
    fetchUserId()
  }, [])


  const pickImage = () => {
    const options = {
      mediaType: "photo",
      quality: 0.8,
      includeBase64: false,
      includeExtra: false,
    }

    launchImageLibrary(options, (response) => {
      if (response.didCancel || response.errorMessage) return
      if (response.assets && response.assets[0]) {
        uploadImageViaBackend(response.assets[0])
      }
    })
  }

  const uploadImageViaBackend = async (asset) => {
    try {
      setUploadingImage(true)
      const formData = new FormData()
      formData.append("image", {
        uri: asset.uri,
        type: asset.type || "image/jpeg",
        name: asset.fileName || `image_${Date.now()}.jpg`,
      })

      const uploadRes = await axios.post(`${API_URL}/api/upload/image`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        timeout: 120000,
      })

      if (uploadRes.data && uploadRes.data.success) {
        setImageUrl(uploadRes.data.url)
        Alert.alert("✅ Success", "Image uploaded successfully!")
      }
    } catch (err) {
      Alert.alert("Upload Failed", "Could not upload image")
    } finally {
      setUploadingImage(false)
    }
  }

  const handlePost = async () => {
    if (!caption.trim() || !category.trim() || (!imageUrl && !videoUrl)) {
      Alert.alert("Missing Information", "Please fill all required fields")
      return
    }

    try {
      const postData = {
        caption: caption.trim(),
        imageUrl: imageUrl || null,
        videoUrl: videoUrl || null,
        tags: tags
          .split(",")
          .map((tag) => tag.trim())
          .filter((tag) => tag.length > 0),
        category: category.trim(),
        userId,
      }

      const response = await axios.post(`${API_URL}/api/posts/create`, postData)
      Alert.alert("✅ Success", "Post created successfully!")

      // Reset form
      setCaption("")
      setImageUrl("")
      setVideoUrl("")
      setTags("")
      setCategory("")
    } catch (err) {
      Alert.alert("❌ Error", "Failed to create post")
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Create New Post</Text>

      <Text style={styles.label}>Caption *</Text>
      <TextInput
        placeholder="What's on your mind?"
        style={styles.input}
        value={caption}
        onChangeText={setCaption}
        multiline
        numberOfLines={3}
      />

      <Text style={styles.label}>Upload Image</Text>
      <TouchableOpacity
        style={[styles.uploadButton, uploadingImage && styles.uploadButtonDisabled]}
        onPress={pickImage}
        disabled={uploadingImage}
      >
        <Text style={styles.uploadButtonText}>{uploadingImage ? "Uploading Image..." : "📷 Pick Image"}</Text>
      </TouchableOpacity>

      {imageUrl ? (
        <View style={styles.previewContainer}>
          <Image source={{ uri: imageUrl }} style={styles.imagePreview} />
          <Text style={styles.successText}>✅ Image uploaded successfully</Text>
          <TouchableOpacity style={styles.removeButton} onPress={() => setImageUrl("")}>
            <Text style={styles.removeButtonText}>Remove Image</Text>
          </TouchableOpacity>
        </View>
      ) : null}

 

      <Text style={styles.label}>Tags (Optional)</Text>
      <TextInput
        placeholder="e.g. tutorial, react, javascript"
        style={styles.input}
        value={tags}
        onChangeText={setTags}
      />

      <Text style={styles.label}>Category *</Text>
      <TextInput
        placeholder="Education, Entertainment, Technology..."
        style={styles.input}
        value={category}
        onChangeText={setCategory}
      />

      <TouchableOpacity
        style={[styles.postButton, (!caption || !category || (!imageUrl && !videoUrl)) && styles.postButtonDisabled]}
        onPress={handlePost}
        disabled={!caption || !category || (!imageUrl && !videoUrl)}
      >
        <Text style={styles.postButtonText}>Create Post</Text>
      </TouchableOpacity>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: "#f5f5f5",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
    color: "#333",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    padding: 12,
    marginBottom: 15,
    borderRadius: 8,
    backgroundColor: "#fff",
    fontSize: 16,
  },
  label: {
    fontWeight: "bold",
    marginBottom: 8,
    color: "#333",
    fontSize: 16,
  },
  uploadButton: {
    backgroundColor: "#e50914",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 10,
  },
  uploadButtonDisabled: {
    backgroundColor: "#ccc",
  },
  uploadButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  postButton: {
    backgroundColor: "#28a745",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 20,
  },
  postButtonDisabled: {
    backgroundColor: "#ccc",
  },
  postButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  previewContainer: {
    marginBottom: 15,
    padding: 10,
    backgroundColor: "#e8f5e8",
    borderRadius: 8,
  },
  imagePreview: {
    width: "100%",
    height: 200,
    borderRadius: 8,
    marginBottom: 8,
  },
  successText: {
    color: "#28a745",
    fontWeight: "bold",
    marginBottom: 8,
  },
  urlText: {
    color: "#666",
    fontSize: 12,
    marginBottom: 8,
  },
  removeButton: {
    backgroundColor: "#dc3545",
    padding: 8,
    borderRadius: 6,
    alignItems: "center",
  },
  removeButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 14,
  },
  progressContainer: {
    marginBottom: 10,
  },
  progressBar: {
    height: 6,
    backgroundColor: "#28a745",
    borderRadius: 3,
    marginBottom: 4,
  },
  progressText: {
    textAlign: "center",
    fontSize: 12,
    color: "#666",
  },
})

export default CreatePost
