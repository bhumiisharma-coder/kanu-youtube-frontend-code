"use client"
import { useState } from "react"
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Modal, Alert, Image, Pressable } from "react-native"
import axios from "axios"
import { launchImageLibrary } from "react-native-image-picker"
import { getCurrentUserId } from "../utils/getid" // Assuming getid is in utils folder

export default function CreateGroupModal({ isVisible, onClose, onCreateSuccess }) {
  const [groupName, setGroupName] = useState("")
  const [groupDescription, setGroupDescription] = useState("")
  const [groupProfilePicture, setGroupProfilePicture] = useState("")
  const [uploadingImage, setUploadingImage] = useState(false)

  const resetForm = () => {
    setGroupName("")
    setGroupDescription("")

    setGroupProfilePicture("")
    setUploadingImage(false)
  }

  const pickImage = () => {
    const options = {
      mediaType: "photo",
      quality: 0.8,
      includeBase64: false,
      includeExtra: false,
    }
    launchImageLibrary(options, (response) => {
      if (response.didCancel || response.errorMessage) {
        console.log("Image picking cancelled or error:", response.errorMessage)
        return
      }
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
        name: asset.fileName || `group_profile_${Date.now()}.jpg`,
      })

      console.log("Starting image upload for group profile...")
      const uploadRes = await axios.post("https://kanu-youtube.onrender.com/api/upload/image", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        timeout: 120000, // 2 minutes timeout
      })

      if (uploadRes.data && uploadRes.data.success) {
        setGroupProfilePicture(uploadRes.data.url)
        Alert.alert("✅ Success", "Group profile image uploaded successfully!")
        console.log("Group profile image URL:", uploadRes.data.url)
      } else {
        throw new Error("Image upload failed")
      }
    } catch (err) {
      console.error("Group profile image upload error:", err)
      let errorMessage = "Could not upload image"
      if (err.code === "ECONNABORTED") {
        errorMessage = "Upload timeout. Try again."
      } else if (err.message.includes("Network Error")) {
        errorMessage = "Network error. Check your internet connection."
      } else if (err.response?.status === 413) {
        errorMessage = "File too large. Try with a smaller image."
      }
      Alert.alert("Upload Failed", errorMessage)
    } finally {
      setUploadingImage(false)
    }
  }

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      Alert.alert("Error", "Please enter group name")
      return
    }
    const currentUserId = await getCurrentUserId()
    if (!currentUserId) {
      Alert.alert("Error", "Please login first")
      return
    }

    try {
      console.log("Attempting to create group with:", {
        name: groupName.trim(),
        createdBy: currentUserId,
        profilePicture: groupProfilePicture.trim(),
        description: groupDescription.trim(),
      })
      await axios.post("https://kanu-youtube.onrender.com/api/groups", {
        name: groupName.trim(),
        createdBy: currentUserId,
        profilePicture: groupProfilePicture.trim(),
        description: groupDescription.trim(),
      })
      Alert.alert("✅ Success", "Group created successfully!")
      console.log("✅ Group created successfully")
      resetForm()
      onClose() // Close modal
      onCreateSuccess() // Refresh group list in parent
    } catch (err) {
      console.error("❌ Error creating group:", err)
      Alert.alert("Error", "Failed to create group")
    }
  }

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={isVisible}
      onRequestClose={() => {
        onClose()
        resetForm()
      }}
    >
      <Pressable
        style={styles.centeredView}
        onPress={() => {
          onClose()
          resetForm()
        }}
      >
        <Pressable style={styles.modalView} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.modalTitle}>Create New Group</Text>

          <TextInput
            placeholder="Group Name"
            value={groupName}
            onChangeText={setGroupName}
            style={styles.input}
            placeholderTextColor="#999"
          />
          <TextInput
            placeholder="Group Description (Optional)"
            value={groupDescription}
            onChangeText={setGroupDescription}
            style={styles.input}
            placeholderTextColor="#999"
            multiline
          />

          <TouchableOpacity
            style={[styles.uploadButton, uploadingImage && styles.uploadButtonDisabled]}
            onPress={pickImage}
            disabled={uploadingImage}
          >
            <Text style={styles.uploadButtonText}>{uploadingImage ? "Uploading Image..." : "🖼️ Pick Group Image"}</Text>
          </TouchableOpacity>

          {groupProfilePicture ? (
            <View style={styles.previewContainer}>
              <Image source={{ uri: groupProfilePicture }} style={styles.imagePreview} />
              <Text style={styles.successText}>✅ Image selected</Text>
              <TouchableOpacity style={styles.removeButton} onPress={() => setGroupProfilePicture("")}>
                <Text style={styles.removeButtonText}>Remove Image</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.actionButton, styles.cancelButton]}
              onPress={() => {
                onClose()
                resetForm()
              }}
            >
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.createButton]}
              onPress={handleCreateGroup}
              disabled={!groupName.trim()}
            >
              <Text style={styles.buttonText}>Create Group</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

const styles = StyleSheet.create({
  centeredView: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)", // Semi-transparent background
  },
  modalView: {
    margin: 20,
    backgroundColor: "white",
    borderRadius: 20,
    padding: 35,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    width: "90%", // Adjust width for better fit
    maxWidth: 400, // Max width for larger screens
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20,
    color: "#333",
  },
  input: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
    marginBottom: 15,
    backgroundColor: "#f9f9f9",
    fontSize: 16,
    color: "#000",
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
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: "#007AFF",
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
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 10,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: "#6c757d",
  },
  createButton: {
    backgroundColor: "#007AFF",
  },
  buttonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
  },
})
